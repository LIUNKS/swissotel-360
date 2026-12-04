import { api, type Page } from './client'

export type DocumentTypeCode = 'DNI' | 'PASSPORT' | 'CE'
export interface DocumentType { code: DocumentTypeCode; name: string; hasCheckDigit: boolean }
export interface Guest {
  publicId: string; documentTypeCode: DocumentTypeCode; documentNumber: string
  firstName: string; lastName: string; email: string | null; phone: string | null
  countryOfOrigin: string | null; registeredAt: string
}
export interface CreateGuestRequest {
  documentTypeCode: DocumentTypeCode; documentNumber: string; firstName: string; lastName: string
  email?: string; phone?: string; countryOfOrigin?: string
}
export type UpdateGuestRequest = Omit<CreateGuestRequest, 'documentTypeCode' | 'documentNumber'>

export const listGuests = (q: { q?: string; page?: number; size?: number } = {}) => api<Page<Guest>>('GET', '/guests', { query: q })
export const lookupGuest = (documentTypeCode: DocumentTypeCode, documentNumber: string) =>
  api<Guest>('GET', '/guests/lookup', { query: { documentTypeCode, documentNumber } })
export const getGuest = (publicId: string) => api<Guest>('GET', `/guests/${publicId}`)
export const createGuest = (b: CreateGuestRequest) => api<Guest>('POST', '/guests', { body: b })
export const updateGuest = (publicId: string, b: UpdateGuestRequest) => api<Guest>('PUT', `/guests/${publicId}`, { body: b })
export const linkGuestAccount = (publicId: string, userPublicId: string) =>
  api<Guest>('POST', `/guests/${publicId}/link-account`, { body: { userPublicId } })
export const listDocumentTypes = () => api<DocumentType[]>('GET', '/document-types')

/** ROLE_GUEST self-service. GET -> 404 (GUEST_NOT_FOUND) when no profile; POST -> 201, 409 if already linked / document taken. */
export const getMyGuestProfile = () => api<Guest>('GET', '/guests/me')
export const createMyGuestProfile = (b: CreateGuestRequest) => api<Guest>('POST', '/guests/me', { body: b })
