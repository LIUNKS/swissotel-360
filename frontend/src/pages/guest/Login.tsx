import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { useAuth } from '../../auth/AuthProvider'
import { homeFor, isStaff } from '../../auth/permissions'
import { ApiError } from '../../api/client'
import { Button, Input } from '../../components'

/** Shared sign-in for guests and staff. Reference page for forms: native form + inline errors + Button loading. */
export default function Login() {
  const { user, signIn } = useAuth()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState<string | null>(null)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  if (user) return <Navigate to={homeFor(user.role)} replace />

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim(), password = String(f.get('password'))
    const errs = { email: email ? undefined : 'Ingresa tu email.', password: password ? undefined : 'Ingresa tu contraseña.' }
    setErrors(errs); setAlert(null)
    if (errs.email || errs.password) return
    setBusy(true)
    try {
      const u = await signIn({ email, password })
      // honour the deep link only if it belongs to the user's area
      const ok = from && (from.startsWith('/staff') === isStaff(u.role)) && from !== '/login'
      nav(ok ? from : homeFor(u.role), { replace: true })
    } catch (err) {
      setAlert(err instanceof ApiError ? err.message : 'No pudimos iniciar sesión. Inténtalo otra vez.')
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <motion.div className="auth-box" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <span style={{ font: '600 15px Inter', letterSpacing: '.32em' }}>SWISSOTEL</span>
          <span style={{ font: '500 12px Inter', letterSpacing: '.3em', color: 'var(--bronze-d)' }}>· 360 ·</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'center' }}>
          <h1 style={{ font: "600 40px/1.05 'Cormorant Garamond', serif" }}>Bienvenido de nuevo</h1>
          <p style={{ margin: 0, fontSize: 15, color: '#4A463F', lineHeight: 1.5 }}>Inicia sesión para ver tus reservas y pedir servicios durante tu estadía.</p>
        </div>
        {alert && (
          <motion.div role="alert" className="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></svg>{alert}
          </motion.div>
        )}
        <form noValidate onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Input large label="Email" name="email" type="email" autoComplete="email" error={errors.email ?? (alert ? ' ' : undefined)} />
          <Input large label="Contraseña" name="password" type="password" autoComplete="current-password" error={errors.password ?? (alert ? ' ' : undefined)} />
          <Button type="submit" className="g-btn" loading={busy} style={{ marginTop: 6 }}>Iniciar sesión</Button>
        </form>
        <p style={{ margin: 0, textAlign: 'center', fontSize: 14, color: '#4A463F' }}>¿Aún no tienes cuenta? <Link to="/registro" style={{ fontWeight: 600 }}>Regístrate</Link></p>
      </motion.div>
    </div>
  )
}
