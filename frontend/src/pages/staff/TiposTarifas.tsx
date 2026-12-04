import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Button, CardsSkeleton, ConfirmDialog, DataTable, EmptyState, ErrorState, Input, PageHeader, Textarea, useToast, type Column } from '../../components'
import { rooms } from '../../api'
import type { Rate, RoomType } from '../../api/rooms'
import { errMessage } from '../../lib/forms'
import { formatDate, formatMoney, toISODate } from '../../lib/format'
import { Modal } from './ops/Modal'
import './ops/ops.css'

type Form = Record<string, string>
const fd = (e: FormEvent<HTMLFormElement>): Form => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Form }

export default function TiposTarifas() {
  const toast = useToast()
  const qc = useQueryClient()
  const [sel, setSel] = useState<string | null>(null)
  const [typeForm, setTypeForm] = useState<RoomType | 'new' | null>(null)
  const [delType, setDelType] = useState<RoomType | null>(null)
  const [rateForm, setRateForm] = useState(false)
  const [closing, setClosing] = useState<Rate | null>(null)
  const [delRate, setDelRate] = useState<Rate | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const types = useQuery({ queryKey: ['room-types'], queryFn: rooms.listRoomTypes })
  const cur = types.data?.find((t) => t.publicId === sel) ?? types.data?.[0]
  const rates = useQuery({ queryKey: ['rates', cur?.publicId], queryFn: () => rooms.listRates(cur!.publicId), enabled: !!cur })

  const done = (msg: string, keys: string[], close: () => void) => () => { toast.success(msg); keys.forEach((k) => void qc.invalidateQueries({ queryKey: [k] })); close() }
  const fail = (title: string) => (e: unknown) => { setErr(errMessage(e)); toast.error(title, errMessage(e)) }

  const saveType = useMutation({
    mutationFn: (f: Form) => { const b = { name: f.name!.trim(), capacity: Number(f.capacity), description: f.description?.trim() || undefined }; return typeForm === 'new' ? rooms.createRoomType(b) : rooms.updateRoomType((typeForm as RoomType).publicId, b) },
    onSuccess: done('Tipo guardado', ['room-types'], () => setTypeForm(null)), onError: fail('No se pudo guardar el tipo'),
  })
  const removeType = useMutation({
    mutationFn: () => rooms.deleteRoomType(delType!.publicId),
    onSuccess: done('Tipo eliminado', ['room-types'], () => { if (sel === delType?.publicId) setSel(null); setDelType(null) }),
    onError: (e) => { setDelType(null); toast.error('No se pudo eliminar el tipo', errMessage(e)) },
  })
  const saveRate = useMutation({
    mutationFn: (f: Form) => rooms.createRate(cur!.publicId, { price: Number(f.price), season: f.season?.trim() || undefined, validFrom: f.validFrom!, validTo: f.validTo || undefined }),
    onSuccess: done('Tarifa creada', ['rates', 'room-types'], () => setRateForm(false)), onError: fail('No se pudo crear la tarifa'),
  })
  const closeRate = useMutation({
    mutationFn: (f: Form) => rooms.closeRate(cur!.publicId, closing!.publicId, f.validTo!),
    onSuccess: done('Tarifa cerrada', ['rates', 'room-types'], () => setClosing(null)), onError: fail('No se pudo cerrar la tarifa'),
  })
  const removeRate = useMutation({
    mutationFn: () => rooms.deleteRate(cur!.publicId, delRate!.publicId),
    onSuccess: done('Tarifa eliminada', ['rates', 'room-types'], () => setDelRate(null)),
    onError: (e) => { setDelRate(null); toast.error('No se pudo eliminar la tarifa', errMessage(e)) },
  })

  const cols: Column<Rate>[] = [
    { key: 'p', header: 'Precio', render: (r) => <b>{formatMoney(r.price)}</b> },
    { key: 's', header: 'Temporada', render: (r) => r.season ?? '—' },
    { key: 'f', header: 'Desde', render: (r) => formatDate(r.validFrom) },
    { key: 't', header: 'Hasta', render: (r) => (r.validTo ? formatDate(r.validTo) : 'Vigente') },
    { key: 'a', header: '', align: 'right', render: (r) => (
      <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
        {!r.validTo && <Button small variant="secondary" onClick={() => { setErr(null); setClosing(r) }}>Cerrar</Button>}
        <Button small variant="ghost" onClick={() => setDelRate(r)}>Eliminar</Button>
      </span>) },
  ]

  return (
    <>
      <PageHeader eyebrow="Gerencia" title="Tipos y tarifas" subtitle="Define los tipos de habitación y su precio por noche." actions={<Button onClick={() => { setErr(null); setTypeForm('new') }}>Nuevo tipo</Button>} />
      {types.isLoading ? <CardsSkeleton count={4} h={140} /> : types.isError ? <ErrorState onRetry={() => void types.refetch()} />
        : !types.data?.length ? <EmptyState title="Aún no hay tipos de habitación" hint="Crea el primero para poder definir tarifas." />
        : (
          <div className="grid-auto" style={{ marginBottom: 32 }}>
            {types.data.map((t) => (
              <motion.div key={t.publicId} layout className="card pick" role="button" tabIndex={0} aria-pressed={cur?.publicId === t.publicId}
                onClick={() => setSel(t.publicId)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(t.publicId) } }} whileHover={{ y: -2 }}>
                <b style={{ font: '600 24px "Cormorant Garamond",serif' }}>{t.name}</b>
                <span className="muted" style={{ fontSize: 13 }}>Capacidad: {t.capacity} · {t.currentPrice != null ? `${formatMoney(t.currentPrice)} / noche` : 'Sin tarifa vigente'}</span>
                {t.description && <span className="hint" style={{ margin: 0 }}>{t.description}</span>}
                <span className="row" style={{ gap: 6 }} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <Button small variant="secondary" onClick={() => { setErr(null); setTypeForm(t) }}>Editar</Button>
                  <Button small variant="ghost" onClick={() => setDelType(t)}>Eliminar</Button>
                </span>
              </motion.div>
            ))}
          </div>
        )}

      {cur && (
        <DataTable title={`Tarifas · ${cur.name}`} rows={rates.data} columns={cols} rowKey={(r) => r.publicId} loading={rates.isLoading} error={rates.isError} onRetry={() => void rates.refetch()}
          filters={<Button onClick={() => { setErr(null); setRateForm(true) }}>Nueva tarifa</Button>} emptyTitle="Sin tarifas" emptyHint="Crea una tarifa para que este tipo pueda cotizarse." />
      )}

      <Modal open={!!typeForm} title={typeForm === 'new' ? 'Nuevo tipo' : 'Editar tipo'} onClose={() => setTypeForm(null)}>
        {typeForm && (
          <form className="col" onSubmit={(e) => saveType.mutate(fd(e))}>
            <Input name="name" label="Nombre" required maxLength={60} defaultValue={typeForm === 'new' ? '' : typeForm.name} />
            <Input name="capacity" label="Capacidad" type="number" min={1} required defaultValue={typeForm === 'new' ? '' : typeForm.capacity} />
            <Textarea name="description" label="Descripción" optional defaultValue={typeForm === 'new' ? '' : typeForm.description ?? ''} />
            {err && <div className="alert" role="alert">{err}</div>}
            <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={() => setTypeForm(null)}>Cancelar</Button><Button type="submit" loading={saveType.isPending}>Guardar</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={rateForm} title={`Nueva tarifa · ${cur?.name ?? ''}`} onClose={() => setRateForm(false)}>
        {rateForm && (
          <form className="col" onSubmit={(e) => saveRate.mutate(fd(e))}>
            <Input name="price" label="Precio por noche (S/)" type="number" min={0} step="0.01" required />
            <Input name="season" label="Temporada" optional maxLength={30} />
            <div className="grid-2"><Input name="validFrom" label="Vigente desde" type="date" required defaultValue={toISODate()} /><Input name="validTo" label="Hasta" optional type="date" /></div>
            {err && <div className="alert" role="alert">{err}</div>}
            <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={() => setRateForm(false)}>Cancelar</Button><Button type="submit" loading={saveRate.isPending}>Crear</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={!!closing} title="Cerrar tarifa" onClose={() => setClosing(null)}>
        {closing && (
          <form className="col" onSubmit={(e) => closeRate.mutate(fd(e))}>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>La tarifa de {formatMoney(closing.price)} dejará de aplicarse después de la fecha indicada.</p>
            <Input name="validTo" label="Vigente hasta" type="date" required min={closing.validFrom} defaultValue={toISODate()} />
            {err && <div className="alert" role="alert">{err}</div>}
            <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={() => setClosing(null)}>Volver</Button><Button type="submit" loading={closeRate.isPending}>Cerrar tarifa</Button></div>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!delType} danger title="¿Eliminar tipo?" message={`Se eliminará "${delType?.name}". No es posible si tiene habitaciones asociadas.`} confirmLabel="Eliminar" loading={removeType.isPending} onConfirm={() => removeType.mutate()} onClose={() => setDelType(null)} />
      <ConfirmDialog open={!!delRate} danger title="¿Eliminar tarifa?" message="Esta acción no se puede deshacer." confirmLabel="Eliminar" loading={removeRate.isPending} onConfirm={() => removeRate.mutate()} onClose={() => setDelRate(null)} />
    </>
  )
}
