import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LayoutGroup, motion } from 'motion/react'
import { Button, CardsSkeleton, DataTable, EmptyState, ErrorState, Input, PageHeader, RoomCard, Select, StatusBadge, useToast, type Column } from '../../components'
import { rooms } from '../../api'
import type { Page } from '../../api'
import type { Room, RoomStatus } from '../../api/rooms'
import { useAuth } from '../../auth/AuthProvider'
import { errMessage } from '../../lib/forms'
import { Modal } from './ops/Modal'
import './ops/ops.css'

const NOTE: Partial<Record<RoomStatus, string>> = { available: 'Lista para huéspedes', out_of_service: 'Mantenimiento' }
type Snap = [readonly unknown[], Page<Room> | undefined][]

export default function Habitaciones() {
  const { can, user } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [view, setView] = useState<'board' | 'table'>('board')
  const [fType, setFType] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [edit, setEdit] = useState<Room | 'new' | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const types = useQuery({ queryKey: ['room-types'], queryFn: rooms.listRoomTypes })
  const list = useQuery({ queryKey: ['rooms', 'all'], queryFn: () => rooms.listAllRooms(), refetchInterval: 30_000 })
  const manage = can('rooms.manage')
  const hk = user?.role === 'ROLE_HOUSEKEEPING'
  const canStatus = can(['rooms.update_status', 'rooms.manage'])
  const transitions = (r: Room) => (canStatus ? rooms.nextRoomStatuses(r.status, manage, hk) : []).map((status) => ({ status, note: NOTE[status] }))

  const shown = useMemo(() => (list.data?.content ?? []).filter((r) => (!fType || r.roomTypePublicId === fType) && (!fStatus || r.status === fStatus))
    .sort((a, b) => a.floor - b.floor || a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })), [list.data, fType, fStatus])
  const floors = useMemo(() => { const m = new Map<number, Room[]>(); shown.forEach((r) => m.set(r.floor, [...(m.get(r.floor) ?? []), r])); return [...m] }, [shown])

  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: RoomStatus }) => rooms.updateRoomStatus(v.id, v.status),
    onMutate: async (v) => {
      setBusyId(v.id)
      await qc.cancelQueries({ queryKey: ['rooms'] })
      const prev = qc.getQueriesData<Page<Room>>({ queryKey: ['rooms'] }) as Snap
      qc.setQueriesData<Page<Room>>({ queryKey: ['rooms'] }, (p) => p && { ...p, content: p.content.map((r) => (r.publicId === v.id ? { ...r, status: v.status } : r)) })
      return { prev }
    },
    onError: (e, _v, ctx) => { ctx?.prev.forEach(([k, d]) => qc.setQueryData(k, d)); toast.error('No se pudo cambiar el estado', errMessage(e)) },
    onSuccess: () => toast.success('Estado actualizado'),
    onSettled: () => { setBusyId(null); void qc.invalidateQueries({ queryKey: ['rooms'] }) },
  })

  const cols: Column<Room>[] = [
    { key: 'n', header: 'Habitación', render: (r) => <b>{r.roomNumber}</b> },
    { key: 'f', header: 'Piso', render: (r) => r.floor },
    { key: 't', header: 'Tipo', render: (r) => r.roomTypeName },
    { key: 's', header: 'Estado', render: (r) => <StatusBadge kind="room" status={r.status} /> },
    { key: 'a', header: '', align: 'right', render: (r) => (
      <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
        {transitions(r).map((t) => <Button key={t.status} small variant="secondary" loading={busyId === r.publicId} onClick={() => setStatus.mutate({ id: r.publicId, status: t.status })}>→ {t.status === 'available' ? 'Disponible' : 'Fuera de servicio'}</Button>)}
        {manage && <Button small variant="ghost" onClick={() => setEdit(r)}>Editar</Button>}
      </span>) },
  ]

  return (
    <>
      <PageHeader eyebrow="Operación" title="Habitaciones" subtitle="Estado en tiempo real de cada habitación."
        actions={<>
          <div className="seg" role="group" aria-label="Vista">
            <button aria-pressed={view === 'board'} onClick={() => setView('board')}>Tablero</button>
            <button aria-pressed={view === 'table'} onClick={() => setView('table')}>Tabla</button>
          </div>
          {manage && <Button onClick={() => setEdit('new')}>Nueva habitación</Button>}
        </>} />
      <div className="row card" style={{ padding: 16, marginBottom: 16, alignItems: 'flex-end' }}>
        <div style={{ width: 220 }}><Select label="Tipo" value={fType} onChange={(e) => setFType(e.target.value)}><option value="">Todos</option>{types.data?.map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>)}</Select></div>
        <div style={{ width: 220 }}><Select label="Estado" value={fStatus} onChange={(e) => setFStatus(e.target.value)}><option value="">Todos</option>
          {(['available', 'occupied', 'cleaning', 'out_of_service'] as const).map((s) => <option key={s} value={s}>{({ available: 'Disponible', occupied: 'Ocupada', cleaning: 'En limpieza', out_of_service: 'Fuera de servicio' })[s]}</option>)}</Select></div>
      </div>

      {view === 'table' ? (
        <DataTable rows={shown} columns={cols} rowKey={(r) => r.publicId} loading={list.isLoading} error={list.isError} onRetry={() => void list.refetch()} emptyTitle="Sin habitaciones" emptyHint="Ajusta los filtros." />
      ) : list.isLoading ? <CardsSkeleton count={8} h={150} />
        : list.isError ? <ErrorState onRetry={() => void list.refetch()} />
        : floors.length === 0 ? <EmptyState title="Sin habitaciones" hint="Ajusta los filtros o crea una habitación." />
        : (
          <LayoutGroup>
            {floors.map(([floor, rs]) => (
              <motion.section key={floor} layout>
                <h2 className="floor-t">Piso {floor}</h2>
                <div className="grid-auto">
                  {rs.map((r) => <RoomCard key={r.publicId} room={r} transitions={transitions(r)} busy={busyId === r.publicId} onChangeStatus={(status) => setStatus.mutate({ id: r.publicId, status })} />)}
                </div>
              </motion.section>
            ))}
          </LayoutGroup>
        )}

      <RoomForm room={edit} types={types.data ?? []} onClose={() => setEdit(null)} />
    </>
  )
}

