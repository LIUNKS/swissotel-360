import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { reservations, rooms } from '../../api'
import { ApiError } from '../../api/client'
import type { Reservation } from '../../api/reservations'
import { useCan } from '../../auth/AuthProvider'
import { Button, buttonClass, ConfirmDialog, CountdownTimer, DetailSkeleton, ErrorState, Input, PageHeader, Select, StatusBadge, Timeline, useToast, type TimelineItem } from '../../components'
import { addDays, formatDate, formatDateTime, formatMoney, toISODate } from '../../lib/format'
import { errMessage } from '../../lib/forms'

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line-3)', fontSize: 14 }}>
    <span style={{ color: 'var(--stone)' }}>{k}</span><span>{children}</span>
  </div>
)

function events(r: Reservation): TimelineItem[] {
  const t: TimelineItem[] = [{ title: 'Reserva creada', detail: formatDateTime(r.createdAt), tone: 'ok' }]
  if (r.status === 'pending') t.push({ title: 'Pago pendiente', detail: 'Se cancela sola al vencer el plazo.', tone: 'warn' }, { title: 'Confirmación', tone: 'pending' })
  else if (r.status === 'cancelled') t.push({ title: 'Reserva cancelada', tone: 'bad' })
  else {
    t.push({ title: r.paymentType === 'deferred' ? 'Confirmada · pago diferido' : 'Pago confirmado', tone: 'ok' })
    t.push(r.status === 'completed' ? { title: 'Estadía completada', tone: 'info' } : { title: 'Check-in', detail: `Esperado ${formatDate(r.checkInDate)}`, tone: 'pending' })
  }
  return t
}

export default function ReservaDetalle() {
  const { id = '' } = useParams()
  const can = useCan()
  const qc = useQueryClient()
  const toast = useToast()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const q = useQuery({ queryKey: ['reservation', id], queryFn: () => reservations.getReservation(id) })
  const r = q.data

  const done = (next: Reservation, msg: string) => { qc.setQueryData(['reservation', id], next); qc.invalidateQueries({ queryKey: ['reservations'] }); toast.success(msg) }
  const confirm = useMutation({ mutationFn: () => reservations.confirmReservation(id), onSuccess: (x) => done(x, 'Pago confirmado'), onError: (e) => toast.error('No se pudo confirmar', errMessage(e)) })
  const cancel = useMutation({
    mutationFn: (note?: string) => reservations.cancelReservation(id, note),
    onSuccess: (x) => { setCancelOpen(false); done(x, 'Reserva cancelada') },
    onError: (e) => { setCancelOpen(false); toast.error('No se pudo cancelar', errMessage(e)) },
  })

  if (q.isLoading) return <><PageHeader title="Reserva" /><DetailSkeleton /></>
  if (q.isError || !r) {
    const nf = q.error instanceof ApiError && q.error.status === 404
    return <><PageHeader title="Reserva" /><div className="card"><ErrorState title={nf ? 'Reserva no encontrada' : undefined} hint={nf ? 'Revisa el código o vuelve al listado.' : undefined} onRetry={nf ? undefined : () => q.refetch()} /></div></>
  }

  const editable = r.status === 'pending' || (r.status === 'confirmed' && r.paymentType === 'deferred')
  const cancellable = r.status === 'pending' || r.status === 'confirmed'
  return (
    <>
      <PageHeader eyebrow="Reserva" title={r.reservationCode} subtitle={`${r.guest.fullName} · ${r.roomType.name}`}
        actions={<>
          <StatusBadge kind="reservation" status={r.status} />
          <Link className={buttonClass('secondary')} to="/staff/reservas">Volver</Link>
        </>} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 16, alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          {r.status === 'pending' && r.holdExpiresAt && <CountdownTimer expiresAt={r.holdExpiresAt} label="para confirmar el pago" onExpire={() => q.refetch()} />}
          <section className="card" style={{ padding: 24 }}>
            <h2 className="sec" style={{ fontSize: 24, marginBottom: 8 }}>Detalle</h2>
            <Row k="Huésped">{can('guests.view') ? <Link to={`/staff/huespedes/${r.guest.publicId}`}>{r.guest.fullName}</Link> : r.guest.fullName}</Row>
            <Row k="Habitación">{r.roomType.name}</Row>
            <Row k="Check-in">{formatDate(r.checkInDate)}</Row>
            <Row k="Check-out">{formatDate(r.checkOutDate)}</Row>
            <Row k="Noches">{r.nights}</Row>
            <Row k="Tipo de pago">{r.paymentType === 'immediate' ? 'Inmediato' : 'Diferido'}</Row>
            {r.prepayment && <Row k="Prepago">{r.prepayment.message}</Row>}
            <Row k="Creada">{formatDateTime(r.createdAt)}</Row>
            <details style={{ marginTop: 12 }}>
              <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 500 }}>Desglose de precio</summary>
              <table className="t" style={{ marginTop: 8 }}><tbody>
                {r.priceBreakdown.map((b) => <tr key={b.date}><td>{formatDate(b.date)}</td><td style={{ textAlign: 'right' }}>{formatMoney(b.price)}</td></tr>)}
              </tbody></table>
            </details>
            <p style={{ margin: '16px 0 0', display: 'flex', justifyContent: 'space-between', font: "600 26px 'Cormorant Garamond', serif" }}><span>Total</span><span>{formatMoney(r.totalAmount)}</span></p>
          </section>
          <AnimatePresence>
            {editing && editable && <EditForm key="edit" r={r} onClose={() => setEditing(false)} onSaved={(x) => { setEditing(false); done(x, 'Reserva modificada') }} />}
          </AnimatePresence>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <section className="card" style={{ padding: 24 }}>
            <h2 className="sec" style={{ fontSize: 24, marginBottom: 12 }}>Historial</h2>
            <Timeline items={events(r)} />
          </section>
          <motion.section layout className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="sec" style={{ fontSize: 24 }}>Acciones</h2>
            {r.status === 'pending' && can('payments.process') && <Button loading={confirm.isPending} onClick={() => confirm.mutate()}>Confirmar pago</Button>}
            {r.status === 'confirmed' && can('stays.checkin') && <Link className={buttonClass('primary')} to={`/staff/check-in?code=${encodeURIComponent(r.reservationCode)}`}>Hacer check-in</Link>}
            {editable && can('reservations.create') && !editing && <Button variant="secondary" onClick={() => setEditing(true)}>Modificar</Button>}
            {cancellable && can('reservations.cancel') && <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancelar reserva</Button>}
            {(r.status === 'cancelled' || r.status === 'completed') && <p className="hint" style={{ margin: 0 }}>Esta reserva ya no admite cambios.</p>}
          </motion.section>
        </div>
      </div>
      <ConfirmDialog open={cancelOpen} danger loading={cancel.isPending} title="¿Cancelar esta reserva?" message="Esta acción no se puede deshacer." confirmLabel="Cancelar reserva" cancelLabel="Volver"
        noteLabel="Motivo" noteMax={200} onConfirm={(n) => cancel.mutate(n)} onClose={() => setCancelOpen(false)} />
    </>
  )
}

