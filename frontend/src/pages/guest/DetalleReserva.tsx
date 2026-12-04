import { useState } from 'react'
import { useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { reservations, rooms } from '../../api'
import type { Reservation } from '../../api/reservations'
import { Button, ConfirmDialog, CountdownTimer, DetailSkeleton, ErrorState, Input, Select, StatusBadge, Timeline, useToast, type TimelineItem } from '../../components'
import { errMessage } from '../../lib/forms'
import { addDays, formatDate, formatDateTime, formatMoney } from '../../lib/format'
import { Back, Breakdown, Row, today, Title } from './parts/common'

const timeline = (r: Reservation): TimelineItem[] => {
  const t: TimelineItem[] = [{ title: 'Reserva creada', detail: formatDateTime(r.createdAt), tone: 'ok' }]
  if (r.status === 'cancelled') t.push({ title: 'Cancelada', tone: 'bad' })
  else if (r.status === 'pending') t.push({ title: 'Pendiente de pago', detail: r.holdExpiresAt ? `Vence ${formatDateTime(r.holdExpiresAt)}` : undefined, tone: 'warn' }, { title: 'Confirmación', tone: 'pending' })
  else {
    t.push({ title: 'Confirmada', tone: 'ok' })
    t.push(r.status === 'completed' ? { title: 'Estadía completada', tone: 'info' } : { title: `Llegada ${formatDate(r.checkInDate)}`, tone: 'pending' })
  }
  return t
}

function EditForm({ r, onDone }: { r: Reservation; onDone: () => void }) {
  const toast = useToast(), qc = useQueryClient()
  const [rt, setRt] = useState(r.roomType.publicId)
  const [ci, setCi] = useState(r.checkInDate)
  const [co, setCo] = useState(r.checkOutDate)
  const bad = !ci || !co ? 'Elige las fechas.' : co <= ci ? 'La salida debe ser posterior a la llegada.' : ci < today() && ci !== r.checkInDate ? 'La llegada no puede ser anterior a hoy.' : null
  const types = useQuery({ queryKey: ['room-types'], queryFn: rooms.listRoomTypes })
  const quote = useQuery({ queryKey: ['quote', rt, ci, co], enabled: !bad, queryFn: () => rooms.getQuote(rt, { checkIn: ci, checkOut: co }) })
  const save = useMutation({
    mutationFn: () => reservations.updateReservation(r.publicId, { roomTypePublicId: rt, checkInDate: ci, checkOutDate: co }),
    onSuccess: (n) => { qc.setQueryData(['reservation', r.publicId], n); qc.invalidateQueries({ queryKey: ['reservations'] }); toast.success('Reserva modificada'); onDone() },
    onError: (e) => toast.error('No pudimos modificar la reserva', errMessage(e)),
  })
  return (
    <motion.form className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14, overflow: 'hidden' }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
      onSubmit={(e) => { e.preventDefault(); if (!bad) save.mutate() }}>
      <b style={{ font: "600 22px 'Cormorant Garamond', serif" }}>Modificar reserva</b>
      <Select label="Tipo de habitación" value={rt} onChange={(e) => setRt(e.target.value)}>
        {types.data?.map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>) ?? <option value={rt}>{r.roomType.name}</option>}
      </Select>
      <Input type="date" label="Llegada" value={ci} min={today()} onChange={(e) => { setCi(e.target.value); if (e.target.value >= co) setCo(addDays(e.target.value, 1)) }} />
      <Input type="date" label="Salida" value={co} min={addDays(ci || today(), 1)} onChange={(e) => setCo(e.target.value)} error={bad} />
      {!bad && (quote.isLoading ? <div className="sk" style={{ height: 20 }} /> : quote.data ? <Row strong k={`Nuevo total (${quote.data.nights} noches)`} v={formatMoney(quote.data.totalAmount)} /> : quote.isError ? <p className="errt">No hay tarifa para esas fechas.</p> : null)}
      <div className="row"><Button variant="secondary" onClick={onDone}>Descartar</Button><Button type="submit" variant="bronze" loading={save.isPending} disabled={!!bad || !quote.data}>Guardar cambios</Button></div>
    </motion.form>
  )
}

export default function DetalleReserva() {
  const { id = '' } = useParams()
  const qc = useQueryClient(), toast = useToast()
  const [editing, setEditing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const q = useQuery({ queryKey: ['reservation', id], queryFn: () => reservations.getReservation(id) })
  const cancel = useMutation({
    mutationFn: (note?: string) => reservations.cancelReservation(id, note),
    onSuccess: (n) => { qc.setQueryData(['reservation', id], n); qc.invalidateQueries({ queryKey: ['reservations'] }); setCancelling(false); toast.success('Reserva cancelada') },
    onError: (e) => toast.error('No pudimos cancelar la reserva', errMessage(e)),
  })
  const r = q.data

  if (q.isLoading) return <><Back to="/mis-reservas" label="Mis reservas" /><DetailSkeleton /></>
  if (q.isError || !r) return <><Back to="/mis-reservas" label="Mis reservas" /><ErrorState title="No pudimos cargar la reserva" onRetry={() => q.refetch()} /></>
  const canCancel = r.status === 'pending' || r.status === 'confirmed'
  const canEdit = r.status === 'pending' || (r.status === 'confirmed' && r.paymentType === 'deferred')
  return (
    <div className="col" style={{ gap: 16 }}>
      <Back to="/mis-reservas" label="Mis reservas" />
      <Title ey={r.reservationCode} title={r.roomType.name} />
      <div><StatusBadge kind="reservation" status={r.status} /></div>
      {r.status === 'pending' && r.holdExpiresAt && <CountdownTimer expiresAt={r.holdExpiresAt} label="para pagar en recepción" onExpire={() => qc.invalidateQueries({ queryKey: ['reservation', id] })} />}
      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Row k="Huésped" v={r.guest.fullName} />
        <Row k="Llegada" v={formatDate(r.checkInDate)} />
        <Row k="Salida" v={formatDate(r.checkOutDate)} />
        <Row k="Noches" v={r.nights} />
        <Row k="Pago" v={r.paymentType === 'immediate' ? 'Inmediato' : 'En el hotel'} />
        {r.prepayment && <Row k="Prepago" v={r.prepayment.message} />}
      </div>
      <Breakdown items={r.priceBreakdown} total={r.totalAmount} />
      <div className="card" style={{ padding: 16 }}><Timeline items={timeline(r)} /></div>
      <AnimatePresence>{editing && <EditForm r={r} onDone={() => setEditing(false)} />}</AnimatePresence>
      {(canEdit || canCancel) && !editing && (
        <div className="col">
          {canEdit && <Button variant="secondary" className="g-btn" style={{ background: '#fff', color: 'var(--graphite)', borderColor: 'var(--line-2)' }} onClick={() => setEditing(true)}>Modificar fechas o habitación</Button>}
          {canCancel && <Button variant="danger" className="g-btn" onClick={() => setCancelling(true)}>Cancelar reserva</Button>}
        </div>
      )}
      <ConfirmDialog open={cancelling} danger title="¿Cancelar esta reserva?" message="Esta acción no se puede deshacer." confirmLabel="Sí, cancelar" cancelLabel="Mantener reserva"
        noteLabel="Motivo" noteMax={200} loading={cancel.isPending} onConfirm={(n) => cancel.mutate(n)} onClose={() => setCancelling(false)} />
    </div>
  )
}
