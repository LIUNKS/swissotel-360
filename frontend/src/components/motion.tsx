import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'motion/react'

const list = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.25 } } }

interface P { children: ReactNode; className?: string; style?: CSSProperties }

/** Staggered entrance: wrap children in <StaggerItem>. */
export function StaggerList({ children, className, style }: P) {
  return <motion.div className={className} style={style} variants={list} initial="hidden" animate="show">{children}</motion.div>
}
export function StaggerItem({ children, className, style }: P) {
  return <motion.div className={className} style={style} variants={item} layout>{children}</motion.div>
}
