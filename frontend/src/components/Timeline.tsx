import { motion } from 'motion/react'

export interface TimelineItem { title: string; detail?: string; tone: 'ok' | 'warn' | 'bad' | 'info' | 'pending' }
const DOT = { ok: ['#1E5233', '#E4EFE7'], warn: ['#74490C', '#F5EAD2'], bad: ['#8A2C22', '#F3E1DE'], info: ['#24406B', '#E3E9F2'] } as const

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="tl">
      {items.map((it, i) => (
        <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08, duration: 0.25 }}>
          {it.tone === 'pending'
            ? <span className="dot pending" />
            : <span className="dot" style={{ background: DOT[it.tone][0], boxShadow: `0 0 0 4px ${DOT[it.tone][1]}` }} />}
          <div>
            <b style={{ fontSize: 14, color: it.tone === 'pending' ? 'var(--stone)' : undefined }}>{it.title}</b>
            {it.detail && <p className="hint" style={{ margin: '2px 0 0' }}>{it.detail}</p>}
          </div>
        </motion.li>
      ))}
    </ol>
  )
}
