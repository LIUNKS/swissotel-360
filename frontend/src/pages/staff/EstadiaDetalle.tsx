import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Button, buttonClass, CodeCard, ConfirmDialog, DetailSkeleton, EmptyState, ErrorState, Input, PageHeader, Select, StatusBadge, Textarea, useToast } from '../../components'
import { operations } from '../../api'
import type { DigitalKey } from '../../api/operations'
import { useCan } from '../../auth/AuthProvider'
import { errMessage } from '../../lib/forms'
import { formatDateTime } from '../../lib/format'

export default function EstadiaDetalle() {
  const { stayId = '' } = useParams()
  const can = useCan()
  const toast = useToast()
  const qc = useQueryClient()
  const [fresh, setFresh] = useState<DigitalKey | null>(null)
  const [keys, setKeys] = useState<DigitalKey[]>([]) // session-only: no list-keys endpoint
  const [manualKey, setManualKey] = useState('')
  const [confirmOut, setConfirmOut] = useState(false)
  const [svc, setSvc] = useState('')
  const [desc, setDesc] = useState('')

  const stay = useQuery({ queryKey: ['stay', stayId], queryFn: () => operations.getStay(stayId) })
  const reqs = useQuery({ queryKey: ['service-requests', { stayId }], queryFn: () => operations.listServiceRequests({ stayId }), enabled: can('service_requests.view') })
  const types = useQuery({ queryKey: ['service-types'], queryFn: operations.listServiceTypes, staleTime: 3600_000, enabled: can('service_requests.create') })

  const newKey = useMutation({
    mutationFn: () => operations.createDigitalKey(stayId),
    onSuccess: (k) => { setFresh(k); setKeys((l) => [k, ...l]); toast.success('Llave emitida') },
    onError: (e) => toast.error('No se pudo emitir la llave', errMessage(e)),
  })
  const revoke = useMutation({
    mutationFn: (keyId: string) => operations.revokeDigitalKey(keyId),
    onSuccess: (k) => {
      setKeys((l) => l.map((x) => (x.keyId === k.keyId ? { ...x, status: k.status } : x)))
      setFresh((f) => (f?.keyId === k.keyId ? null : f))
      setManualKey(''); toast.success('Llave revocada')
    },
    onError: (e) => toast.error('No se pudo revocar la llave', errMessage(e)),
  })
  const out = useMutation({
    mutationFn: () => operations.checkOut(stayId),
    onSuccess: () => { setConfirmOut(false); toast.success('Check-out realizado', 'La habitación pasó a limpieza.'); void qc.invalidateQueries({ queryKey: ['stay', stayId] }); void qc.invalidateQueries({ queryKey: ['stays'] }); void qc.invalidateQueries({ queryKey: ['rooms'] }) },
    onError: (e) => { setConfirmOut(false); toast.error('No se pudo hacer el check-out', errMessage(e)) },
  })
  const create = useMutation({
    mutationFn: () => operations.createServiceRequest({ stayId, serviceTypeCode: svc, description: desc.trim() || undefined }),
    onSuccess: () => { setSvc(''); setDesc(''); toast.success('Solicitud registrada'); void qc.invalidateQueries({ queryKey: ['service-requests'] }) },
    onError: (e) => toast.error('No se pudo crear la solicitud', errMessage(e)),
  })

  if (stay.isLoading) return <DetailSkeleton />
  if (stay.isError || !stay.data) return <ErrorState title="No encontramos la estadía" onRetry={() => void stay.refetch()} />
  const s = stay.data
  const active = s.status === 'active'

  return (
    <>
      <PageHeader eyebrow="Estadías y llaves" title={`Habitación ${s.roomNumber}`} subtitle={`Check-in ${formatDateTime(s.checkedInAt)}${s.checkedOutAt ? ` · Check-out ${formatDateTime(s.checkedOutAt)}` : ''}`}
        actions={<>
          <StatusBadge kind="stay" status={s.status} />
          {can('billing.view') && <Link className={buttonClass('secondary')} to={`/staff/folio/${s.stayId}`}>Ver folio</Link>}
          {active && can('stays.checkout') && <Button variant="danger" onClick={() => setConfirmOut(true)}>Check-out</Button>}
        </>} />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {can('keys.manage') && (
          <section className="card pad col">
            <h2 className="sec" style={{ fontSize: 24 }}>Llaves digitales</h2>
            <AnimatePresence>
              {fresh && (
                <motion.div key={fresh.keyId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="col">
                  <CodeCard variant="dark" label="Nueva llave" code={fresh.accessCode} hint="Se muestra una sola vez." />
                  <Button variant="secondary" small onClick={() => setFresh(null)} style={{ alignSelf: 'flex-start' }}>Ya la copié, ocultar</Button>
                </motion.div>
              )}
            </AnimatePresence>
            {active && <Button loading={newKey.isPending} onClick={() => newKey.mutate()} style={{ alignSelf: 'flex-start' }}>Emitir nueva llave</Button>}
            {keys.length > 0 && (
              <ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0, gap: 8 }}>
                {keys.map((k) => (
                  <li key={k.keyId} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line-3)', paddingBottom: 8 }}>
                    <span className="mono" style={{ fontSize: 12 }}>{k.keyId}</span>
                    <span className="row"><StatusBadge kind="key" status={k.status} />
                      {k.status === 'active' && <Button variant="secondary" small loading={revoke.isPending && revoke.variables === k.keyId} onClick={() => revoke.mutate(k.keyId)}>Revocar</Button>}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="hint">Solo se listan las llaves emitidas en esta sesión; el sistema no ofrece listado.</p>
            <form className="row" style={{ alignItems: 'flex-end' }} onSubmit={(e: FormEvent) => { e.preventDefault(); if (manualKey.trim()) revoke.mutate(manualKey.trim()) }}>
              <div style={{ flex: '1 1 200px' }}><Input label="Revocar por ID de llave" value={manualKey} onChange={(e) => setManualKey(e.target.value)} placeholder="keyId" /></div>
              <Button type="submit" variant="secondary" disabled={!manualKey.trim()} loading={revoke.isPending && revoke.variables === manualKey.trim()}>Revocar</Button>
            </form>
          </section>
        )}

        {can('service_requests.view') && (
          <section className="card pad col">
            <h2 className="sec" style={{ fontSize: 24 }}>Solicitudes de servicio</h2>
            {reqs.isLoading ? <DetailSkeleton /> : reqs.isError ? <ErrorState onRetry={() => void reqs.refetch()} />
              : !reqs.data?.length ? <EmptyState title="Sin solicitudes" hint="Esta estadía aún no tiene solicitudes." />
              : reqs.data.map((r) => (
                <motion.div key={r.requestId} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line-3)', paddingBottom: 8 }}>
                  <div><b style={{ fontSize: 14 }}>{r.serviceTypeName}</b>{r.description && <p className="hint" style={{ margin: 0 }}>{r.description}</p>}</div>
                  <StatusBadge kind="request" status={r.status} />
                </motion.div>
              ))}
            {active && can('service_requests.create') && (
              <form className="col" onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate() }}>
                <Select label="Nuevo servicio" value={svc} onChange={(e) => setSvc(e.target.value)} required>
                  <option value="">Selecciona un tipo</option>
                  {types.data?.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
                </Select>
                <Textarea label="Descripción" optional maxLength={1000} value={desc} onChange={(e) => setDesc(e.target.value)} />
                <Button type="submit" loading={create.isPending} disabled={!svc} style={{ alignSelf: 'flex-start' }}>Crear solicitud</Button>
              </form>
            )}
          </section>
        )}
      </div>

      <ConfirmDialog open={confirmOut} danger title="¿Hacer check-out?" confirmLabel="Hacer check-out" loading={out.isPending}
        message="La habitación pasará a limpieza y la reserva se marcará como completada. Revisa que el folio esté saldado antes de continuar."
        onConfirm={() => out.mutate()} onClose={() => setConfirmOut(false)} />
    </>
  )
}
