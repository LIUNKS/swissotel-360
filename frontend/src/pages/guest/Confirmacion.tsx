import { Link, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { reservations } from '../../api'
import { buttonClass, CodeCard, CountdownTimer, ErrorState, StatusBadge } from '../../components'
import { formatDate, formatMoney } from '../../lib/format'
import { Row, SummaryCardSkeleton } from './parts/common'

export default function Confirmacion() {
  const { code = '' } = useParams()
  const qc = useQueryClient()
  const key = ['reservation-code', code]
  const q = useQuery({ queryKey: key, queryFn: () => reservations.getReservationByCode(code) })
  const r = q.data

  if (q.isLoading) return <SummaryCardSkeleton />
  if (q.isError || !r) return <ErrorState title="No encontramos tu reserva" onRetry={() => q.refetch()} />
  const pending = r.status === 'pending' && !!r.holdExpiresAt
  const cancelled = r.status === 'cancelled'
  return (
    <div className="col" style={{ gap: 18, alignItems: 'stretch' }}>
      <div style={{ textAlign: 'center', paddingTop: 12 }}>
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          style={{ width: 72, height: 72, borderRadius: '50%', margin: '0 auto 12px', display: 'grid', placeItems: 'center', background: cancelled ? 'var(--bad-bg)' : pending ? 'var(--warn-bg)' : 'var(--ok-bg)' }}>
          <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={cancelled ? '#8A2C22' : pending ? '#74490C' : '#1E5233'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d={cancelled ? 'M6 6l12 12M18 6L6 18' : 'M5 12l5 5 9-10'} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} />
          </svg>
        </motion.div>
        <h1 style={{ font: "600 34px/1.05 'Cormorant Garamond', serif" }}>{cancelled ? 'Reserva cancelada' : pending ? 'Reserva registrada' : '¡Reserva confirmada!'}</h1>
        <div style={{ marginTop: 10 }}><StatusBadge kind="reservation" status={r.status} /></div>
      </div>
      <CodeCard label="Código de reserva" code={r.reservationCode} hint="Preséntalo en recepción al llegar." />
      {pending && (
        <>
          <CountdownTimer expiresAt={r.holdExpiresAt!} label="para pagar en recepción" onExpire={() => qc.invalidateQueries({ queryKey: key })} />
          <p className="hint" style={{ margin: 0 }}>El pago se realiza en recepción. Si el tiempo vence, la reserva se cancela automáticamente.</p>
        </>
      )}
      <motion.div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <b style={{ font: "600 22px 'Cormorant Garamond', serif" }}>{r.roomType.name}</b>
        <Row k="Llegada" v={formatDate(r.checkInDate)} />
        <Row k="Salida" v={formatDate(r.checkOutDate)} />
        <Row k="Pago" v={r.paymentType === 'immediate' ? 'Inmediato' : 'En el hotel'} />
        <Row strong k="Total" v={formatMoney(r.totalAmount)} />
      </motion.div>
      <Link to={`/mis-reservas/${r.publicId}`} className={`${buttonClass('secondary')} g-btn`} style={{ background: '#fff', color: 'var(--graphite)', borderColor: 'var(--line-2)' }}>Ver detalle</Link>
      <Link to="/mis-reservas" className={buttonClass('ghost')}>Ir a mis reservas</Link>
    </div>
  )
}
