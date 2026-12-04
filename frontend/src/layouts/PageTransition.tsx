import { useLocation, useOutlet } from 'react-router'
import { Suspense } from 'react'
import { DetailSkeleton } from '../components'
import { AnimatePresence, motion } from 'motion/react'

/** Route-change transition: fade + slight y. Exit keeps the previous outlet element. */
export function PageTransition() {
  const { pathname } = useLocation()
  const outlet = useOutlet()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
        <Suspense fallback={<DetailSkeleton />}>{outlet}</Suspense>
      </motion.div>
    </AnimatePresence>
  )
}
