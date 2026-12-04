import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { Button, buttonClass } from './Button'

const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } }
const Icon = ({ children, color }: { children: ReactNode; color: string }) => (
  <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4">{children}</svg>
)

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <motion.div className="state" {...fade}>
      <Icon color="#8C6A36"><path d="M3 10h18M5 10V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M4 10l1 10h14l1-10" /></Icon>
      <b>{title}</b>
      {hint && <p className="hint">{hint}</p>}
      {action}
    </motion.div>
  )
}

export function ErrorState({ title = 'No pudimos cargar la información', hint = 'Revisa tu conexión e inténtalo otra vez.', onRetry }: { title?: string; hint?: string; onRetry?: () => void }) {
  return (
    <motion.div className="state" role="alert" {...fade}>
      <Icon color="#8A2C22"><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></Icon>
      <b>{title}</b>
      <p className="hint">{hint}</p>
      {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
    </motion.div>
  )
}

export function NoPermission({ backTo = '/', backLabel = 'Volver al panel' }: { backTo?: string; backLabel?: string }) {
  return (
    <motion.div className="card state" style={{ margin: '24px auto', maxWidth: 520 }} {...fade}>
      <Icon color="#5E5A52"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>
      <b>Esta sección no está disponible para tu rol</b>
      <p className="hint">Si la necesitas, pídela a Gerencia.</p>
      <Link className={buttonClass('secondary')} to={backTo}>{backLabel}</Link>
    </motion.div>
  )
}
