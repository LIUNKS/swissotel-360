import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthProvider'
import { homeFor, isStaff, type Permission } from './permissions'
import { NoPermission } from '../components/States'
import { Skeleton } from '../components/Skeleton'

/** Requires session; `area` also enforces guest vs staff portal (wrong area -> own home). */
export function RequireAuth({ area }: { area: 'guest' | 'staff' }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div style={{ padding: 32 }}><Skeleton h={40} w="40%" /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />
  if ((area === 'staff') !== isStaff(user.role)) return <Navigate to={homeFor(user.role)} replace />
  return <Outlet />
}

/** Route/section guard: shows the design's "Sin permiso" state. `any` = at least one permission. */
export function RequirePermission({ permission, children }: { permission: Permission | readonly Permission[]; children: ReactNode }) {
  const { can, user } = useAuth()
  if (!can(permission)) return <NoPermission backTo={user ? homeFor(user.role) : '/login'} />
  return <>{children}</>
}
