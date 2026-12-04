import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface Shell {
  label: ReactNode
  error?: string | null
  hint?: ReactNode
  optional?: boolean
}
interface ShellProps extends Shell {
  id: string
  /** right-aligned text in the label row (e.g. "18 / 120") */
  counter?: string
  children: ReactNode
}

/** Label + control + hint/error. Use directly for custom controls. */
export function FieldShell({ id, label, optional, error, hint, counter, children }: ShellProps) {
  return (
    <div>
      <label className="lbl" htmlFor={id}>
        <span style={{ color: 'inherit', fontWeight: 500 }}>{label}{optional && <span style={{ fontWeight: 400, color: 'var(--stone)' }}> (opcional)</span>}</span>
        {counter && <span>{counter}</span>}
      </label>
      {children}
      {error ? <p className="errt" id={`${id}-e`}>{error}</p> : hint ? <p className="hint" id={`${id}-h`}>{hint}</p> : null}
    </div>
  )
}

const aria = (id: string, error?: string | null, hint?: ReactNode) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-e` : hint ? `${id}-h` : undefined,
})

const useLen = (value: unknown, defaultValue: unknown) => {
  const [len, setLen] = useState(String(value ?? defaultValue ?? '').length)
  return [value !== undefined ? String(value).length : len, setLen] as const
}

type InputProps = Shell & InputHTMLAttributes<HTMLInputElement> & { large?: boolean; showCounter?: boolean }
/** Pass `showCounter` with `maxLength` to display "n / max". */
export function Input({ label, error, hint, optional, large, showCounter, className = '', id, onChange, ...rest }: InputProps) {
  const auto = useId(); const fid = id ?? auto
  const [len, setLen] = useLen(rest.value, rest.defaultValue)
  return (
    <FieldShell id={fid} label={label} optional={optional} error={error} hint={hint} counter={showCounter && rest.maxLength ? `${len} / ${rest.maxLength}` : undefined}>
      <input id={fid} className={`in ${large ? 'in-lg' : ''} ${error ? 'err' : ''} ${className}`} onChange={(e: ChangeEvent<HTMLInputElement>) => { setLen(e.target.value.length); onChange?.(e) }} {...aria(fid, error, hint)} {...rest} />
    </FieldShell>
  )
}

type SelectProps = Shell & SelectHTMLAttributes<HTMLSelectElement>
export function Select({ label, error, hint, optional, className = '', id, children, ...rest }: SelectProps) {
  const auto = useId(); const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} optional={optional} error={error} hint={hint}>
      <select id={fid} className={`in ${error ? 'err' : ''} ${className}`} {...aria(fid, error, hint)} {...rest}>{children}</select>
    </FieldShell>
  )
}

type TextareaProps = Shell & TextareaHTMLAttributes<HTMLTextAreaElement>
/** With `maxLength`, shows a right-aligned "n / max" counter under the field. */
export function Textarea({ label, error, hint, optional, className = '', id, onChange, ...rest }: TextareaProps) {
  const auto = useId(); const fid = id ?? auto
  const [len, setLen] = useLen(rest.value, rest.defaultValue)
  return (
    <div>
      <FieldShell id={fid} label={label} optional={optional} error={error} hint={hint}>
        <textarea id={fid} className={`in ${error ? 'err' : ''} ${className}`} onChange={(e) => { setLen(e.target.value.length); onChange?.(e) }} {...aria(fid, error, hint)} {...rest} />
      </FieldShell>
      {rest.maxLength && <p className="hint" style={{ textAlign: 'right' }}>{len} / {rest.maxLength}</p>}
    </div>
  )
}