function EditForm({ r, onClose, onSaved }: { r: Reservation; onClose: () => void; onSaved: (r: Reservation) => void }) {
  const toast = useToast()
  const [type, setType] = useState(r.roomType.publicId)
  const [inn, setInn] = useState(r.checkInDate)
  const [out, setOut] = useState(r.checkOutDate)
  const types = useQuery({ queryKey: ['room-types'], queryFn: rooms.listRoomTypes })
  const err = inn < toISODate() ? 'El check-in no puede ser anterior a hoy.' : out <= inn ? 'El check-out debe ser posterior al check-in.' : undefined
  const save = useMutation({
    mutationFn: () => reservations.updateReservation(r.publicId, { roomTypePublicId: type, checkInDate: inn, checkOutDate: out }),
    onSuccess: onSaved, onError: (e) => toast.error('No se pudo modificar', errMessage(e)),
  })
  return (
    <motion.section className="card" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="sec" style={{ fontSize: 24 }}>Modificar reserva</h2>
      <Select label="Tipo de habitación" value={type} onChange={(e) => setType(e.target.value)}>
        {(types.data ?? [{ publicId: r.roomType.publicId, name: r.roomType.name }]).map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>)}
      </Select>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Input label="Check-in" type="date" min={toISODate()} value={inn} onChange={(e) => setInn(e.target.value)} />
        <Input label="Check-out" type="date" min={addDays(inn, 1)} value={out} onChange={(e) => setOut(e.target.value)} />
      </div>
      {err && <p className="errt" role="alert" style={{ margin: 0 }}>{err}</p>}
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>Descartar</Button>
        <Button loading={save.isPending} disabled={!!err} onClick={() => save.mutate()}>Guardar cambios</Button>
      </div>
    </motion.section>
  )
}
