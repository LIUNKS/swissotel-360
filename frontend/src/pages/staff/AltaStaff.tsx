import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { useMutation } from '@tanstack/react-query'
import { iam } from '../../api'
import type { Role, User } from '../../api/iam'
import { ApiError } from '../../api/client'
import { Button, Input, PageHeader, Select, useToast } from '../../components'
import { CodeCard } from '../../components'
import { ROLE_LABEL } from '../../auth/permissions'
import { errMessage } from '../../lib/forms'
import { EMAIL_RE, } from './front/ui'

const ROLES: Role[] = ['ROLE_RECEPTIONIST', 'ROLE_HOUSEKEEPING', 'ROLE_MANAGER', 'ROLE_SUPER_ADMIN']
type Errs = Partial<Record<'fullName' | 'email' | 'password' | 'role', string>>

export default function AltaStaff() {
  const toast = useToast()
  const [errs, setErrs] = useState<Errs>({})
  const [created, setCreated] = useState<User | null>(null)
  const [formKey, setFormKey] = useState(0)

  const m = useMutation({
    mutationFn: iam.createUser,
    onSuccess: (u) => { setCreated(u); setFormKey((k) => k + 1); toast.success('Usuario creado', u.email) },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 409) setErrs({ email: 'Ya existe un usuario con este email.' })
      else toast.error('No se pudo crear el usuario', errMessage(e))
    },
  })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const fullName = f.fullName!.trim(), email = f.email!.trim(), password = f.password!, role = f.role as Role
    const n: Errs = {
      fullName: fullName ? undefined : 'Ingresa el nombre completo.',
      email: !email ? 'Ingresa el email.' : !EMAIL_RE.test(email) ? 'Email inválido.' : undefined,
      password: password.length < 6 || password.length > 120 ? 'La contraseña debe tener entre 6 y 120 caracteres.' : undefined,
      role: role ? undefined : 'Elige un rol.',
    }
    setErrs(n)
    if (Object.values(n).some(Boolean)) return
    setCreated(null)
    m.mutate({ fullName, email, password, role })
  }

  return (
    <>
      <PageHeader eyebrow="Gerencia" title="Alta de staff" subtitle="Crea cuentas para el personal del hotel y asígnales un rol." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 16, alignItems: 'start', maxWidth: 900 }}>
        <form key={formKey} className="card" noValidate onSubmit={submit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input label="Nombre completo" name="fullName" maxLength={120} showCounter autoComplete="off" error={errs.fullName} />
          <Input label="Email" name="email" type="email" maxLength={150} autoComplete="off" error={errs.email} onChange={() => errs.email && setErrs((x) => ({ ...x, email: undefined }))} />
          <Input label="Contraseña" name="password" type="password" maxLength={120} autoComplete="new-password" hint="Entre 6 y 120 caracteres." error={errs.password} />
          <Select label="Rol" name="role" defaultValue="ROLE_RECEPTIONIST" error={errs.role}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </Select>
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button type="submit" loading={m.isPending}>Crear usuario</Button></div>
        </form>
        {created && (
          <motion.section className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }} aria-live="polite">
            <span className="b ok" style={{ alignSelf: 'flex-start' }}>Usuario creado</span>
            <h2 className="sec" style={{ fontSize: 26 }}>{created.fullName}</h2>
            <p style={{ margin: 0, fontSize: 14 }}>{created.email} · {ROLE_LABEL[created.role]}</p>
            <CodeCard label="ID público" code={created.publicId} hint="Úsalo para vincular la cuenta a un huésped." />
          </motion.section>
        )}
      </div>
    </>
  )
}
