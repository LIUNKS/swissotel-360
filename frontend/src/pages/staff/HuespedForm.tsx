import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guests } from '../../api'
import type { DocumentTypeCode, Guest } from '../../api/guests'
import { ApiError } from '../../api/client'
import { useCan } from '../../auth/AuthProvider'
import { Button, buttonClass, DetailSkeleton, ErrorState, Input, PageHeader, Select, useToast } from '../../components'
import { formatDateTime } from '../../lib/format'
import { errMessage } from '../../lib/forms'
import { DOC_RULES, EMAIL_RE, UUID_RE } from './front/ui'

type Errs = Partial<Record<'documentNumber' | 'firstName' | 'lastName' | 'email' | 'phone' | 'countryOfOrigin', string>>

const Lock = () => <svg aria-label="Bloqueado" role="img" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: -2, marginLeft: 6 }}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>

export default function HuespedForm() {
  const { id } = useParams()
  return id ? <Ficha id={id} /> : <GuestForm />
}

function Ficha({ id }: { id: string }) {
  const g = useQuery({ queryKey: ['guest', id], queryFn: () => guests.getGuest(id) })
  if (g.isLoading) return <><PageHeader title="Huésped" /><DetailSkeleton /></>
  if (g.isError || !g.data) {
    const nf = g.error instanceof ApiError && g.error.status === 404
    return <><PageHeader title="Huésped" /><div className="card"><ErrorState title={nf ? 'Huésped no encontrado' : undefined} hint={nf ? 'Revisa el enlace o busca otra vez.' : undefined} onRetry={nf ? undefined : () => g.refetch()} /></div></>
  }
  return <GuestForm guest={g.data} />
}

function GuestForm({ guest }: { guest?: Guest }) {
  const can = useCan()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const canManage = can('guests.manage')
  const [docType, setDocType] = useState<DocumentTypeCode>(guest?.documentTypeCode ?? 'DNI')
  const [errs, setErrs] = useState<Errs>({})
  const [uid, setUid] = useState('')
  const [uidErr, setUidErr] = useState<string>()
  const docTypes = useQuery({ queryKey: ['document-types'], queryFn: guests.listDocumentTypes, staleTime: Infinity })

  const save = useMutation({
    mutationFn: (f: Record<string, string>) => {
      const opt = (k: string) => f[k]?.trim() || undefined
      const base = { firstName: f.firstName!.trim(), lastName: f.lastName!.trim(), email: opt('email'), phone: opt('phone'), countryOfOrigin: opt('countryOfOrigin') }
      return guest ? guests.updateGuest(guest.publicId, base) : guests.createGuest({ ...base, documentTypeCode: docType, documentNumber: f.documentNumber!.trim() })
    },
    onSuccess: (g) => {
      qc.invalidateQueries({ queryKey: ['guests'] }); qc.setQueryData(['guest', g.publicId], g)
      toast.success(guest ? 'Huésped actualizado' : 'Huésped registrado')
      if (!guest) nav(`/staff/huespedes/${g.publicId}`)
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 409) setErrs({ documentNumber: 'Ya existe un huésped con este documento.' })
      else toast.error('No se pudo guardar', errMessage(e))
    },
  })
  const link = useMutation({
    mutationFn: () => guests.linkGuestAccount(guest!.publicId, uid.trim()),
    onSuccess: (g) => { qc.setQueryData(['guest', g.publicId], g); toast.success('Cuenta vinculada'); setUid('') },
    onError: (e) => {
      if (e instanceof ApiError && (e.status === 409 || e.status === 404 || e.status === 422)) setUidErr(e.message)
      else toast.error('No se pudo vincular', errMessage(e))
    },
  })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const v = (k: string) => (f[k] ?? '').trim()
    const n: Errs = {}
    if (!guest) {
      const r = DOC_RULES[docType]!
      if (!v('documentNumber')) n.documentNumber = 'Ingresa el número de documento.'
      else if (!r.re.test(v('documentNumber'))) n.documentNumber = r.msg
    }
    if (!v('firstName')) n.firstName = 'Ingresa los nombres.'
    if (!v('lastName')) n.lastName = 'Ingresa los apellidos.'
    if (v('email') && !EMAIL_RE.test(v('email'))) n.email = 'Email inválido.'
    setErrs(n)
    if (Object.keys(n).length === 0) save.mutate(f)
  }

  const ro = !!guest && !canManage
  const doc = guest?.documentTypeCode ?? docType
  return (
    <>
      <PageHeader eyebrow="Huéspedes" title={guest ? `${guest.firstName} ${guest.lastName}` : 'Nuevo huésped'}
        subtitle={guest ? `Registrado ${formatDateTime(guest.registeredAt)}` : 'Registra los datos del huésped. El documento no podrá cambiarse después.'}
        actions={<>
          <Link className={buttonClass('secondary')} to="/staff/huespedes">Volver</Link>
          {guest && can('reservations.create') && <Link className={buttonClass('primary')} to={`/staff/reservas/nueva?guest=${guest.publicId}`}>Nueva reserva</Link>}
        </>} />
      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', alignItems: 'start' }}>
        <form className="card" noValidate onSubmit={submit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="sec" style={{ fontSize: 24 }}>Datos personales</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <Select label={<>Tipo de documento{guest && <Lock />}</>} value={doc} disabled={!!guest} onChange={(e) => { setDocType(e.target.value as DocumentTypeCode); setErrs((x) => ({ ...x, documentNumber: undefined })) }}>
              {(docTypes.data ?? [{ code: doc, name: doc }]).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
            </Select>
            <Input label={<>Número de documento{guest && <Lock />}</>} name="documentNumber" defaultValue={guest?.documentNumber} disabled={!!guest} maxLength={DOC_RULES[doc]!.max}
              inputMode={doc === 'DNI' ? 'numeric' : undefined} error={errs.documentNumber} hint={doc === 'DNI' ? '8 dígitos' : 'Letras y números, hasta 20'} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Nombres" name="firstName" defaultValue={guest?.firstName} maxLength={100} readOnly={ro} error={errs.firstName} autoComplete="off" />
            <Input label="Apellidos" name="lastName" defaultValue={guest?.lastName} maxLength={100} readOnly={ro} error={errs.lastName} autoComplete="off" />
          </div>
          <Input label="Email" name="email" type="email" optional defaultValue={guest?.email ?? ''} maxLength={150} readOnly={ro} error={errs.email} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Teléfono" name="phone" optional defaultValue={guest?.phone ?? ''} maxLength={30} readOnly={ro} error={errs.phone} />
            <Input label="País de origen" name="countryOfOrigin" optional defaultValue={guest?.countryOfOrigin ?? ''} maxLength={60} readOnly={ro} error={errs.countryOfOrigin} />
          </div>
          {canManage && (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button type="submit" loading={save.isPending}>{guest ? 'Guardar cambios' : 'Registrar huésped'}</Button>
            </div>
          )}
        </form>

        {guest && canManage && (
          <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="sec" style={{ fontSize: 24 }}>Vincular cuenta</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#4A463F' }}>Asocia este huésped a una cuenta de usuario existente para que vea sus reservas en el portal.</p>
            <Input label="ID público del usuario" value={uid} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" className="mono" error={uidErr}
              onChange={(e) => { setUid(e.target.value); setUidErr(undefined) }} />
            <div><Button variant="secondary" loading={link.isPending} onClick={() => { if (!UUID_RE.test(uid.trim())) setUidErr('Ingresa un UUID válido.'); else link.mutate() }}>Vincular cuenta</Button></div>
          </section>
        )}
      </div>
    </>
  )
}