function RoomForm({ room, types, onClose }: { room: Room | 'new' | null; types: { publicId: string; name: string }[]; onClose: () => void }) {
  const toast = useToast()
  const qc = useQueryClient()
  const isNew = room === 'new'
  const r = room && room !== 'new' ? room : null
  const [err, setErr] = useState<string | null>(null)
  const mut = useMutation({
    mutationFn: (f: Record<string, string>) => isNew
      ? rooms.createRoom({ roomTypePublicId: f.type!, roomNumber: f.number!.trim(), floor: Number(f.floor) })
      : rooms.updateRoom(r!.publicId, { roomTypePublicId: f.type!, floor: Number(f.floor) }),
    onSuccess: () => { toast.success(isNew ? 'Habitación creada' : 'Habitación actualizada'); void qc.invalidateQueries({ queryKey: ['rooms'] }); onClose() },
    onError: (e) => setErr(errMessage(e)),
  })
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setErr(null); mut.mutate(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>) }
  return (
    <Modal open={!!room} title={isNew ? 'Nueva habitación' : `Editar habitación ${r?.roomNumber ?? ''}`} onClose={onClose}>
      {room && (
        <form className="col" onSubmit={submit}>
          {isNew && <Input name="number" label="Número" required maxLength={10} />}
          <Select name="type" label="Tipo de habitación" required defaultValue={r?.roomTypePublicId ?? ''}><option value="" disabled>Selecciona</option>{types.map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>)}</Select>
          <Input name="floor" label="Piso" type="number" required min={0} defaultValue={r?.floor ?? ''} />
          {err && <div className="alert" role="alert">{err}</div>}
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mut.isPending}>Guardar</Button></div>
        </form>
      )}
    </Modal>
  )
}
