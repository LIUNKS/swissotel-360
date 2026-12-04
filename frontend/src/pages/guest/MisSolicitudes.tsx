import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { operations } from '../../api'
import { buttonClass, EmptyState, ErrorState, Skeleton, StatusBadge } from '../../components'
import { formatDateTime } from '../../lib/format'
import { Title } from './parts/common'

export default function MisSolicitudes() {
  const q = useQuery({ queryKey: ['service-requests', 'mine'], queryFn: () => operations.listServiceRequests(), refetchInterval: 20_000 })
  const list = q.data && [...q.data].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
  return (
    <>
      <Title ey="Servicios" title="Mis solicitudes" sub="Se actualizan solas cada 20 segundos." />
      {q.isLoading ? (
        <div className="col" aria-busy="true" aria-label="Cargando">{[0, 1, 2].map((i) => <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}><Skeleton h={18} w="55%" /><Skeleton h={14} w="75%" /></div>)}</div>
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !list?.length ? (
        <EmptyState title="Aún no has pedido servicios" hint="Cuando pidas uno, podrás seguir su avance aquí." action={<Link to="/servicios" className={buttonClass('bronze')}>Pedir servicio</Link>} />
      ) : (
        <div className="col" style={{ gap: 12 }}>
          <AnimatePresence initial={false}>
            {list.map((s) => (
              <motion.article key={s.requestId} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontSize: 16 }}>{s.serviceTypeName}</b>
                  <StatusBadge kind="request" status={s.status} />
                </div>
                {s.description && <p style={{ margin: 0, fontSize: 14, color: '#4A463F' }}>{s.description}</p>}
                <span className="hint" style={{ margin: 0 }}>Pedido {formatDateTime(s.requestedAt)}{s.completedAt && ` · Completado ${formatDateTime(s.completedAt)}`}</span>
              </motion.article>
            ))}
          </AnimatePresence>
          <Link to="/servicios" className={buttonClass('secondary')}>Pedir otro servicio</Link>
        </div>
      )}
    </>
  )
}
