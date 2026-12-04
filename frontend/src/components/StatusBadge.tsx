import { motion } from 'motion/react'

type Tone = 'ok' | 'info' | 'warn' | 'bad' | 'neu'

/** Single source of truth: entity + status -> Spanish label + color class. */
export const STATUS = {
  room: { available: ['Disponible', 'ok'], occupied: ['Ocupada', 'info'], cleaning: ['En limpieza', 'warn'], out_of_service: ['Fuera de servicio', 'bad'] },
  reservation: { pending: ['Pendiente', 'warn'], confirmed: ['Confirmada', 'ok'], cancelled: ['Cancelada', 'bad'], completed: ['Completada', 'info'] },
  request: { registered: ['Registrada', 'neu'], in_progress: ['En progreso', 'warn'], completed: ['Completada', 'ok'] },
  stay: { active: ['Activa', 'ok'], closed: ['Cerrada', 'neu'] },
  key: { active: ['Activa', 'ok'], revoked: ['Revocada', 'bad'] },
  folio: { open: ['Abierto', 'ok'], closed: ['Cerrado', 'neu'] },
  payment: { pending: ['Pendiente', 'warn'], processed: ['Procesado', 'ok'], rejected: ['Rechazado', 'bad'] },
} as const satisfies Record<string, Record<string, readonly [string, Tone]>>

export type StatusKind = keyof typeof STATUS

export const statusInfo = (kind: StatusKind, status: string): { label: string; tone: Tone } => {
  const hit = (STATUS[kind] as Record<string, readonly [string, Tone]>)[status.toLowerCase()]
  return hit ? { label: hit[0], tone: hit[1] } : { label: status, tone: 'neu' }
}

export function StatusBadge({ kind, status, className = '' }: { kind: StatusKind; status: string; className?: string }) {
  const { label, tone } = statusInfo(kind, status)
  return (
    <motion.span layout key={status} className={`b ${tone} ${className}`} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18 }}>
      {label}
    </motion.span>
  )
}
