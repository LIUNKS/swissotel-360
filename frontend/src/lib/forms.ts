import type { FormEvent } from 'react'
import { ApiError } from '../api/client'

/** Native form helper: preventDefault + FormData -> plain object of strings. */
export const readForm = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
}
export const errMessage = (e: unknown, fallback = 'Ocurrió un error inesperado.') => (e instanceof ApiError ? e.message : e instanceof Error ? e.message : fallback)
