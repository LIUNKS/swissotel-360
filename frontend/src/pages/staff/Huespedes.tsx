import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { guests } from '../../api'
import type { DocumentTypeCode, Guest } from '../../api/guests'
import { ApiError } from '../../api/client'
import { useCan } from '../../auth/AuthProvider'
import { Button, buttonClass, DataTable, Input, PageHeader, Select, useToast, type Column } from '../../components'
import { formatDate } from '../../lib/format'
import { errMessage } from '../../lib/forms'
import { DOC_RULES, useDebounced } from './front/ui'

export default function Huespedes() {
  const can = useCan()
  const nav = useNavigate()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const page = Number(sp.get('page') ?? 0) || 0
  const [text, setText] = useState(q)
  const debounced = useDebounced(text)
  const [docType, setDocType] = useState<DocumentTypeCode>('DNI')
  const [docNum, setDocNum] = useState('')
  const [docErr, setDocErr] = useState<string>()
  const [looking, setLooking] = useState(false)

  useEffect(() => {
    if (debounced === q) return
    setSp((p) => { const n = new URLSearchParams(p); if (debounced) n.set('q', debounced); else n.delete('q'); n.delete('page'); return n }, { replace: true })
  }, [debounced]) // eslint-disable-line react-hooks/exhaustive-deps

  const docTypes = useQuery({ queryKey: ['document-types'], queryFn: guests.listDocumentTypes, staleTime: Infinity })
  const list = useQuery({ queryKey: ['guests', q, page], queryFn: () => guests.listGuests({ q: q || undefined, page, size: 10 }), placeholderData: (p) => p })

  const lookup = async (e: FormEvent) => {
    e.preventDefault()
    const rule = DOC_RULES[docType]!
    if (!rule.re.test(docNum)) { setDocErr(rule.msg); return }
    setDocErr(undefined); setLooking(true)
    try { nav(`/staff/huespedes/${(await guests.lookupGuest(docType, docNum)).publicId}`) }
    catch (err) {
      if (err instanceof ApiError && err.status === 404) setDocErr('No hay un huésped con ese documento.')
      else toast.error('No se pudo buscar', errMessage(err))
    } finally { setLooking(false) }
  }

  const cols: Column<Guest>[] = [
    { key: 'name', header: 'Huésped', render: (g) => <Link to={`/staff/huespedes/${g.publicId}`} style={{ fontWeight: 600 }}>{g.firstName} {g.lastName}</Link> },
    { key: 'doc', header: 'Documento', mono: true, render: (g) => `${g.documentTypeCode} ${g.documentNumber}` },
    { key: 'email', header: 'Email', render: (g) => g.email ?? '—' },
    { key: 'phone', header: 'Teléfono', render: (g) => g.phone ?? '—' },
    { key: 'country', header: 'País', render: (g) => g.countryOfOrigin ?? '—' },
    { key: 'reg', header: 'Registro', render: (g) => formatDate(g.registeredAt) },
  ]

  return (
    <>
      <PageHeader eyebrow="Recepción" title="Huéspedes" subtitle="Busca por nombre, email o documento."
        actions={can('guests.manage') && <Link className={buttonClass('primary')} to="/staff/huespedes/nuevo">Nuevo huésped</Link>} />
      <form className="card" onSubmit={lookup} noValidate style={{ padding: 20, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ width: 160 }}>
          <Select label="Búsqueda por documento" value={docType} onChange={(e) => { setDocType(e.target.value as DocumentTypeCode); setDocErr(undefined) }}>
            {(docTypes.data ?? [{ code: 'DNI', name: 'DNI' }, { code: 'PASSPORT', name: 'Pasaporte' }, { code: 'CE', name: 'Carné de extranjería' }]).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
          </Select>
        </div>
        <div style={{ flex: '1 1 200px' }}>
          <Input label="Número" value={docNum} maxLength={DOC_RULES[docType]!.max} onChange={(e) => setDocNum(e.target.value.trim())} error={docErr} inputMode={docType === 'DNI' ? 'numeric' : undefined} />
        </div>
        <Button type="submit" variant="secondary" loading={looking} style={{ marginTop: 25 }}>Ir a la ficha</Button>
      </form>
      <DataTable title="Todos los huéspedes" columns={cols} rows={list.data?.content} rowKey={(g) => g.publicId}
        loading={list.isLoading} error={list.isError} onRetry={() => list.refetch()}
        filters={<div style={{ width: 280 }}><Input label="Buscar" type="search" placeholder="Nombre, email, documento…" value={text} onChange={(e) => setText(e.target.value)} /></div>}
        page={list.data} onPage={(n) => setSp((p) => { const x = new URLSearchParams(p); x.set('page', String(n)); return x })}
        emptyTitle={q ? 'Sin coincidencias' : 'Aún no hay huéspedes'} emptyHint={q ? `No encontramos resultados para "${q}".` : undefined} />
    </>
  )
}
