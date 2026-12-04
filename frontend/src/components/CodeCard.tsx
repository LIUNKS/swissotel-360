import { Button } from './Button'
import { useToast } from './Toast'

interface Props {
  label: string
  code: string
  /** 'dark' = digital key, shown only once. */
  variant?: 'light' | 'dark'
  /** Hint line under the code. */
  hint?: string
}

export function CodeCard({ label, code, variant = 'light', hint }: Props) {
  const toast = useToast()
  const dark = variant === 'dark'
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); toast.info('Código copiado', 'Pégalo donde lo necesites.') }
    catch { toast.error('No se pudo copiar', 'Selecciona el código y cópialo manualmente.') }
  }
  return (
    <div className={dark ? 'code-dark' : 'code'}>
      <span className="ey" style={dark ? { color: '#D9B985' } : undefined}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
        <span className="mono" style={{ minWidth: 0, flex: '1 1 160px', overflowWrap: 'anywhere', ...(dark ? { fontSize: 30, fontWeight: 600, letterSpacing: '.18em' } : { fontSize: 22, fontWeight: 600, letterSpacing: '.04em' }) }}>{code}</span>
        <Button variant={dark ? 'ghost' : 'secondary'} small aria-label="Copiar código" onClick={copy} style={dark ? { color: '#F7F4EE', borderColor: '#4A463F' } : undefined}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>Copiar
        </Button>
      </div>
      {hint && <span className={dark ? undefined : 'hint'} style={dark ? { fontSize: 12, color: '#C9C2B4' } : { margin: 0 }}>{hint}</span>}
    </div>
  )
}
