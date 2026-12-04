import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { reservations } from '../../api'
import { ApiError } from '../../api/client'
import type { ReservationStatus, ReservationSummary } from '../../api/reservations'
import { useCan } from '../../auth/AuthProvider'
import { Button, buttonClass, DataTable, Input, PageHeader, Select, StatusBadge, statusInfo, useToast, type Column } from '../../components'
import { formatDate, formatMoney } from '../../lib/format'
import { errMessage } from '../../lib/forms'
import { UUID_RE, useDebounced } from './front/ui'

const STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'cancelled', 'completed']

export default function Reservas() {
  const can = useCan()
  const nav = useNavigate()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const g = (k: string) => sp.get(k) ?? ''
  const page = Number(g('page')) || 0
  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n }, { replace: true })

  const [code, setCode] = useState(g('code'))
  const dCode = useDebounced(code)
  useEffect(() => { if (dCode !== g('code')) set('code', dCode.trim()) }, [dCode]) // eslint-disable-line react-hooks/exhaustive-deps

  const [guestIn, setGuestIn] = useState(g('guest'))
  const guestOk = !guestIn || UUID_RE.test(guestIn)
  useEffect(() => { if (guestOk && guestIn !== g('guest')) set('guest', guestIn) }, [guestIn]) // eslint-disable-line react-hooks/exhaustive-deps

  const [quick, setQuick] = useState('')
  const [quickErr, setQuickErr] = useState<string>()
  const [looking, setLooking] = useState(false)
  const lookup = async (e: FormEvent) => {
    e.preventDefault()
    if (!quick.trim()) { setQuickErr('Ingresa un código.'); return }
    setLooking(true); setQuickErr(undefined)
    try { nav(`/staff/reservas/${(await reservations.getReservationByCode(quick.trim())).publicId}`) }
    catch (err) {
      if (err instanceof ApiError && err.status === 404) setQuickErr('No existe una reserva con ese código.')
      else toast.error('No se pudo buscar', errMessage(err))
    } finally { setLooking(false) }
  }

  const status = g('status') as ReservationStatus | ''
  const from = g('from'), to = g('to'), guest = g('guest')
  const list = useQuery({
    queryKey: ['reservations', { status, code: g('code'), from, to, guest, page }],
    queryFn: () => reservations.listReservations({ status: status || undefined, code: g('code') || undefined, checkInFrom: from || undefined, checkInTo: to || undefined, guestPublicId: guest || undefined, page, size: 10 }),
    placeholderData: (p) => p,
  })

  const cols: Column<ReservationSummary>[] = [
    { key: 'code', header: 'Código', mono: true, render: (r) => <Link to={`/staff/reservas/${r.publicId}`} style={{ fontWeight: 600 }}>{r.reservationCode}</Link> },
    { key: 'guest', header: 'Huésped', render: (r) => <Link to={`/staff/huespedes/${r.guestPublicId}`}>{r.guestName}</Link> },
    { key: 'type', header: 'Habitación', render: (r) => r.roomTypeName },
    { key: 'in', header: 'Check-in', render: (r) => formatDate(r.checkInDate) },
    { key: 'out', header: 'Check-out', render: (r) => formatDate(r.checkOutDate) },
    { key: 'status', header: 'Estado', render: (r) => <StatusBadge kind="reservation" status={r.status} /> },
    { key: 'total', header: 'Total', align: 'right', render: (r) => formatMoney(r.totalAmount) },
  ]
  const dirty = !!(status || g('code') || from || to || guest)

  return (
    <>
      <PageHeader eyebrow="Recepción" title="Reservas" subtitle="Filtra, consulta y gestiona las reservas del hotel."
        actions={can('reservations.create') && <Link className={buttonClass('primary')} to="/staff/reservas/nueva">Nueva reserva</Link>} />
      <form className="card" onSubmit={lookup} noValidate style={{ padding: 20, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 240px', maxWidth: 360 }}><Input label="Ir directo a una reserva" placeholder="Código de reserva" className="mono" value={quick} onChange={(e) => { setQuick(e.target.value); setQuickErr(undefined) }} error={quickErr} /></div>
        <Button type="submit" variant="secondary" loading={looking} style={{ marginTop: 25 }}>Abrir</Button>
      </form>
      <DataTable columns={cols} rows={list.data?.content} rowKey={(r) => r.publicId}
        loading={list.isLoading} error={list.isError} onRetry={() => list.refetch()}
        page={list.data} onPage={(n) => set('page', String(n))}
        emptyTitle={dirty ? 'Sin coincidencias' : 'Aún no hay reservas'} emptyHint={dirty ? 'Prueba quitando algún filtro.' : undefined}
        emptyAction={dirty ? <Button variant="secondary" onClick={() => { setCode(''); setGuestIn(''); setSp({}, { replace: true }) }}>Limpiar filtros</Button> : undefined}
        filters={<>
          <div style={{ width: 160 }}><Select label="Estado" value={status} onChange={(e) => set('status', e.target.value)}>
            <option value="">Todos</option>{STATUSES.map((s) => <option key={s} value={s}>{statusInfo('reservation', s).label}</option>)}
          </Select></div>
          <div style={{ width: 160 }}><Input label="Código" className="mono" value={code} onChange={(e) => setCode(e.target.value)} /></div>
          <div style={{ width: 160 }}><Input label="Check-in desde" type="date" value={from} max={to || undefined} onChange={(e) => set('from', e.target.value)} /></div>
          <div style={{ width: 160 }}><Input label="Check-in hasta" type="date" value={to} min={from || undefined} onChange={(e) => set('to', e.target.value)} /></div>
          <div style={{ width: 300 }}><Input label="Huésped (ID público)" className="mono" placeholder="UUID" value={guestIn} onChange={(e) => setGuestIn(e.target.value.trim())} error={guestOk ? undefined : 'UUID inválido.'} /></div>
        </>} />
    </>
  )
}
