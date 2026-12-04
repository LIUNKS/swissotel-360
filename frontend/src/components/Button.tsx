import type { ComponentProps, ReactNode } from 'react'
import { motion } from 'motion/react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'bronze'
const V: Record<ButtonVariant, string> = { primary: '', secondary: 'btn-s', ghost: 'btn-g', danger: 'btn-d', bronze: 'btn-b' }

/** className for anchors / router <Link> that must look like a button. */
export const buttonClass = (variant: ButtonVariant = 'primary', small = false) => `btn ${V[variant]} ${small ? 'btn-sm' : ''}`.trim()

interface Props extends Omit<ComponentProps<typeof motion.button>, 'children'> {
  children?: ReactNode
  variant?: ButtonVariant
  small?: boolean
  /** Shows a spinner and disables the button (keeps the label). */
  loading?: boolean
}

export function Button({ variant = 'primary', small, loading, disabled, className, children, type = 'button', ...rest }: Props) {
  const off = disabled || loading
  return (
    <motion.button
      type={type}
      className={`${buttonClass(variant, small)} ${className ?? ''}`}
      disabled={off}
      aria-busy={loading || undefined}
      whileHover={off ? undefined : { y: -1 }}
      whileTap={off ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12 }}
      {...rest}
    >
      {loading && <span className="spin" aria-hidden="true" />}
      {children}
    </motion.button>
  )
}
