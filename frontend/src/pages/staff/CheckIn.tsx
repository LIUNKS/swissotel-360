import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Button, buttonClass, CodeCard, Input, PageHeader, Select, StatusBadge, useToast } from '../../components'
import { guests, operations, reservations, rooms, ApiError } from '../../api'
import { errMessage } from '../../lib/forms'
import { formatDate } from '../../lib/format'
import './ops/ops.css'

export default function CheckIn() {
  const [params] = useSearchParams()
  const toast = useToast()
  const qc = useQueryClient()
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase())
  const [lookup, setLookup] = useState(code)
  const [docType, setDocType] = useState('DNI')
  const [docNumber, setDocNumber] = useState('')
  const [roomId, setRoomId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const docTypes = useQuery({ queryKey: ['document-types'], queryFn: guests.listDocumentTypes, staleTime: 3600_000 })
  const resv = useQuery({ queryKey: ['reservation-code', lookup], queryFn: () => reservations.getReservationByCode(lookup), enabled: lookup.length >= 3, retry: false })
  const typeId = resv.data?.roomType.publicId
  const free = useQuery({ queryKey: ['rooms', 'free', typeId], queryFn: () => rooms.listAllRooms({ roomTypePublicId: typeId, status: 'available' }), enabled: !!typeId })

  const mut = useMutation({
    mutationFn: () => operations.checkIn({ reservationCode: code.trim(), documentType: docType, documentNumber: docNumber.trim(), roomId: roomId || undefined }),
    onSuccess: () => { toast.success('Check-in realizado'); void qc.invalidateQueries({ queryKey: ['stays'] }); void qc.invalidateQueries({ queryKey: ['rooms'] }) },
    onError: (e) => { const m = errMessage(e); setError(m); toast.error('No se pudo hacer el check-in', m) },
  })

  const submit = (e: FormEvent) => { e.preventDefault(); setError(null); mut.mutate() }
  const r = mut.data

  if (r) {
    return (
      <>
        <PageHeader eyebrow="Recepción" title="Check-in completado" />
        <motion.div className="card pad col" style={{ maxWidth: 560 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <p className="ey">Habitación asignada</p>
          <h2 className="sec" style={{ fontSize: 64 }}>{r.roomNumber}</h2>
          <CodeCard variant="dark" label="Llave digital" code={r.accessCode} hint="Se muestra una sola vez. Entrégala al huésped ahora." />
          <div className="row">
            <Link className={buttonClass('primary')} to={`/staff/estadias/${r.stayId}`}>Ver estadía</Link>
            <Link className={buttonClass('secondary')} to={`/staff/folio/${r.stayId}`}>Ver folio</Link>
            <Button variant="ghost" onClick={() => { mut.reset(); setCode(''); setLookup(''); setDocNumber(''); setRoomId('') }}>Nuevo check-in</Button>
          </div>
        </motion.div>
      </>
    )
  }

  const notFound = resv.error instanceof ApiError && resv.error.status === 404
  return (
    <>
      <PageHeader eyebrow="Recepción" title="Check-in" subtitle="Verifica la identidad del huésped contra la reserva y asigna habitación." />
      <form className="card pad col" style={{ maxWidth: 560 }} onSubmit={submit} noValidate={false}>
        <Input label="Código de reserva" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setRoomId('') }} onBlur={() => setLookup(code.trim())} required
          error={notFound ? 'No encontramos una reserva con ese código.' : null} />
        {resv.data && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="row" style={{ background: '#FAF8F4', borderRadius: 8, padding: 12, fontSize: 13 }}>
            <b>{resv.data.guest.fullName}</b><span>{resv.data.roomType.name}</span>
            <span>{formatDate(resv.data.checkInDate)} → {formatDate(resv.data.checkOutDate)}</span><StatusBadge kind="reservation" status={resv.data.status} />
          </motion.div>
        )}
        <div className="grid-2">
          <Select label="Tipo de documento" value={docType} onChange={(e) => setDocType(e.target.value)}>
            {(docTypes.data ?? [{ code: 'DNI', name: 'DNI' }, { code: 'PASSPORT', name: 'Pasaporte' }, { code: 'CE', name: 'Carné de extranjería' }]).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
          </Select>
          <Input label="Número de documento" value={docNumber} onChange={(e) => setDocNumber(e.target.value)} required maxLength={20} />
        </div>
        <Select label="Habitación" optional value={roomId} onChange={(e) => setRoomId(e.target.value)} disabled={!typeId || free.isLoading}
          hint={!typeId ? 'Ingresa un código válido para ver habitaciones disponibles.' : 'Si no eliges, el sistema asigna una automáticamente.'}>
          <option value="">Asignar automáticamente</option>
          {free.data?.content.map((x) => <option key={x.publicId} value={x.publicId}>{x.roomNumber} · Piso {x.floor}</option>)}
        </Select>
        {error && <div className="alert" role="alert">{error}</div>}
        <div className="row"><Button type="submit" loading={mut.isPending} disabled={!code.trim() || !docNumber.trim()}>Realizar check-in</Button></div>
      </form>
    </>
  )
}
