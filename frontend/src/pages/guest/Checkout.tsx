import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { reservations, rooms } from '../../api'
import type { PaymentType } from '../../api/reservations'
import { Button, buttonClass, ErrorState, useToast } from '../../components'
import { errMessage } from '../../lib/forms'
import { formatDate, formatMoney } from '../../lib/format'
import { Back, isProfileRequired, MissingParams, rangeError, roomQS, Row, SummaryCardSkeleton, Title, useRoomParams } from './parts/common'

const OPTS: { v: PaymentType; t: string; d: string; cta: string }[] = [
  { v: 'immediate', t: 'Pago inmediato', d: 'Tu reserva queda Pendiente y tienes 15 minutos para pagar en recepción. Si no pagas, se cancela sola.', cta: 'Reservar y pagar ahora' },
  { v: 'deferred', t: 'Pagar en el hotel', d: 'Tu reserva queda Confirmada al instante. Pagas al llegar o al salir.', cta: 'Reservar y pagar en el hotel' },
]

export default function Checkout() {
  const p = useRoomParams(useSearchParams()[0])
  const nav = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const [pt, setPt] = useState<PaymentType>('deferred')
  const ok = !!p.roomType && !rangeError(p.checkIn, p.checkOut)
  const quote = useQuery({ queryKey: ['quote', p.roomType, p.checkIn, p.checkOut], enabled: ok, queryFn: () => rooms.getQuote(p.roomType, { checkIn: p.checkIn, checkOut: p.checkOut }) })
  const avail = useQuery({ queryKey: ['availability', p.checkIn, p.checkOut], enabled: ok, queryFn: () => rooms.getAvailability({ checkIn: p.checkIn, checkOut: p.checkOut }) })
  const typeName = avail.data?.find((a) => a.roomTypePublicId === p.roomType)?.roomTypeName
  const create = useMutation({
    mutationFn: () => reservations.createReservation({ roomTypePublicId: p.roomType, checkInDate: p.checkIn, checkOutDate: p.checkOut, paymentType: pt }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['reservations'] }); toast.success('Reserva creada', `Código ${r.reservationCode}`); nav(`/confirmacion/${encodeURIComponent(r.reservationCode)}`, { replace: true }) },
    onError: (e) => { if (!isProfileRequired(e)) toast.error('No pudimos crear la reserva', errMessage(e)) },
  })
  const q = quote.data

  if (!ok) return <><Back to="/" /><MissingParams /></>
  return (
    <>
      <Back to={`/cotizacion?${roomQS(p)}`} label="Cotización" />
      <Title ey="Checkout" title="Confirma tu reserva" />
      {quote.isLoading ? <SummaryCardSkeleton /> : quote.isError || !q ? (
        <ErrorState title="No pudimos preparar tu reserva" onRetry={() => quote.refetch()} />
      ) : (
        <div className="col" style={{ gap: 20 }}>
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={{ font: "600 24px 'Cormorant Garamond', serif" }}>{typeName ?? 'Habitación'}</b>
            <Row k="Llegada" v={formatDate(q.checkIn)} />
            <Row k="Salida" v={formatDate(q.checkOut)} />
            <Row k={`${q.nights} ${q.nights === 1 ? 'noche' : 'noches'}`} v={formatMoney(q.totalAmount / q.nights)} />
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}><Row strong k="Total" v={formatMoney(q.totalAmount)} /></div>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <legend style={{ font: "600 22px 'Cormorant Garamond', serif", marginBottom: 10 }}>¿Cómo quieres pagar?</legend>
            {OPTS.map((o) => (
              <motion.label key={o.v} whileTap={{ scale: 0.98 }} className="card" style={{ display: 'flex', gap: 12, padding: 14, cursor: 'pointer', alignItems: 'flex-start', borderColor: pt === o.v ? 'var(--bronze)' : undefined, background: pt === o.v ? '#FBF8F2' : undefined }}>
                <input type="radio" name="pt" checked={pt === o.v} onChange={() => setPt(o.v)} style={{ width: 20, height: 20, accentColor: '#8C6A36', margin: '2px 0 0' }} />
                <span><b style={{ fontSize: 15 }}>{o.t}</b><span className="hint" style={{ display: 'block' }}>{o.d}</span></span>
              </motion.label>
            ))}
          </fieldset>
          {pt === 'immediate' && <p className="hint" style={{ margin: 0 }}>El cronómetro empieza al tocar Reservar.</p>}
          {isProfileRequired(create.error) && (
            <div role="alert" className="alert" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
              <b>Tu cuenta aún no tiene perfil de huésped</b>
              <span>Acércate a recepción para completar tu registro y luego vuelve a reservar.</span>
            </div>
          )}
          <Button className="g-btn" loading={create.isPending} onClick={() => create.mutate()}>{OPTS.find((o) => o.v === pt)!.cta}</Button>
          <Link to="/" className={buttonClass('ghost')}>Cancelar</Link>
        </div>
      )}
    </>
  )
}
