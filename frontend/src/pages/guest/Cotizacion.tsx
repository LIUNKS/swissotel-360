import { Link, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { rooms } from '../../api'
import { buttonClass, ErrorState } from '../../components'
import { formatDate } from '../../lib/format'
import { Back, Breakdown, MissingParams, rangeError, roomQS, Row, SummaryCardSkeleton, Title, useRoomParams } from './parts/common'

export default function Cotizacion() {
  const p = useRoomParams(useSearchParams()[0])
  const ok = !!p.roomType && !rangeError(p.checkIn, p.checkOut)
  const quote = useQuery({ queryKey: ['quote', p.roomType, p.checkIn, p.checkOut], enabled: ok, queryFn: () => rooms.getQuote(p.roomType, { checkIn: p.checkIn, checkOut: p.checkOut }) })
  const rt = useQuery({ queryKey: ['room-type', p.roomType], enabled: ok, queryFn: () => rooms.getRoomType(p.roomType) })
  const back = `/resultados?${new URLSearchParams({ checkIn: p.checkIn, checkOut: p.checkOut, ...(p.guests ? { guests: p.guests } : {}) })}`

  if (!ok) return <><Back to="/" /><MissingParams /></>
  return (
    <>
      <Back to={back} label="Resultados" />
      <Title ey="Cotización" title={rt.data?.name ?? 'Tu cotización'} sub={rt.data?.description ?? undefined} />
      {quote.isLoading ? <SummaryCardSkeleton /> : quote.isError || !quote.data ? (
        <ErrorState title="No pudimos cotizar" hint="Puede que no haya tarifa para alguna de las fechas." onRetry={() => quote.refetch()} />
      ) : (
        <div className="col" style={{ gap: 16 }}>
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Row k="Llegada" v={formatDate(quote.data.checkIn)} />
            <Row k="Salida" v={formatDate(quote.data.checkOut)} />
            <Row k="Noches" v={quote.data.nights} />
          </div>
          <Breakdown items={quote.data.breakdown} total={quote.data.totalAmount} />
          <Link to={`/checkout?${roomQS(p)}`} className={`${buttonClass('bronze')} g-btn`}>Reservar</Link>
        </div>
      )}
    </>
  )
}
