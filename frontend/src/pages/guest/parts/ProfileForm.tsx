import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guests } from '../../../api'
import type { DocumentTypeCode } from '../../../api/guests'
import { ApiError } from '../../../api/client'
import { Button, Input, Select, useToast } from '../../../components'
import { errMessage } from '../../../lib/forms'
import { DOC_RULES } from '../../staff/front/ui'

type Errs = Partial<Record<'documentNumber' | 'firstName' | 'lastName', string>>

/** "Completa tu perfil": creates + links the caller's own guest profile. */
export default function ProfileForm({ onDone }: { onDone: () => void }) {
  const toast = useToast(), qc = useQueryClient()
  const [docType, setDocType] = useState<DocumentTypeCode>('DNI')
  const [errs, setErrs] = useState<Errs>({})
  const docTypes = useQuery({ queryKey: ['document-types'], queryFn: guests.listDocumentTypes, staleTime: Infinity })
  const save = useMutation({
    mutationFn: (f: Record<string, string>) => {
      const opt = (k: string) => f[k]?.trim() || undefined
      return guests.createMyGuestProfile({ documentTypeCode: docType, documentNumber: f.documentNumber!.trim(), firstName: f.firstName!.trim(), lastName: f.lastName!.trim(), phone: opt('phone'), countryOfOrigin: opt('countryOfOrigin') })
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['guests'] }); toast.success('Perfil completado'); onDone() },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 409) {
        // ponytail: 409 = already linked (proceed) or document taken (can't tell apart without code); re-check the profile.
        guests.getMyGuestProfile().then(onDone, () => setErrs({ documentNumber: 'Este documento ya está registrado.' }))
      } else toast.error('No se pudo guardar tu perfil', errMessage(e))
    },
  })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const v = (k: string) => (f[k] ?? '').trim()
    const n: Errs = {}
    if (!v('documentNumber')) n.documentNumber = 'Ingresa tu número de documento.'
    else if (!DOC_RULES[docType]!.re.test(v('documentNumber'))) n.documentNumber = DOC_RULES[docType]!.msg
    if (!v('firstName')) n.firstName = 'Ingresa tus nombres.'
    if (!v('lastName')) n.lastName = 'Ingresa tus apellidos.'
    setErrs(n)
    if (!Object.keys(n).length) save.mutate(f)
  }

  return (
    <form className="card col" noValidate onSubmit={submit} style={{ padding: 16, gap: 14 }}>
      <b style={{ font: "600 24px 'Cormorant Garamond', serif" }}>Completa tu perfil</b>
      <span className="hint">Necesitamos tus datos de huésped para reservar.</span>
      <Select label="Tipo de documento" value={docType} onChange={(e) => { setDocType(e.target.value as DocumentTypeCode); setErrs({}) }}>
        {(docTypes.data ?? [{ code: docType, name: docType }]).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
      </Select>
      <Input label="Número de documento" name="documentNumber" maxLength={DOC_RULES[docType]!.max} inputMode={docType === 'DNI' ? 'numeric' : undefined}
        hint={docType === 'DNI' ? '8 dígitos' : 'Letras y números, hasta 20'} error={errs.documentNumber} />
      <Input label="Nombres" name="firstName" maxLength={100} error={errs.firstName} autoComplete="given-name" />
      <Input label="Apellidos" name="lastName" maxLength={100} error={errs.lastName} autoComplete="family-name" />
      <Input label="Teléfono" name="phone" type="tel" optional maxLength={30} autoComplete="tel" />
      <Input label="País de origen" name="countryOfOrigin" optional maxLength={100} />
      <Button type="submit" className="g-btn" loading={save.isPending}>Guardar perfil</Button>
    </form>
  )
}
