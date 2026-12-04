import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { ApiError } from '../../../api/client'
import { addDays, formatDate, formatMoney, toISODate } from '../../../lib/format'
import { ErrorState } from '../../../components'

export const isProfileRequired = (e: unknown) => e instanceof ApiError && e.code === 'GUEST_PROFILE_REQUIRED'

export const today = () => toISODate()
/** Returns an error message for an invalid date range, or null. */
export const rangeError = (checkIn: string, checkOut: string): string | null =>
  !checkIn || !checkOut ? 'Elige las fechas de llegada y salida.'
    : checkIn < today() ? 'La llegada no puede ser anterior a hoy.'
      : checkOut <= checkIn ? 'La salida debe ser posterior a la llegada.' : null
export { addDays }

export function Back({ to, label = 'Volver' }: { to: string; label?: string }) {
  return (
    <Link to={to} className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, fontSize: 14, textDecoration: 'none' }}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 5l-7 7 7 7" /></svg>{label}
    </Link>
  )
}

export function Title({ ey, title, sub }: { ey?: string; title: string; sub?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '4px 0 20px' }}>
      {ey && <span className="ey">{ey}</span>}
      <h1 style={{ font: "600 34px/1.05 'Cormorant Garamond', serif" }}>{title}</h1>
      {sub && <p style={{ margin: 0, fontSize: 14, color: '#4A463F', lineHeight: 1.5 }}>{sub}</p>}
    </div>
  )
}

export const Row = ({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: strong ? 16 : 14, fontWeight: strong ? 600 : 400, color: strong ? undefined : '#4A463F' }}>
    <span>{k}</span><span style={{ textAlign: 'right' }}>{v}</span>
  </div>
)

/** Animated money counter. */
export function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0)
  const txt = useTransform(mv, (v) => formatMoney(v))
  useEffect(() => { const c = animate(mv, value, { duration: 0.8, ease: 'easeOut' }); return () => c.stop() }, [value, mv])
  return <motion.span>{txt}</motion.span>
}

/** Per-night price breakdown with staggered entrance. */
export function Breakdown({ items, total }: { items: { date: string; price: number }[]; total: number }) {
  return (
    <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((b, i) => (
        <motion.div key={b.date} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i, duration: 0.25 }}>
          <Row k={`Noche del ${formatDate(b.date)}`} v={formatMoney(b.price)} />
        </motion.div>
      ))}
      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
        <Row strong k="Total" v={<CountUp value={total} />} />
      </div>
    </div>
  )
}

export function SummaryCardSkeleton() {
  return <div className="card" aria-busy="true" style={{ padding: 20 }}><div className="sk" style={{ height: 120 }} /></div>
}

export const MissingParams = () => (
  <ErrorState title="Faltan datos de la búsqueda" hint="Vuelve a buscar disponibilidad para continuar." />
)
export const useRoomParams = (sp: URLSearchParams) => ({
  roomType: sp.get('roomType') ?? '', checkIn: sp.get('checkIn') ?? '', checkOut: sp.get('checkOut') ?? '', guests: sp.get('guests') ?? '',
})
export const roomQS = (p: { roomType: string; checkIn: string; checkOut: string; guests?: string }) =>
  new URLSearchParams({ roomType: p.roomType, checkIn: p.checkIn, checkOut: p.checkOut, ...(p.guests ? { guests: p.guests } : {}) }).toString()
