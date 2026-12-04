import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { operations, reservations, rooms } from '../../api'
import type { RoomStatus } from '../../api/rooms'
import type { ReservationStatus } from '../../api/reservations'
import { useAuth } from '../../auth/AuthProvider'
import { buttonClass, PageHeader, StaggerItem, StaggerList, statusInfo } from '../../components'
import { toISODate } from '../../lib/format'
import { StatTile } from './front/ui'

const ROOM_ST: RoomStatus[] = ['available', 'occupied', 'cleaning', 'out_of_service']
const ROOM_TONE = { available: 'ok', occupied: 'info', cleaning: 'warn', out_of_service: 'bad' } as const
const RES_ST: ReservationStatus[] = ['pending', 'confirmed', 'cancelled', 'completed']
const LINKS: { label: string; to: string; perm: Parameters<ReturnType<typeof useAuth>['can']>[0] }[] = [
  { label: 'Nueva reserva', to: '/staff/reservas/nueva', perm: 'reservations.create' },
  { label: 'Reservas', to: '/staff/reservas', perm: 'reservations.view' },
  { label: 'Habitaciones', to: '/staff/habitaciones', perm: 'rooms.view' },
  { label: 'Tipos y tarifas', to: '/staff/tarifas', perm: 'rates.manage' },
  { label: 'Alta de staff', to: '/staff/alta-staff', perm: 'users.manage' },
]

export default function DashGerente() {
  const { can } = useAuth()
  const today = toISODate()
  const roomsQ = useQuery({ queryKey: ['dash', 'rooms'], enabled: can('rooms.view'), queryFn: () => rooms.listAllRooms() })
  const stays = useQuery({ queryKey: ['dash', 'stays'], enabled: can(['stays.checkin', 'stays.checkout']), queryFn: () => operations.listStays('active') })
  const resQ = useQuery({
    queryKey: ['dash', 'res-summary'], enabled: can('reservations.view'),
    queryFn: async () => {
      const counts = await Promise.all(RES_ST.map((s) => reservations.listReservations({ status: s, size: 1 }).then((p) => p.totalElements)))
      const arrivals = (await reservations.listReservations({ checkInFrom: today, checkInTo: today, size: 1 })).totalElements
      return { byStatus: Object.fromEntries(RES_ST.map((s, i) => [s, counts[i]!])) as Record<ReservationStatus, number>, arrivals }
    },
  })
  const count = (s: RoomStatus) => roomsQ.data?.content.filter((r) => r.status === s).length
  const total = roomsQ.data?.totalElements
  const occ = total ? Math.round(((count('occupied') ?? 0) / total) * 100) : undefined

  return (
    <>
      <PageHeader eyebrow="Gerencia" title="Panel · Gerencia" subtitle="Ocupación y reservas en tiempo real." />
      {can('rooms.view') && (
        <>
          <h2 className="sec" style={{ fontSize: 26, marginBottom: 12 }}>Ocupación</h2>
          <StaggerList className="grid-auto" style={{ marginBottom: 28 }}>
            <StaggerItem><StatTile label="Habitaciones" value={total} loading={roomsQ.isLoading} hint={occ !== undefined ? `${occ}% ocupación` : roomsQ.isError ? 'No se pudo cargar' : undefined} /></StaggerItem>
            {ROOM_ST.map((s) => <StaggerItem key={s}><StatTile label={statusInfo('room', s).label} tone={ROOM_TONE[s]} value={count(s)} loading={roomsQ.isLoading} /></StaggerItem>)}
            {stays.data && <StaggerItem><StatTile label="Estadías activas" value={stays.data.length} /></StaggerItem>}
          </StaggerList>
        </>
      )}
      {can('reservations.view') && (
        <>
          <h2 className="sec" style={{ fontSize: 26, marginBottom: 12 }}>Reservas</h2>
          <StaggerList className="grid-auto" style={{ marginBottom: 28 }}>
            <StaggerItem><StatTile label="Llegadas de hoy" value={resQ.data?.arrivals} loading={resQ.isLoading} /></StaggerItem>
            {RES_ST.map((s) => <StaggerItem key={s}><StatTile label={statusInfo('reservation', s).label} value={resQ.data?.byStatus[s]} loading={resQ.isLoading} /></StaggerItem>)}
          </StaggerList>
        </>
      )}
      <h2 className="sec" style={{ fontSize: 26, marginBottom: 12 }}>Accesos rápidos</h2>
      <div className="row">{LINKS.filter((l) => can(l.perm)).map((l) => <Link key={l.to} className={buttonClass('secondary')} to={l.to}>{l.label}</Link>)}</div>
    </>
  )
}
