import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { buttonClass, DataTable, PageHeader, Select, StatusBadge, type Column } from '../../components'
import { operations } from '../../api'
import type { StaySummary, StayStatus } from '../../api/operations'
import { formatDateTime } from '../../lib/format'

export default function Estadias() {
  const [status, setStatus] = useState<StayStatus>('active')
  const q = useQuery({ queryKey: ['stays', status], queryFn: () => operations.listStays(status) })
  const cols: Column<StaySummary>[] = [
    { key: 'room', header: 'Habitación', render: (s) => <b>{s.roomNumber}</b> },
    { key: 'st', header: 'Estado', render: (s) => <StatusBadge kind="stay" status={s.status} /> },
    { key: 'in', header: 'Check-in', render: (s) => formatDateTime(s.checkedInAt) },
    { key: 'out', header: 'Check-out', render: (s) => formatDateTime(s.checkedOutAt) },
    { key: 'a', header: '', align: 'right', render: (s) => <Link className={buttonClass('secondary', true)} to={`/staff/estadias/${s.stayId}`}>Ver detalle</Link> },
  ]
  return (
    <>
      <PageHeader eyebrow="Recepción" title="Estadías y llaves" subtitle="Huéspedes alojados, llaves digitales y check-out." />
      <DataTable rows={q.data} columns={cols} rowKey={(s) => s.stayId} loading={q.isLoading} error={q.isError} onRetry={() => void q.refetch()}
        filters={<div style={{ width: 200 }}><Select label="Estado" value={status} onChange={(e) => setStatus(e.target.value as StayStatus)}><option value="active">Activas</option><option value="closed">Cerradas</option></Select></div>}
        emptyTitle={status === 'active' ? 'No hay estadías activas' : 'No hay estadías cerradas'} emptyHint="Las estadías se crean al hacer check-in." />
    </>
  )
}
