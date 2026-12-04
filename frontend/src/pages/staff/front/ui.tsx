import { useEffect, useState, type ReactNode } from 'react'
import { animate, motion } from 'motion/react'
import { Skeleton } from '../../../components'

/** Animated count-up number. */
export function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const c = animate(0, value, { duration: 0.8, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [value])
  return <>{n}</>
}

export function StatTile({ label, value, hint, loading, tone }: { label: string; value?: number; hint?: ReactNode; loading?: boolean; tone?: 'ok' | 'warn' | 'bad' | 'info' }) {
  const color = tone ? `var(--${tone})` : 'var(--graphite)'
  return (
    <motion.div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
      <span className="ey">{label}</span>
      {loading || value === undefined ? <Skeleton h={40} w={80} /> : <span style={{ font: "600 44px/1 'Cormorant Garamond', serif", color }}><CountUp value={value} /></span>}
      {hint && <span className="hint" style={{ margin: 0 }}>{hint}</span>}
    </motion.div>
  )
}

export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

export const DOC_RULES: Record<string, { re: RegExp; msg: string; max: number }> = {
  DNI: { re: /^\d{8}$/, msg: 'El DNI debe tener exactamente 8 dígitos.', max: 8 },
  PASSPORT: { re: /^[A-Za-z0-9]{1,20}$/, msg: 'Solo letras y números, hasta 20 caracteres.', max: 20 },
  CE: { re: /^[A-Za-z0-9]{1,20}$/, msg: 'Solo letras y números, hasta 20 caracteres.', max: 20 },
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
