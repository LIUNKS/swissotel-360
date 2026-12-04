import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { guests, reservations, rooms } from '../../api'
import type { Guest } from '../../api/guests'
import type { PaymentType } from '../../api/reservations'
import { useCan } from '../../auth/AuthProvider'
import { Button, buttonClass, EmptyState, ErrorState, Input, PageHeader, Skeleton, useToast } from '../../components'
import { addDays, formatDate, formatMoney, toISODate } from '../../lib/format'
import { errMessage } from '../../lib/forms'
import { useDebounced } from './front/ui'

export default function ReservaNueva() {
  const can = useCan()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const [sp] = useSearchParams()
  const today = toISODate()
  const canCreate = can('reservations.create')
  const canGuests = can('guests.view')

  const [guestId, setGuestId] = useState(sp.get('guest') ?? '')
  const [search, setSearch] = useState('')
  const dSearch = useDebounced(search)
  const [checkIn, setCheckIn] = useState(sp.get('checkIn') ?? today)
  const [checkOut, setCheckOut] = useState(sp.get('checkOut') ?? addDays(today, 1))
  const [typeId, setTypeId] = useState('')
  const [payment, setPayment] = useState<PaymentType>('immediate')
  const [dateErr, setDateErr] = useState<string>()

  const datesOk = checkIn >= today && checkOut > checkIn
  const guestQ = useQuery({ queryKey: ['guest', guestId], enabled: !!guestId && canGuests, queryFn: () => guests.getGuest(guestId), retry: false })
  const results = useQuery({
    queryKey: ['guests', 'pick', dSearch], enabled: canCreate && canGuests && dSearch.trim().length >= 2 && !guestId,
    queryFn: () => guests.listGuests({ q: dSearch.trim(), size: 6 }),
  })
  const avail = useQuery({ queryKey: ['availability', checkIn, checkOut], enabled: datesOk, queryFn: () => rooms.getAvailability({ checkIn, checkOut }) })
  const quote = useQuery({ queryKey: ['quote', typeId, checkIn, checkOut], enabled: !!typeId && datesOk, queryFn: () => rooms.getQuote(typeId, { checkIn, checkOut }) })

  const create = useMutation({
    mutationFn: () => reservations.createReservation({ guestPublicId: guestId, roomTypePublicId: typeId, checkInDate: checkIn, checkOutDate: checkOut, paymentType: payment }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['reservations'] }); toast.success('Reserva creada', r.reservationCode); nav(`/staff/reservas/${r.publicId}`) },
    onError: (e) => toast.error('No se pudo crear la reserva', errMessage(e)),
  })

  const onDates = (inn: string, out: string) => {
    setCheckIn(inn); setCheckOut(out); setTypeId('')
    setDateErr(inn < today ? 'El check-in no puede ser anterior a hoy.' : out <= inn ? 'El check-out debe ser posterior al check-in.' : undefined)
  }
  const chosen = avail.data?.find((a) => a.roomTypePublicId === typeId)
  const pickedGuest: Guest | undefined = guestQ.data

  return (
    <>
      <PageHeader eyebrow="Reservas" title={canCreate ? 'Nueva reserva' : 'Disponibilidad'} subtitle="Consulta disponibilidad por fechas y crea la reserva del huésped."
        actions={<Link className={buttonClass('secondary')} to="/staff/reservas">Ver reservas</Link>} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 16, alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          {canCreate && (
            <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 className="sec" style={{ fontSize: 24 }}>1. Huésped</h2>
              {guestId ? (
                <motion.div layout className="row" style={{ justifyContent: 'space-between', background: '#FBF8F2', border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
                  <span>{guestQ.isLoading ? <Skeleton h={16} w={160} /> : pickedGuest ? <><b>{pickedGuest.firstName} {pickedGuest.lastName}</b><br /><span className="mono hint">{pickedGuest.documentTypeCode} {pickedGuest.documentNumber}</span></> : <span className="mono">{guestId}</span>}</span>
                  <Button variant="secondary" small onClick={() => { setGuestId(''); setSearch('') }}>Cambiar</Button>
                </motion.div>
              ) : canGuests ? (
                <>
                  <Input label="Buscar huésped" type="search" placeholder="Nombre, email o documento" value={search} onChange={(e) => setSearch(e.target.value)} />
                  {results.isLoading && <Skeleton h={40} />}
                  {results.isError && <ErrorState onRetry={() => results.refetch()} />}
                  {results.data && (results.data.content.length === 0
                    ? <EmptyState title="Sin resultados" hint="Registra al huésped primero." action={can('guests.manage') ? <Link className={buttonClass('secondary')} to="/staff/huespedes/nuevo">Nuevo huésped</Link> : undefined} />
                    : <ul className="col" style={{ margin: 0, padding: 0, listStyle: 'none', gap: 6 }}>
                      {results.data.content.map((g, i) => (
                        <motion.li key={g.publicId} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                          <Button variant="secondary" style={{ width: '100%', justifyContent: 'space-between' }} onClick={() => setGuestId(g.publicId)}>
                            <span>{g.firstName} {g.lastName}</span><span className="mono hint" style={{ margin: 0 }}>{g.documentTypeCode} {g.documentNumber}</span>
                          </Button>
                        </motion.li>
                      ))}
                    </ul>)}
                </>
              ) : <p className="hint">No tienes permiso para buscar huéspedes.</p>}
            </section>
          )}

          <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="sec" style={{ fontSize: 24 }}>{canCreate ? '2. Fechas' : 'Fechas'}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Check-in" type="date" min={today} value={checkIn} onChange={(e) => onDates(e.target.value, checkOut)} />
              <Input label="Check-out" type="date" min={addDays(checkIn || today, 1)} value={checkOut} onChange={(e) => onDates(checkIn, e.target.value)} />
            </div>
            {dateErr && <p className="errt" role="alert" style={{ margin: 0 }}>{dateErr}</p>}
          </section>
        </div>

        <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="sec" style={{ fontSize: 24 }}>{canCreate ? '3. Habitación' : 'Habitaciones disponibles'}</h2>
          {!datesOk ? <p className="hint">Elige fechas válidas para ver disponibilidad.</p>
            : avail.isLoading ? <><Skeleton h={64} /><Skeleton h={64} /></>
            : avail.isError ? <ErrorState onRetry={() => avail.refetch()} />
            : !avail.data?.length ? <EmptyState title="Sin disponibilidad" hint="Prueba con otras fechas." />
            : (
              <div className="col" role="radiogroup" aria-label="Tipo de habitación">
                {avail.data.map((a, i) => {
                  const sel = a.roomTypePublicId === typeId
                  return (
                    <motion.button key={a.roomTypePublicId} type="button" role="radio" aria-checked={sel} disabled={a.availableRooms === 0 || !canCreate}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={canCreate ? { y: -1 } : undefined} whileTap={canCreate ? { scale: 0.99 } : undefined}
                      onClick={() => setTypeId(a.roomTypePublicId)}
                      style={{ textAlign: 'left', cursor: canCreate && a.availableRooms ? 'pointer' : 'default', font: 'inherit', background: sel ? '#FBF8F2' : '#fff', border: `${sel ? 2 : 1}px solid ${sel ? 'var(--bronze)' : 'var(--line-2)'}`, borderRadius: 12, padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12, color: 'inherit', opacity: a.availableRooms === 0 ? 0.55 : 1 }}>
                      <span><b>{a.roomTypeName}</b><br /><span className="hint">Hasta {a.capacity} huéspedes · {a.availableRooms} disponibles</span></span>
                      <span style={{ textAlign: 'right' }}><b>{formatMoney(a.pricePerNight)}</b><span className="hint" style={{ display: 'block' }}>por noche · {formatMoney(a.totalAmount)} total</span></span>
                    </motion.button>
                  )
                })}
              </div>
            )}

          <AnimatePresence>
            {canCreate && typeId && (
              <motion.div key="q" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
                <div className="col" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
                  <h3 style={{ font: "600 20px 'Cormorant Garamond', serif" }}>Cotización · {chosen?.roomTypeName}</h3>
                  {quote.isLoading ? <Skeleton h={80} /> : quote.isError ? <ErrorState onRetry={() => quote.refetch()} /> : quote.data && (
                    <>
                      <table className="t" aria-label="Desglose por noche"><tbody>
                        {quote.data.breakdown.map((b) => <tr key={b.date}><td>{formatDate(b.date)}</td><td style={{ textAlign: 'right' }}>{formatMoney(b.price)}</td></tr>)}
                        <tr><td><b>{quote.data.nights} {quote.data.nights === 1 ? 'noche' : 'noches'}</b></td><td style={{ textAlign: 'right' }}><b>{formatMoney(quote.data.totalAmount)}</b></td></tr>
                      </tbody></table>
                      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <legend className="lbl" style={{ fontWeight: 500 }}>Tipo de pago</legend>
                        {([['immediate', 'Pago inmediato', 'Queda pendiente 15 min hasta confirmar el pago.'], ['deferred', 'Pago diferido', 'Se confirma de inmediato; se paga en el hotel.']] as const).map(([v, t, d]) => (
                          <label key={v} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
                            <input type="radio" name="payment" checked={payment === v} onChange={() => setPayment(v)} style={{ marginTop: 3 }} />
                            <span><b style={{ fontSize: 14 }}>{t}</b><span className="hint" style={{ display: 'block', margin: 0 }}>{d}</span></span>
                          </label>
                        ))}
                      </fieldset>
                      <Button loading={create.isPending} disabled={!guestId} onClick={() => create.mutate()}>Crear reserva</Button>
                      {!guestId && <p className="hint" style={{ margin: 0 }}>Selecciona un huésped para continuar.</p>}
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </>
  )
}
