import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, setUnauthorizedHandler } from '../api/client'
import * as iam from '../api/iam'
import { ROLE_PERMISSIONS, type Permission } from './permissions'

interface AuthCtx {
  user: iam.User | null
  loading: boolean
  permissions: readonly Permission[]
  /** true if the user has the permission (or ANY of them when an array is given) */
  can: (p: Permission | readonly Permission[]) => boolean
  signIn: (b: iam.SignInRequest) => Promise<iam.User>
  signUp: (b: iam.SignUpRequest) => Promise<iam.User>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)
const ME = ['me']

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const me = useQuery({
    queryKey: ME,
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: () => iam.getMe().catch((e) => { if (e instanceof ApiError && e.status === 401) return null; throw e }),
  })
  const user = me.data ?? null

  // 401 on any request -> drop the session; route guards redirect to /login.
  useEffect(() => {
    setUnauthorizedHandler(() => { qc.setQueryData(ME, null); qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' }) })
    return () => setUnauthorizedHandler(null)
  }, [qc])

  const inMut = useMutation({ mutationFn: iam.signIn, onSuccess: (u) => qc.setQueryData(ME, u) })
  const upMut = useMutation({ mutationFn: iam.signUp })
  const outMut = useMutation({ mutationFn: iam.signOut, onSettled: () => { qc.setQueryData(ME, null); qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' }) } })

  const permissions = useMemo(() => (user ? ROLE_PERMISSIONS[user.role] : []), [user])
  const can = useCallback((p: Permission | readonly Permission[]) => (Array.isArray(p) ? p : [p]).some((x) => permissions.includes(x)), [permissions])

  const value: AuthCtx = {
    user, loading: me.isLoading, permissions, can,
    signIn: inMut.mutateAsync,
    signUp: upMut.mutateAsync,
    signOut: async () => { await outMut.mutateAsync().catch(() => undefined) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside <AuthProvider>')
  return c
}
/** const can = useCan(); can('rooms.manage') */
export const useCan = () => useAuth().can
