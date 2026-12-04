import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Kind = 'success' | 'error' | 'info'
interface T { id: number; kind: Kind; title: string; message?: string }
interface Api {
  toast: (t: { kind?: Kind; title: string; message?: string }) => void
  success: (title: string, message?: string) => void
  error: (title: string, message?: string) => void
  info: (title: string, message?: string) => void
}

const Ctx = createContext<Api | null>(null)
const ICON: Record<Kind, { c: string; d: ReactNode }> = {
  success: { c: '#9FD3B0', d: <path d="M5 12l5 5 9-10" /> },
  error: { c: '#8A2C22', d: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></> },
  info: { c: '#24406B', d: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></> },
}
const CLS: Record<Kind, string> = { success: 'toast-ok', error: 'toast-err', info: 'toast-info' }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([])
  const seq = useRef(0)
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((x) => x.id !== id)), [])
  const toast = useCallback<Api['toast']>(({ kind = 'info', title, message }) => {
    const id = ++seq.current
    setItems((l) => [...l.slice(-3), { id, kind, title, message }])
    setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4500)
  }, [dismiss])
  const api = useMemo<Api>(() => ({
    toast,
    success: (title, message) => toast({ kind: 'success', title, message }),
    error: (title, message) => toast({ kind: 'error', title, message }),
    info: (title, message) => toast({ kind: 'info', title, message }),
  }), [toast])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div key={t.id} layout role={t.kind === 'error' ? 'alert' : 'status'} className={`toast ${CLS[t.kind]}`}
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40, transition: { duration: 0.15 } }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={ICON[t.kind].c} strokeWidth="2">{ICON[t.kind].d}</svg>
              <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>{t.title}</b>{t.message && <p>{t.message}</p>}</div>
              <button className="btn btn-g" style={{ height: 28, padding: '0 6px', color: 'inherit' }} aria-label="Cerrar" onClick={() => dismiss(t.id)}>✕</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast must be used inside <ToastProvider>')
  return c
}
