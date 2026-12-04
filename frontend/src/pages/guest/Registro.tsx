import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { useAuth } from '../../auth/AuthProvider'
import { homeFor } from '../../auth/permissions'
import { ApiError } from '../../api/client'
import { Button, Input, useToast } from '../../components'

type Errs = { fullName?: string; email?: string; password?: string }

/** Guest self sign-up (always ROLE_GUEST), then signs in automatically. */
export default function Registro() {
  const { user, signUp, signIn } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errs>({})

  if (user) return <Navigate to={homeFor(user.role)} replace />

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const fullName = String(f.get('fullName')).trim(), email = String(f.get('email')).trim(), password = String(f.get('password'))
    const errs: Errs = {
      fullName: fullName ? undefined : 'Ingresa tu nombre completo.',
      email: /^\S+@\S+\.\S+$/.test(email) ? undefined : 'Ingresa un email válido.',
      password: password.length >= 6 && password.length <= 120 ? undefined : 'Usa entre 6 y 120 caracteres.',
    }
    setErrors(errs); setAlert(null)
    if (errs.fullName || errs.email || errs.password) return
    setBusy(true)
    try {
      await signUp({ fullName, email, password })
      await signIn({ email, password })
      toast.success('Cuenta creada', 'Ya puedes reservar tu estadía.')
      nav('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setErrors({ email: 'Ya existe una cuenta con este email.' })
      else setAlert(err instanceof ApiError ? err.message : 'No pudimos crear tu cuenta. Inténtalo otra vez.')
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <motion.div className="auth-box" style={{ paddingTop: 20, gap: 24 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Link to="/login" aria-label="Volver" style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: '50%', color: 'var(--graphite)', marginLeft: -10 }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 5l-7 7 7 7" /></svg>
        </Link>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="ey" style={{ letterSpacing: '.14em' }}>Crea tu cuenta</span>
          <h1 style={{ font: "600 38px/1.05 'Cormorant Garamond', serif" }}>Tu estadía empieza aquí</h1>
          <p style={{ margin: 0, fontSize: 15, color: '#4A463F', lineHeight: 1.5 }}>Reserva más rápido y pide servicios a tu habitación desde el celular.</p>
        </div>
        {alert && <div role="alert" className="alert">{alert}</div>}
        <form noValidate onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Input large label="Nombre completo" name="fullName" maxLength={120} showCounter autoComplete="name" error={errors.fullName} />
          <Input large label="Email" name="email" type="email" maxLength={150} showCounter autoComplete="email" error={errors.email} />
          <Input large label="Contraseña" name="password" type="password" maxLength={120} autoComplete="new-password" hint="Entre 6 y 120 caracteres." error={errors.password} />
          <Button type="submit" className="g-btn" loading={busy} style={{ marginTop: 6 }}>Crear cuenta</Button>
        </form>
        <p style={{ margin: 0, textAlign: 'center', fontSize: 14, color: '#4A463F' }}>¿Ya tienes cuenta? <Link to="/login" style={{ fontWeight: 600 }}>Inicia sesión</Link></p>
      </motion.div>
    </div>
  )
}
