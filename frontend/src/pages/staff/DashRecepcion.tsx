import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { operations, reservations } from '../../api'
import { useAuth } from '../../auth/AuthProvider'
import { buttonClass, DataTable, PageHeader, StatusBadge, StaggerItem, StaggerList, type Column } from '../../components'
import type { ReservationSummary } from '../../api/reservations'
import { toISODate } from '../../lib/format'
import { StatTile } from './front/ui'

export default function DashRecepcion() {
  const { user, can } = useAuth()
  const today = toISODate()
  const canRes = can('reservations.view')
  const canStays = can(['stays.checkin', 'stays.checkout'])
  const canReq = can('service_requests.view')

  const arrivals = useQuery({ queryKey: ['dash', 'arrivals', today], enabled: canRes, queryFn: () => reservations.listReservations({ checkInFrom: today, checkInTo: today, size: 50 }) })
  const stays = useQuery({ queryKey: ['dash', 'stays'], enabled: canStays, queryFn: () => operations.listStays('active') })
  const reqs = useQuery({ queryKey: ['dash', 'requests-pending'], enabled: canReq, queryFn: () => operations.listServiceRequests({ status: 'registered' }) })

  const toConfirm = arrivals.data?.content.filter((r) => r.status === 'pending').length
  const cols: Column<ReservationSummary>[] = [
    { key: 'code', header: 'Código', mono: true, render: (r) => <Link to={`/staff/reservas/${r.publicId}`}>{r.reservationCode}</Link> },
    { key: 'guest', header: 'Huésped', render: (r) => r.guestName },
    { key: 'type', header: 'Tipo de habitación', render: (r) => r.roomTypeName },
    { key: 'status', header: 'Estado', render: (r) => <StatusBadge kind="reservation" status={r.status} /> },
    { key: 'act', header: '', align: 'right', render: (r) => (r.status === 'confirmed' && can('stays.checkin')
      ? <Link className={buttonClass('primary', true)} to={`/staff/check-in?code=${encodeURIComponent(r.reservationCode)}`}>Hacer check-in</Link>
      : <Link className={buttonClass('secondary', true)} to={`/staff/reservas/${r.publicId}`}>Ver</Link>) },
  ]

  return (
    <>
      <PageHeader eyebrow="Recepción" title="Panel · Recepción" subtitle={`Hola, ${user?.fullName.split(' ')[0] ?? ''}. Esto es lo que pasa hoy.`}
        actions={<>
          {can('reservations.create') && <Link className={buttonClass('primary')} to="/staff/reservas/nueva">Nueva reserva</Link>}
          {can('guests.manage') && <Link className={buttonClass('secondary')} to="/staff/huespedes/nuevo">Nuevo huésped</Link>}
        </>} />
      <StaggerList className="grid-auto" style={{ marginBottom: 24 }}>
        {canRes && <StaggerItem><StatTile label="Llegadas de hoy" value={arrivals.data?.totalElements} loading={arrivals.isLoading} hint={toConfirm ? `${toConfirm} pendientes de pago` : undefined} /></StaggerItem>}
        {canStays && <StaggerItem><StatTile label="Estadías activas" tone="ok" value={stays.data?.length} loading={stays.isLoading} /></StaggerItem>}
        {canReq && <StaggerItem><StatTile label="Solicitudes pendientes" tone="warn" value={reqs.data?.length} loading={reqs.isLoading} hint={<Link to="/staff/solicitudes">Ver solicitudes</Link>} /></StaggerItem>}
      </StaggerList>
      {canRes && <DataTable title="Llegadas de hoy" columns={cols} rows={arrivals.data?.content} rowKey={(r) => r.publicId}
        loading={arrivals.isLoading} error={arrivals.isError} onRetry={() => arrivals.refetch()}
        emptyTitle="Sin llegadas para hoy" emptyHint="Las reservas con check-in hoy aparecerán aquí." />}
    </>
  )
}
