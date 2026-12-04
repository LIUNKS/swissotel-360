import { useState } from 'react'
import { NavLink } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { ROLE_LABEL, type Permission } from '../auth/permissions'
import { initials } from '../lib/format'
import { UserMenu } from '../components/UserMenu'
import { PageTransition } from './PageTransition'

interface Item { label: string; to: string; perm: Permission | Permission[]; end?: boolean }
const SECTIONS: { title: string; items: Item[] }[] = [
  { title: 'General', items: [
    { label: 'Panel', to: '/staff', perm: [], end: true },
    { label: 'Disponibilidad', to: '/staff/reservas/nueva', perm: 'rooms.view' },
  ] },
  { title: 'Recepción', items: [
    { label: 'Huéspedes', to: '/staff/huespedes', perm: 'guests.view' },
    { label: 'Reservas', to: '/staff/reservas', perm: 'reservations.view', end: true },
    { label: 'Check-in', to: '/staff/check-in', perm: 'stays.checkin' },
    { label: 'Estadías y llaves', to: '/staff/estadias', perm: ['stays.checkin', 'stays.checkout'] },
    { label: 'Folio y pagos', to: '/staff/folio', perm: 'billing.view' },
  ] },
  { title: 'Operación', items: [
    { label: 'Habitaciones', to: '/staff/habitaciones', perm: 'rooms.view' },
    { label: 'Solicitudes', to: '/staff/solicitudes', perm: 'service_requests.view' },
  ] },
  { title: 'Gerencia', items: [
    { label: 'Tipos y tarifas', to: '/staff/tarifas', perm: 'rates.manage' },
    { label: 'Alta de staff', to: '/staff/alta-staff', perm: 'users.manage' },
  ] },
]

export function StaffLayout() {
  const { user, can } = useAuth()
  const [open, setOpen] = useState(false)
  if (!user) return null
  return (
    <div className="staff">
      <nav className={`sidebar ${open ? 'open' : ''}`} aria-label="Menú del panel" onClick={() => setOpen(false)}>
        <div className="brand"><b>SWISSOTEL <i>360</i></b><span>Panel de operaciones</span></div>
        {SECTIONS.map((s) => {
          const items = s.items.filter((i) => (Array.isArray(i.perm) && i.perm.length === 0) || can(i.perm))
          if (!items.length) return null
          return (
            <div key={s.title} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="sec-t">{s.title}</span>
              {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className="nav">{i.label}</NavLink>)}
            </div>
          )
        })}
        <div style={{ marginTop: 'auto', borderTop: '1px solid #33312C', padding: '16px 10px 0', display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="avatar" style={{ width: 36, height: 36, background: 'var(--ivory)', color: 'var(--graphite)', fontSize: 13 }}>{initials(user.fullName)}</span>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ font: '500 14px Inter', color: 'var(--ivory)' }}>{user.fullName}</span>
            <span style={{ fontSize: 12, color: '#A9A397' }}>{ROLE_LABEL[user.role]}</span>
          </div>
        </div>
      </nav>
      <div className="staff-main">
        <header className="topbar">
          <button className="btn btn-s btn-sm menu-btn" aria-label="Abrir menú" onClick={() => setOpen(true)}>☰</button>
          <span />
          <UserMenu />
        </header>
        <main className="staff-content"><PageTransition /></main>
      </div>
    </div>
  )
}
