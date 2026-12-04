export class ApiError extends Error {
  status: number
  code: string
  details?: unknown
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export type Query = Record<string, string | number | boolean | undefined | null>

let onUnauthorized: (() => void) | null = null
/** AuthProvider registers this so a 401 anywhere sends the user to login without a hard reload. */
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn }

const qs = (q?: Query) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(q ?? {})) if (v !== undefined && v !== null && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

const usefulMessage = (m?: string) => (m && m.trim() && !/^(error|http)?\s*\d{3}/i.test(m.trim()) && !/^(bad request|unauthorized|forbidden|not found|conflict|internal server error|bad gateway|service unavailable)$/i.test(m.trim()) ? m : undefined)

/** Spanish fallback by HTTP status when the backend sends no useful message. */
const statusMessage = (status: number, path: string) => {
  if (status === 0) return 'No hay conexión con el servidor'
  if (status === 401) return path.startsWith('/authentication/') ? 'Email o contraseña incorrectos' : 'Tu sesión expiró'
  if (status >= 500) return 'El servicio no está disponible, intenta en un momento'
  return ({ 400: 'Revisa los datos ingresados', 403: 'No tienes permiso para esta acción', 404: 'No encontrado', 409: 'Conflicto con el estado actual', 422: 'Revisa los datos ingresados' } as Record<number, string>)[status] ?? `Error ${status}`
}

export async function api<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  opts: { query?: Query; body?: unknown } = {},
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/v1${path}${qs(opts.query)}`, {
      method,
      credentials: 'include',
      headers: opts.body !== undefined ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK', statusMessage(0, path))
  }
  if (res.status === 401 && !path.startsWith('/authentication/')) {
    if (onUnauthorized) onUnauthorized()
    else if (location.pathname !== '/login') location.assign('/login')
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  const data = text ? safeJson(text) : undefined
  if (!res.ok) {
    const e = (data ?? {}) as { code?: string; message?: string; details?: unknown }
    throw new ApiError(res.status, e.code ?? `HTTP_${res.status}`, usefulMessage(e.message) ?? statusMessage(res.status, path), e.details)
  }
  return data as T
}

const safeJson = (t: string): unknown => { try { return JSON.parse(t) } catch { return undefined } }

export const lc = <S extends string>(s: string): S => s.toLowerCase() as S
