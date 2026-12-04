import { useEffect, useRef, useState } from 'react'

interface Props {
  /** Absolute expiry (e.g. reservation.holdExpiresAt). */
  expiresAt: string | number | Date
  /** Hold length used to draw the ring. Default 15 min. */
  totalSeconds?: number
  label?: string
  onExpire?: () => void
}

const C = 150.8
const left = (t: number) => Math.max(0, Math.round((t - Date.now()) / 1000))

export function CountdownTimer({ expiresAt, totalSeconds = 900, label = 'para completar el pago', onExpire }: Props) {
  const end = new Date(expiresAt).getTime()
  const [s, setS] = useState(() => left(end))
  const fired = useRef(false)
  const cb = useRef(onExpire)
  cb.current = onExpire

  useEffect(() => {
    fired.current = false
    const tick = () => {
      const v = left(end)
      setS(v)
      if (v === 0 && !fired.current) { fired.current = true; cb.current?.() }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [end])

  const low = s < 60
  const mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0')
  const color = low ? '#8A2C22' : '#74490C'
  return (
    <div className="timer" style={low ? { background: '#F3E1DE', color } : undefined} role="timer" aria-label={`${mm}:${ss} ${label}`}>
      <svg aria-hidden="true" width="56" height="56" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r="24" fill="none" stroke={low ? '#E6C9C4' : '#E8D6AE'} strokeWidth="5" />
        <circle cx="28" cy="28" r="24" fill="none" stroke={color} strokeWidth="5" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, s / totalSeconds))} strokeLinecap="round" transform="rotate(-90 28 28)" style={{ transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <div>
        <span className="mono" style={{ fontSize: 28, fontWeight: 600 }}>{mm}:{ss}</span>
        <p style={{ margin: '2px 0 0', fontSize: 13 }}>{s === 0 ? 'El plazo venció. La reserva se cancelará.' : low ? 'Menos de un minuto. Se cancelará sola al vencer.' : label}</p>
      </div>
    </div>
  )
}
