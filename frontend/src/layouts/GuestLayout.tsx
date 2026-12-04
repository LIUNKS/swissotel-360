import { NavLink, useLocation } from 'react-router'
import { UserMenu } from '../components/UserMenu'
import { PageTransition } from './PageTransition'

const Ico = ({ children }: { children: React.ReactNode }) => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{children}</svg>
)

export function GuestLayout() {
  const { pathname } = useLocation()
  const cur = (on: boolean) => (on ? 'page' : undefined)
  const servicios = pathname.startsWith('/servicios') || pathname.startsWith('/mis-solicitudes')
  const reservas = pathname.startsWith('/mis-reservas')
  const inicio = !servicios && !reservas
  return (
    <div className="guest">
      <div className="guest-shell">
        <header className="guest-head">
          <div className="brand"><b>SWISSOTEL</b><span>· 360 ·</span></div>
          <UserMenu />
        </header>
        <main className="guest-main"><PageTransition /></main>
        <nav className="tabbar" aria-label="Navegación principal">
          <NavLink to="/" aria-current={cur(inicio)}><Ico><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></Ico>Inicio</NavLink>
          <NavLink to="/mis-reservas" aria-current={cur(reservas)}><Ico><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></Ico>Reservas</NavLink>
          <NavLink to="/servicios" aria-current={cur(servicios)}><Ico><path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M10 6h4" /></Ico>Servicios</NavLink>
          {/* "Cuenta" opens the header user menu (profile + sign out). */}
          <a href="#cuenta" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLButtonElement>('.guest-head .avatar')?.click() }}>
            <Ico><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Ico>Cuenta
          </a>
        </nav>
      </div>
    </div>
  )
}
