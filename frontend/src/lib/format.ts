const money = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** "S/ 1,234.00" */
export const formatMoney = (n: number | null | undefined) => (n == null ? '—' : `S/ ${money.format(n)}`)

const d2 = (n: number) => String(n).padStart(2, '0')
const parse = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s))
/** dd/mm/aaaa — accepts 'YYYY-MM-DD' (local, no TZ shift) or ISO instants. */
export const formatDate = (s: string | null | undefined) => {
  if (!s) return '—'
  const d = parse(s)
  return `${d2(d.getDate())}/${d2(d.getMonth() + 1)}/${d.getFullYear()}`
}
export const formatTime = (s: string) => { const d = new Date(s); return `${d2(d.getHours())}:${d2(d.getMinutes())}` }
export const formatDateTime = (s: string | null | undefined) => (s ? `${formatDate(s)} · ${formatTime(s)}` : '—')
/** 'YYYY-MM-DD' for <input type=date>, local time. */
export const toISODate = (d: Date = new Date()) => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`
export const addDays = (iso: string, n: number) => { const d = parse(iso); d.setDate(d.getDate() + n); return toISODate(d) }
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
