import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from './Button'
import { Textarea } from './Field'

interface Props {
  open: boolean
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  loading?: boolean
  /** Shows an optional note textarea; its text is passed to onConfirm. */
  noteLabel?: string
  noteMax?: number
  onConfirm: (note?: string) => void
  onClose: () => void
}

const FOCUSABLE = 'button:not(:disabled),textarea,input,select,a[href],[tabindex]:not([tabindex="-1"])'

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', cancelLabel = 'Volver', danger, loading, noteLabel, noteMax = 200, onConfirm, onClose }: Props) {
  const tid = useId()
  const box = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    setNote('')
    const prev = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    return () => prev?.focus()
  }, [open])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); if (!loading) onClose(); return }
    if (e.key !== 'Tab') return
    const els = Array.from(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    if (!els.length) return
    const first = els[0]!, last = els[els.length - 1]!
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !loading) onClose() }} onKeyDown={onKey}>
          <motion.div ref={box} className="dlg" role="dialog" aria-modal="true" aria-labelledby={tid}
            initial={{ opacity: 0, scale: 0.95, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
            <h3 id={tid}>{title}</h3>
            {message && <p>{message}</p>}
            {noteLabel && <Textarea label={noteLabel} optional maxLength={noteMax} value={note} onChange={(e) => setNote(e.target.value)} />}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
              <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={() => onConfirm(noteLabel ? note.trim() || undefined : undefined)}>{confirmLabel}</Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
