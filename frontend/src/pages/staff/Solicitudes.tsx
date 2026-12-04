import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Button, CardsSkeleton, ErrorState, Input, PageHeader, Select, StatusBadge, Textarea, useToast } from '../../components'
import { operations } from '../../api'
import type { RequestStatus, ServiceRequest } from '../../api/operations'
import { useCan } from '../../auth/AuthProvider'
import { errMessage } from '../../lib/forms'
import { formatDateTime } from '../../lib/format'
import { Modal } from './ops/Modal'
import { StayPicker } from './ops/StayPicker'
import './ops/ops.css'

const COLS: { status: RequestStatus; title: string }[] = [
  { status: 'registered', title: 'Registrada' }, { status: 'in_progress', title: 'En progreso' }, { status: 'completed', title: 'Completada' },
]

export default function Solicitudes() {
  const can = useCan()
  const toast = useToast()
  const qc = useQueryClient()
  const [stayId, setStayId] = useState('')
  const [status, setStatus] = useState('')
  const [creating, setCreating] = useState(false)
  const [completing, setCompleting] = useState<ServiceRequest | null>(null)
  const handle = can('service_requests.handle')

  const q = useQuery({
    queryKey: ['service-requests', { stayId, status }],
    queryFn: () => operations.listServiceRequests({ stayId: stayId || undefined, status: (status || undefined) as RequestStatus | undefined }),
    refetchInterval: 20_000,
  })
  const move = useMutation({
    mutationFn: (v: { id: string; to: 'in_progress' | 'completed'; amount?: number }) => operations.updateServiceRequestStatus(v.id, v.to, v.amount),
    onSuccess: (_r, v) => { toast.success(v.to === 'in_progress' ? 'Solicitud en progreso' : 'Solicitud completada'); setCompleting(null); void qc.invalidateQueries({ queryKey: ['service-requests'] }); void qc.invalidateQueries({ queryKey: ['folio'] }) },
    onError: (e) => toast.error('No se pudo actualizar la solicitud', errMessage(e)),
  })

  return (
    <>
      <PageHeader eyebrow="Operación" title="Solicitudes de servicio" subtitle="Se actualiza automáticamente cada 20 segundos."
        actions={can('service_requests.create') && <Button onClick={() => setCreating(true)}>Nueva solicitud</Button>} />
      <div className="row card" style={{ padding: 16, marginBottom: 16, alignItems: 'flex-end' }}>
        <div style={{ width: 280 }}><StayPicker label="Estadía" value={stayId} onChange={setStayId} allLabel="Todas" /></div>
        <div style={{ width: 200 }}><Select label="Estado" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Todos</option>{COLS.map((c) => <option key={c.status} value={c.status}>{c.title}</option>)}</Select></div>
      </div>

      {q.isLoading ? <CardsSkeleton count={3} h={140} /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : (
        <LayoutGroup>
          <div className="kanban">
            {COLS.map((c) => {
              const items = (q.data ?? []).filter((r) => r.status === c.status)
              return (
                <section key={c.status} className="kcol" aria-label={c.title}>
                  <header><span>{c.title}</span><span className="muted">{items.length}</span></header>
                  <AnimatePresence initial={false}>
                    {items.map((r) => (
                      <motion.article key={r.requestId} layout layoutId={r.requestId} className="card kcard" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 34 }}>
                        <div className="row" style={{ justifyContent: 'space-between' }}><b>{r.serviceTypeName}</b><StatusBadge kind="request" status={r.status} /></div>
                        {r.description && <p className="hint" style={{ margin: 0 }}>{r.description}</p>}
                        <span className="hint" style={{ margin: 0 }}>Solicitada {formatDateTime(r.requestedAt)}{r.completedAt && ` · Completada ${formatDateTime(r.completedAt)}`}</span>
                        {handle && r.status === 'registered' && <Button small loading={move.isPending && move.variables?.id === r.requestId} onClick={() => move.mutate({ id: r.requestId, to: 'in_progress' })}>Iniciar</Button>}
                        {handle && r.status === 'registered' && <Button small variant="secondary" onClick={() => setCompleting(r)}>Completar</Button>}
                        {handle && r.status !== 'completed' && r.status === 'in_progress' && <Button small variant="bronze" onClick={() => setCompleting(r)}>Completar</Button>}
                      </motion.article>
                    ))}
                  </AnimatePresence>
                  {items.length === 0 && <p className="hint" style={{ textAlign: 'center' }}>Sin solicitudes</p>}
                </section>
              )
            })}
          </div>
        </LayoutGroup>
      )}

      <CompleteDialog req={completing} loading={move.isPending} onClose={() => setCompleting(null)} onSubmit={(amount) => move.mutate({ id: completing!.requestId, to: 'completed', amount })} />
      <CreateDialog open={creating} onClose={() => setCreating(false)} />
    </>
  )
}

function CompleteDialog({ req, loading, onClose, onSubmit }: { req: ServiceRequest | null; loading: boolean; onClose: () => void; onSubmit: (a?: number) => void }) {
  const [amount, setAmount] = useState('')
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(amount === '' ? undefined : Number(amount)) }
  return (
    <Modal open={!!req} title="Completar solicitud" onClose={onClose}>
      <form className="col" onSubmit={submit}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{req?.serviceTypeName}. Si indicas un monto, se agregará como cargo al folio de la estadía.</p>
        <Input label="Monto a cobrar (S/)" optional type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={onClose} disabled={loading}>Volver</Button><Button type="submit" loading={loading}>Completar</Button></div>
      </form>
    </Modal>
  )
}

function CreateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast()
  const qc = useQueryClient()
  const [stay, setStay] = useState('')
  const [svc, setSvc] = useState('')
  const [desc, setDesc] = useState('')
  const types = useQuery({ queryKey: ['service-types'], queryFn: operations.listServiceTypes, staleTime: 3600_000, enabled: open })
  const mut = useMutation({
    mutationFn: () => operations.createServiceRequest({ stayId: stay, serviceTypeCode: svc, description: desc.trim() || undefined }),
    onSuccess: () => { toast.success('Solicitud registrada'); setStay(''); setSvc(''); setDesc(''); onClose(); void qc.invalidateQueries({ queryKey: ['service-requests'] }) },
    onError: (e) => toast.error('No se pudo crear la solicitud', errMessage(e)),
  })
  return (
    <Modal open={open} title="Nueva solicitud" onClose={onClose}>
      <form className="col" onSubmit={(e) => { e.preventDefault(); mut.mutate() }}>
        <StayPicker value={stay} onChange={setStay} required />
        <Select label="Tipo de servicio" value={svc} onChange={(e) => setSvc(e.target.value)} required><option value="">Selecciona</option>{types.data?.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select>
        <Textarea label="Descripción" optional maxLength={1000} value={desc} onChange={(e) => setDesc(e.target.value)} />
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mut.isPending} disabled={!stay || !svc}>Crear</Button></div>
      </form>
    </Modal>
  )
}
