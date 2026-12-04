import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '../auth/AuthProvider'
import { ROLE_LABEL } from '../auth/permissions'
import { initials } from '../lib/format'
import { Button } from './Button'

/** Read-only profile + sign out. */
export function UserMenu() {
  const { user, signOut } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])

  if (!user) return null
  const out = async () => { await signOut(); nav('/login', { replace: true }) }
  return (
    <div className="um" ref={ref}>
      <button className="avatar" style={{ border: 0, cursor: 'pointer' }} aria-haspopup="menu" aria-expanded={open} aria-label={`Menú de usuario: ${user.fullName}`} onClick={() => setOpen((o) => !o)}>{initials(user.fullName)}</button>
      <AnimatePresence>
        {open && (
          <motion.div className="card um-pop" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }}>
            <div style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center', borderBottom: '1px solid var(--line-3)' }}>
              <span className="avatar">{initials(user.fullName)}</span>
              <div style={{ minWidth: 0 }}><b style={{ fontSize: 14 }}>{user.fullName}</b><p className="hint" style={{ margin: 0, overflowWrap: 'anywhere' }}>{user.email}</p></div>
            </div>
            <dl style={{ margin: 0, padding: '12px 14px', display: 'grid', gridTemplateColumns: '70px 1fr', gap: 8, fontSize: 13 }}>
              <dt style={{ color: 'var(--stone)' }}>Rol</dt><dd style={{ margin: 0 }}>{ROLE_LABEL[user.role]}</dd>
              <dt style={{ color: 'var(--stone)' }}>Email</dt><dd style={{ margin: 0, overflowWrap: 'anywhere' }}>{user.email}</dd>
            </dl>
            <Button variant="ghost" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--bad)' }} onClick={out}>Cerrar sesión</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
