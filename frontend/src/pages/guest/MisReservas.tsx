import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { reservations } from '../../api'
import { buttonClass, EmptyState, ErrorState, Skeleton, StaggerItem, StaggerList, StatusBadge } from '../../components'
import { formatDate, formatMoney } from '../../lib/format'
import { isProfileRequired, Title } from './parts/common'

export default function MisReservas() {
  const q = useQuery({ queryKey: ['reservations', 'mine'], queryFn: () => reservations.listReservations({ size: 50 }), retry: (n, e) => !isProfileRequired(e) && n < 2 })
  const list = q.data?.content

  return (
    <>
      <Title ey="Mis reservas" title="Tus estadías" />
      {q.isLoading ? (
        <div className="col" aria-busy="true" aria-label="Cargando">{[0, 1, 2].map((i) => <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}><Skeleton h={14} w="40%" /><Skeleton h={22} w="60%" /><Skeleton h={14} w="80%" /></div>)}</div>
      ) : isProfileRequired(q.error) ? (
        <EmptyState title="Aún no tienes perfil de huésped" hint="Acércate a recepción para completar tu registro y poder ver y crear reservas." />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !list?.length ? (
        <EmptyState title="Aún no tienes reservas" hint="Busca disponibilidad y reserva tu primera estadía." action={<Link to="/" className={buttonClass('bronze')}>Buscar habitaciones</Link>} />
      ) : (
        <StaggerList className="col" style={{ gap: 14 }}>
          {list.map((r) => (
            <StaggerItem key={r.publicId}>
              <motion.div whileTap={{ scale: 0.98 }}>
                <Link to={`/mis-reservas/${r.publicId}`} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16, textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{r.reservationCode}</span>
                    <StatusBadge kind="reservation" status={r.status} />
                  </div>
                  <b style={{ font: "600 24px 'Cormorant Garamond', serif" }}>{r.roomTypeName}</b>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#4A463F' }}>
                    <span>{formatDate(r.checkInDate)} → {formatDate(r.checkOutDate)}</span><b>{formatMoney(r.totalAmount)}</b>
                  </div>
                </Link>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerList>
      )}
    </>
  )
}
