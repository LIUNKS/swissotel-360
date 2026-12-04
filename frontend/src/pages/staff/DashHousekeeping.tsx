import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { operations, rooms } from '../../api'
import type { RequestStatus, ServiceRequest } from '../../api/operations'
import { useAuth } from '../../auth/AuthProvider'
import { Button, CardsSkeleton, EmptyState, ErrorState, PageHeader, RoomCard, Skeleton, StatusBadge, useToast } from '../../components'
import { formatDateTime } from '../../lib/format'
import { errMessage } from '../../lib/forms'
import { StatTile } from './front/ui'

const STATUSES: RequestStatus[] = ['registered', 'in_progress']

export default function DashHousekeeping() {
  const { can } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const cleaning = useQuery({ queryKey: ['hk', 'rooms'], queryFn: () => rooms.listAllRooms({ status: 'cleaning' }) })
  const reqs = useQuery({
    queryKey: ['hk', 'requests'],
    queryFn: async () => (await Promise.all(STATUSES.map((s) => operations.listServiceRequests({ status: s })))).flat()
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt)),
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['hk'] })

  const roomMut = useMutation({
    mutationFn: (id: string) => rooms.updateRoomStatus(id, 'available'),
    onSuccess: () => { toast.success('Habitación disponible'); refresh() },
    onError: (e) => toast.error('No se pudo actualizar', errMessage(e)),
  })
  const reqMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'in_progress' | 'completed' }) => operations.updateServiceRequestStatus(id, status),
    onSuccess: (_, v) => { toast.success(v.status === 'completed' ? 'Solicitud completada' : 'Solicitud en progreso'); refresh() },
    onError: (e) => toast.error('No se pudo actualizar', errMessage(e)),
  })
  const canHandle = can('service_requests.handle')

  const renderReq = (r: ServiceRequest) => (
    <motion.li key={r.requestId} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }}
      className="card" style={{ listStyle: 'none', padding: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><b>{r.serviceTypeName}</b><StatusBadge kind="request" status={r.status} /></span>
        {r.description && <span style={{ fontSize: 13, color: '#4A463F' }}>{r.description}</span>}
        <span className="hint" style={{ margin: 0 }}>Pedida {formatDateTime(r.requestedAt)}</span>
      </div>
      {canHandle && (
        <div className="row">
          {r.status === 'registered' && <Button variant="secondary" small loading={reqMut.isPending && reqMut.variables?.id === r.requestId} onClick={() => reqMut.mutate({ id: r.requestId, status: 'in_progress' })}>Iniciar</Button>}
          <Button small loading={reqMut.isPending && reqMut.variables?.id === r.requestId} onClick={() => reqMut.mutate({ id: r.requestId, status: 'completed' })}>Completar</Button>
        </div>
      )}
    </motion.li>
  )

  return (
    <>
      <PageHeader eyebrow="Housekeeping" title="Panel · Housekeeping" subtitle="Habitaciones por limpiar y solicitudes de servicio abiertas." />
      <div className="grid-auto" style={{ marginBottom: 24 }}>
        <StatTile label="Por limpiar" tone="warn" value={cleaning.data?.totalElements} loading={cleaning.isLoading} />
        <StatTile label="Solicitudes abiertas" value={reqs.data?.length} loading={reqs.isLoading} hint={reqs.data ? `${reqs.data.filter((r) => r.status === 'in_progress').length} en progreso` : undefined} />
      </div>

      <h2 className="sec" style={{ fontSize: 26, marginBottom: 12 }}>Habitaciones en limpieza</h2>
      {cleaning.isLoading ? <CardsSkeleton count={4} h={140} />
        : cleaning.isError ? <div className="card"><ErrorState onRetry={() => cleaning.refetch()} /></div>
        : !cleaning.data?.content.length ? <div className="card"><EmptyState title="Todo limpio" hint="No hay habitaciones pendientes de limpieza." /></div>
        : (
          <div className="grid-auto">
            <AnimatePresence>
              {cleaning.data.content.map((r) => (
                <RoomCard key={r.publicId} room={r} busy={roomMut.isPending && roomMut.variables === r.publicId}
                  transitions={can('rooms.update_status') ? [{ status: 'available', note: 'Lista' }] : []}
                  onChangeStatus={() => roomMut.mutate(r.publicId)} />
              ))}
            </AnimatePresence>
          </div>
        )}

      <h2 className="sec" style={{ fontSize: 26, margin: '32px 0 12px' }}>Solicitudes de servicio</h2>
      {reqs.isLoading ? <div className="col">{[0, 1, 2].map((i) => <Skeleton key={i} h={72} />)}</div>
        : reqs.isError ? <div className="card"><ErrorState onRetry={() => reqs.refetch()} /></div>
        : !reqs.data?.length ? <div className="card"><EmptyState title="Sin solicitudes abiertas" hint="Las nuevas solicitudes aparecerán aquí." /></div>
        : <ul className="col" style={{ margin: 0, padding: 0 }}><AnimatePresence>{reqs.data.map(renderReq)}</AnimatePresence></ul>}
    </>
  )
}
