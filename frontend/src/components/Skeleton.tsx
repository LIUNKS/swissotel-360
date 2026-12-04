import type { CSSProperties } from 'react'

export function Skeleton({ h = 14, w = '100%', style }: { h?: number; w?: number | string; style?: CSSProperties }) {
  return <div className="sk" aria-hidden="true" style={{ height: h, width: w, ...style }} />
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando" style={{ padding: '16px 24px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 }}>
          {Array.from({ length: cols }, (_, j) => <Skeleton key={j} h={18} w={j === 0 ? '80%' : '60%'} />)}
        </div>
      ))}
    </div>
  )
}

export function CardsSkeleton({ count = 6, h = 120 }: { count?: number; h?: number }) {
  return (
    <div className="grid-auto" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Skeleton h={14} w="60%" /><Skeleton h={h - 60} /><Skeleton h={14} w="40%" />
        </div>
      ))}
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="card" aria-busy="true" aria-label="Cargando" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton h={14} w="30%" />
      <Skeleton h={32} w="55%" />
      <Skeleton h={40} />
      <Skeleton h={40} />
      <Skeleton h={40} w="80%" />
    </div>
  )
}
