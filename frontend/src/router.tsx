import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthProvider'
import { RequireAuth, RequirePermission } from './auth/guards'
import type { Permission } from './auth/permissions'
import { StaffLayout } from './layouts/StaffLayout'
import { GuestLayout } from './layouts/GuestLayout'
import { NoPermission } from './components/States'
import { lazy, Suspense, type ReactElement } from 'react'
import { DetailSkeleton } from './components'

const Login = lazy(() => import('./pages/guest/Login'))
const Registro = lazy(() => import('./pages/guest/Registro'))
const Inicio = lazy(() => import('./pages/guest/Inicio'))
const Resultados = lazy(() => import('./pages/guest/Resultados'))
const Cotizacion = lazy(() => import('./pages/guest/Cotizacion'))
const Checkout = lazy(() => import('./pages/guest/Checkout'))
const Confirmacion = lazy(() => import('./pages/guest/Confirmacion'))
const MisReservas = lazy(() => import('./pages/guest/MisReservas'))
const DetalleReserva = lazy(() => import('./pages/guest/DetalleReserva'))
const PedirServicio = lazy(() => import('./pages/guest/PedirServicio'))
const MisSolicitudes = lazy(() => import('./pages/guest/MisSolicitudes'))

const DashRecepcion = lazy(() => import('./pages/staff/DashRecepcion'))
const DashHousekeeping = lazy(() => import('./pages/staff/DashHousekeeping'))
const DashGerente = lazy(() => import('./pages/staff/DashGerente'))
const Huespedes = lazy(() => import('./pages/staff/Huespedes'))
const HuespedForm = lazy(() => import('./pages/staff/HuespedForm'))
const Reservas = lazy(() => import('./pages/staff/Reservas'))
const ReservaNueva = lazy(() => import('./pages/staff/ReservaNueva'))
const ReservaDetalle = lazy(() => import('./pages/staff/ReservaDetalle'))
const CheckIn = lazy(() => import('./pages/staff/CheckIn'))
const Estadias = lazy(() => import('./pages/staff/Estadias'))
const EstadiaDetalle = lazy(() => import('./pages/staff/EstadiaDetalle'))
const Habitaciones = lazy(() => import('./pages/staff/Habitaciones'))
const Solicitudes = lazy(() => import('./pages/staff/Solicitudes'))
const TiposTarifas = lazy(() => import('./pages/staff/TiposTarifas'))
const Folio = lazy(() => import('./pages/staff/Folio'))
const AltaStaff = lazy(() => import('./pages/staff/AltaStaff'))

const guard = (permission: Permission | Permission[], el: ReactElement) => <RequirePermission permission={permission}>{el}</RequirePermission>

/** Staff index: dashboard depends on role. */
function DashIndex() {
  const { user } = useAuth()
  if (user?.role === 'ROLE_HOUSEKEEPING') return <DashHousekeeping />
  if (user?.role === 'ROLE_RECEPTIONIST') return <DashRecepcion />
  return <DashGerente />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Suspense fallback={<DetailSkeleton />}><Login /></Suspense>} />
        <Route path="/registro" element={<Suspense fallback={<DetailSkeleton />}><Registro /></Suspense>} />

        {/* Guest portal (mobile-first) */}
        <Route element={<RequireAuth area="guest" />}>
          <Route element={<GuestLayout />}>
            <Route index element={<Inicio />} />
            <Route path="resultados" element={<Resultados />} />
            <Route path="cotizacion" element={<Cotizacion />} />
            <Route path="checkout" element={guard('reservations.create', <Checkout />)} />
            <Route path="confirmacion/:code" element={<Confirmacion />} />
            <Route path="mis-reservas" element={guard('reservations.view', <MisReservas />)} />
            <Route path="mis-reservas/:id" element={guard('reservations.view', <DetalleReserva />)} />
            <Route path="servicios" element={guard('service_requests.create', <PedirServicio />)} />
            <Route path="mis-solicitudes" element={guard('service_requests.view', <MisSolicitudes />)} />
          </Route>
        </Route>

        {/* Staff panel (desktop-first) */}
        <Route path="staff" element={<RequireAuth area="staff" />}>
          <Route element={<StaffLayout />}>
            <Route index element={<DashIndex />} />
            <Route path="huespedes" element={guard('guests.view', <Huespedes />)} />
            <Route path="huespedes/nuevo" element={guard('guests.manage', <HuespedForm />)} />
            <Route path="huespedes/:id" element={guard('guests.view', <HuespedForm />)} />
            <Route path="reservas" element={guard('reservations.view', <Reservas />)} />
            {/* also the "Disponibilidad" entry: availability is open to any role with rooms.view */}
            <Route path="reservas/nueva" element={guard('rooms.view', <ReservaNueva />)} />
            <Route path="reservas/:id" element={guard('reservations.view', <ReservaDetalle />)} />
            <Route path="check-in" element={guard('stays.checkin', <CheckIn />)} />
            <Route path="estadias" element={guard(['stays.checkin', 'stays.checkout'], <Estadias />)} />
            <Route path="estadias/:stayId" element={guard(['stays.checkin', 'stays.checkout'], <EstadiaDetalle />)} />
            <Route path="habitaciones" element={guard('rooms.view', <Habitaciones />)} />
            <Route path="solicitudes" element={guard('service_requests.view', <Solicitudes />)} />
            <Route path="tarifas" element={guard('rates.manage', <TiposTarifas />)} />
            <Route path="folio" element={guard('billing.view', <Folio />)} />
            <Route path="folio/:stayId" element={guard('billing.view', <Folio />)} />
            <Route path="alta-staff" element={guard('users.manage', <AltaStaff />)} />
            <Route path="*" element={<NoPermission backTo="/staff" backLabel="Volver al panel" />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
