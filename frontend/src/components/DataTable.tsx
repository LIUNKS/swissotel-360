import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Button } from './Button'
import { EmptyState, ErrorState } from './States'
import { TableSkeleton } from './Skeleton'

export interface Column<T> { key: string; header: ReactNode; render: (row: T) => ReactNode; align?: 'right'; mono?: boolean }
/** Subset of Spring's Page used for paging. */
export interface PageInfo { number: number; size: number; totalElements: number; totalPages: number }

export function Pagination({ page, onPage }: { page: PageInfo; onPage: (n: number) => void }) {
  const { number: cur, totalPages: total, size, totalElements } = page
  const from = totalElements === 0 ? 0 : cur * size + 1
  const to = Math.min((cur + 1) * size, totalElements)
  const nums: (number | '…')[] = []
  for (let i = 0; i < total; i++) {
    if (i === 0 || i === total - 1 || Math.abs(i - cur) <= 1) nums.push(i)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  return (
    <div className="pager">
      <span>Mostrando {from}–{to} de {totalElements}</span>
      {total > 1 && (
        <nav aria-label="Paginación" style={{ display: 'flex', gap: 6 }}>
          <Button variant="secondary" small aria-label="Anterior" disabled={cur === 0} onClick={() => onPage(cur - 1)}>‹</Button>
          {nums.map((n, i) => n === '…'
            ? <span key={`e${i}`} style={{ alignSelf: 'center', padding: '0 4px' }}>…</span>
            : <Button key={n} variant={n === cur ? 'primary' : 'secondary'} small style={{ minWidth: 34 }} aria-current={n === cur ? 'page' : undefined} onClick={() => onPage(n)}>{n + 1}</Button>)}
          <Button variant="secondary" small aria-label="Siguiente" disabled={cur >= total - 1} onClick={() => onPage(cur + 1)}>›</Button>
        </nav>
      )}
    </div>
  )
}

interface Props<T> {
  title?: string
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  loading?: boolean
  error?: boolean
  onRetry?: () => void
  /** Filter controls rendered in the header toolbar (Select/Input/Buttons). */
  filters?: ReactNode
  page?: PageInfo
  onPage?: (n: number) => void
  emptyTitle?: string
  emptyHint?: string
  emptyAction?: ReactNode
}

export function DataTable<T>({ title, columns, rows, rowKey, loading, error, onRetry, filters, page, onPage, emptyTitle = 'No hay resultados', emptyHint, emptyAction }: Props<T>) {
  return (
    <section className="card" style={{ overflow: 'hidden' }}>
      {(title || filters) && (
        <div className="filters">
          {title && <h2 className="sec" style={{ flex: '1 1 200px', fontSize: 26 }}>{title}</h2>}
          {filters}
        </div>
      )}
      {loading ? <TableSkeleton cols={Math.min(columns.length, 6)} />
        : error ? <ErrorState onRetry={onRetry} />
        : !rows || rows.length === 0 ? <EmptyState title={emptyTitle} hint={emptyHint} action={emptyAction} />
        : (
          <div style={{ overflowX: 'auto' }}>
            <table className="t">
              <thead><tr>{columns.map((c) => <th key={c.key} style={c.align ? { textAlign: c.align } : undefined}>{c.header}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <motion.tr key={rowKey(r)} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: Math.min(i, 10) * 0.025 }}>
                    {columns.map((c) => <td key={c.key} className={c.mono ? 'mono' : undefined} style={c.align ? { textAlign: c.align } : undefined}>{c.render(r)}</td>)}
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {page && onPage && !loading && !error && rows && rows.length > 0 && <Pagination page={page} onPage={onPage} />}
    </section>
  )
}
