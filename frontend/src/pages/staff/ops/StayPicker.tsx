import { useQuery } from '@tanstack/react-query'
import { Input, Select } from '../../../components'
import { operations } from '../../../api'
import { useCan } from '../../../auth/AuthProvider'
import { formatDate } from '../../../lib/format'

/** Select of stays (needs stays.* permission); falls back to a free stayId input otherwise. */
export function StayPicker({ label = 'Estadía', value, onChange, allLabel, required }: { label?: string; value: string; onChange: (v: string) => void; allLabel?: string; required?: boolean }) {
  const can = useCan()
  const allowed = can(['stays.checkin', 'stays.checkout'])
  const q = useQuery({ queryKey: ['stays', 'all'], queryFn: () => operations.listStays(), enabled: allowed })
  if (!allowed || q.isError) return <Input label={label} value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder="ID de estadía" required={required} />
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} required={required} disabled={q.isLoading}>
      <option value="">{allLabel ?? 'Selecciona una estadía'}</option>
      {q.data?.map((s) => <option key={s.stayId} value={s.stayId}>Hab. {s.roomNumber} · {formatDate(s.checkedInAt)} · {s.status === 'active' ? 'activa' : 'cerrada'}</option>)}
    </Select>
  )
}
