import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { useAuth } from '../../auth/AuthProvider'
import { Button, Input } from '../../components'
import { addDays, rangeError, today, Title } from './parts/common'

export default function Inicio() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [checkIn, setCheckIn] = useState(today())
  const [checkOut, setCheckOut] = useState(addDays(today(), 1))
  const [guests, setGuests] = useState(2)
  const [err, setErr] = useState<string | null>(null)

  const onIn = (v: string) => { setCheckIn(v); if (v && checkOut <= v) setCheckOut(addDays(v, 1)) }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const m = rangeError(checkIn, checkOut)
    setErr(m)
    if (!m) nav(`/resultados?${new URLSearchParams({ checkIn, checkOut, guests: String(guests) })}`)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Title ey="Reserva tu estadía" title={`Hola${user ? `, ${user.fullName.split(' ')[0]}` : ''}`} sub="Elige tus fechas y te mostramos las habitaciones disponibles." />
      <form noValidate onSubmit={submit} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Input large type="date" label="Llegada" name="checkIn" value={checkIn} min={today()} onChange={(e) => onIn(e.target.value)} />
        <Input large type="date" label="Salida" name="checkOut" value={checkOut} min={checkIn ? addDays(checkIn, 1) : today()} onChange={(e) => setCheckOut(e.target.value)} error={err} />
        <div>
          <span className="lbl"><span style={{ color: 'inherit', fontWeight: 500 }}>Huéspedes</span></span>
          <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
            <Button variant="secondary" aria-label="Menos huéspedes" disabled={guests <= 1} onClick={() => setGuests((g) => g - 1)} style={{ width: 48, height: 48, borderRadius: 12 }}>−</Button>
            <output aria-live="polite" style={{ font: "600 26px 'Cormorant Garamond', serif" }}>{guests} {guests === 1 ? 'huésped' : 'huéspedes'}</output>
            <Button variant="secondary" aria-label="Más huéspedes" disabled={guests >= 10} onClick={() => setGuests((g) => g + 1)} style={{ width: 48, height: 48, borderRadius: 12 }}>+</Button>
          </div>
        </div>
        <Button type="submit" className="g-btn">Buscar disponibilidad</Button>
      </form>
    </motion.div>
  )
}
