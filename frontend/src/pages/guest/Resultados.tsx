import { Link, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { rooms } from '../../api'
import { buttonClass, EmptyState, ErrorState, Skeleton, StaggerItem, StaggerList } from '../../components'
import { formatDate, formatMoney } from '../../lib/format'
import { Back, MissingParams, rangeError, roomQS, Title } from './parts/common'

export default function Resultados() {
  const [sp] = useSearchParams()
  const checkIn = sp.get('checkIn') ?? '', checkOut = sp.get('checkOut') ?? '', guests = sp.get('guests') ?? ''
  const bad = rangeError(checkIn, checkOut)
  const q = useQuery({
    queryKey: ['availability', checkIn, checkOut, guests],
    enabled: !bad,
    queryFn: () => rooms.getAvailability({ checkIn, checkOut, guests: guests ? Number(guests) : undefined }),
  })

  if (bad) return <><Back to="/" /><MissingParams /></>
  const list = q.data?.filter((a) => a.availableRooms > 0)
  return (
    <>
      <Back to="/" label="Cambiar fechas" />
      <Title ey={`${formatDate(checkIn)} → ${formatDate(checkOut)}`} title="Habitaciones disponibles" sub={guests ? `Para ${guests} ${guests === '1' ? 'huésped' : 'huéspedes'}` : undefined} />
      {q.isLoading ? (
        <div className="col" aria-busy="true" aria-label="Cargando">{[0, 1, 2].map((i) => <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}><Skeleton h={22} w="50%" /><Skeleton h={14} w="70%" /><Skeleton h={40} /></div>)}</div>
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !list?.length ? (
        <EmptyState title="Sin disponibilidad" hint="No hay habitaciones libres para esas fechas. Prueba con otras fechas o menos huéspedes." action={<Link to="/" className={buttonClass('secondary')}>Cambiar fechas</Link>} />
      ) : (
        <StaggerList className="col" style={{ gap: 16 }}>
          {list.map((a) => {
            const qs = roomQS({ roomType: a.roomTypePublicId, checkIn, checkOut, guests })
            return (
              <StaggerItem key={a.roomTypePublicId}>
                <motion.article className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }} whileTap={{ scale: 0.99 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <h2 style={{ font: "600 26px 'Cormorant Garamond', serif" }}>{a.roomTypeName}</h2>
                    <span className={`b ${a.availableRooms <= 2 ? 'warn' : 'ok'}`}>{a.availableRooms} {a.availableRooms === 1 ? 'disponible' : 'disponibles'}</span>
                  </div>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>Hasta {a.capacity} huéspedes</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div><span style={{ font: '600 20px Inter' }}>{formatMoney(a.pricePerNight)}</span><span className="muted" style={{ fontSize: 13 }}> / noche</span></div>
                    <div style={{ textAlign: 'right' }}><span className="hint" style={{ margin: 0 }}>Total estadía</span><br /><b>{formatMoney(a.totalAmount)}</b></div>
                  </div>
                  <div className="row" style={{ gap: 10 }}>
                    <Link to={`/cotizacion?${qs}`} className={buttonClass('secondary')} style={{ flex: 1 }}>Ver cotización</Link>
                    <Link to={`/checkout?${qs}`} className={buttonClass('bronze')} style={{ flex: 1 }}>Reservar</Link>
                  </div>
                </motion.article>
              </StaggerItem>
            )
          })}
        </StaggerList>
      )}
    </>
  )
}
