import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { operations } from '../../api'
import type { ServiceType } from '../../api/operations'
import { Button, buttonClass, EmptyState, ErrorState, Select, Skeleton, Textarea, useToast } from '../../components'
import { ApiError } from '../../api/client'
import { errMessage } from '../../lib/forms'
import { Title } from './parts/common'

const AREA: Record<string, string> = { FOOD_BEVERAGE: 'Alimentos y Bebidas', HOUSEKEEPING: 'Limpieza', MAINTENANCE: 'Mantenimiento', CONCIERGE: 'Conserjería', RECEPTION: 'Recepción' }
const areaLabel = (a: string) => AREA[a] ?? a.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

export default function PedirServicio() {
  const toast = useToast(), qc = useQueryClient()
  const [code, setCode] = useState('')
  const [desc, setDesc] = useState('')
  const stays = useQuery({ queryKey: ['stays', 'mine'], queryFn: operations.listMyStays })
  const types = useQuery({ queryKey: ['service-types'], queryFn: operations.listServiceTypes, staleTime: 5 * 60_000 })
  const [picked, setPicked] = useState('')
  const active = [...(stays.data ?? [])].sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
  const stayId = active.find((s) => s.stayId === picked)?.stayId ?? active[0]?.stayId
  const send = useMutation({
    mutationFn: () => operations.createServiceRequest({ stayId: stayId!, serviceTypeCode: code, description: desc.trim() || undefined }),
    onSuccess: () => { toast.success('Solicitud enviada', 'Nuestro equipo ya la recibió.'); setCode(''); setDesc(''); qc.invalidateQueries({ queryKey: ['service-requests'] }) },
    onError: (e) => { if (e instanceof ApiError && e.code === 'STAY_NOT_ACTIVE') { stays.refetch(); return } toast.error('No pudimos enviar tu solicitud', errMessage(e)) },
  })

  const loading = stays.isLoading || types.isLoading
  if (loading) return <><Title title="Pedir servicio" /><div className="col" aria-busy="true" aria-label="Cargando"><Skeleton h={60} /><Skeleton h={60} /><Skeleton h={60} /></div></>
  if (stays.isError || types.isError) return <ErrorState onRetry={() => { stays.refetch(); types.refetch() }} />
  if (!stayId) return (
    <>
      <Title title="Pedir servicio" />
      <EmptyState title="Sin estadía activa" hint="Los servicios a la habitación están disponibles durante tu estadía. Si ya hiciste check-in y no ves tu estadía, consulta en recepción." action={<Link to="/mis-reservas" className={buttonClass('secondary')}>Ver mis reservas</Link>} />
    </>
  )

  const groups = Object.entries((types.data ?? []).reduce<Record<string, ServiceType[]>>((m, t) => { (m[t.operationalArea] ??= []).push(t); return m }, {}))
  return (
    <form className="col" style={{ gap: 18 }} onSubmit={(e) => { e.preventDefault(); if (code) send.mutate() }}>
      <Title ey="Estadía activa" title="¿En qué te ayudamos?" />
      {active.length > 1 && (
        <Select label="Habitación" value={stayId} onChange={(e) => setPicked(e.target.value)}>
          {active.map((s) => <option key={s.stayId} value={s.stayId}>Habitación {s.roomNumber}</option>)}
        </Select>
      )}
      <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <legend className="sr-only">Tipo de servicio</legend>
        {groups.map(([area, items]) => (
          <div key={area} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p className="ey" style={{ marginTop: 6, fontSize: 11 }}>{areaLabel(area)}</p>
            {items.map((t) => (
              <motion.label key={t.code} whileTap={{ scale: 0.98 }} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, minHeight: 52, cursor: 'pointer', borderColor: code === t.code ? 'var(--bronze)' : undefined, background: code === t.code ? '#FBF8F2' : undefined }}>
                <input type="radio" name="svc" checked={code === t.code} onChange={() => setCode(t.code)} style={{ width: 20, height: 20, accentColor: '#8C6A36', margin: 0 }} />
                <span style={{ fontWeight: 500 }}>{t.name}</span>
              </motion.label>
            ))}
          </div>
        ))}
      </fieldset>
      <Textarea label="Descripción" optional maxLength={1000} value={desc} onChange={(e) => setDesc(e.target.value)} />
      <Button type="submit" className="g-btn" loading={send.isPending} disabled={!code}>Enviar solicitud</Button>
      <Link to="/mis-solicitudes" className={buttonClass('ghost')}>Ver mis solicitudes</Link>
    </form>
  )
}
