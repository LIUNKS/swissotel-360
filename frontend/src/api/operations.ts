import { api } from './client'

export type StayStatus = 'active' | 'closed'
export type KeyStatus = 'active' | 'revoked'
export type RequestStatus = 'registered' | 'in_progress' | 'completed'
export interface CheckInRequest { reservationCode: string; documentType: string; documentNumber: string; roomId?: string }
export interface CheckInResult { stayId: string; roomNumber: string; accessCode: string; status: StayStatus; checkedInAt: string }
export interface StaySummary { stayId: string; roomId: string; roomNumber: string; status: StayStatus; checkedInAt: string; checkedOutAt: string | null }
export interface CheckOutResult { stayId: string; status: StayStatus; checkedOutAt: string }
export interface DigitalKey { keyId: string; accessCode: string; status: KeyStatus }
export interface ServiceType { code: string; name: string; operationalArea: string }
export interface CreateServiceRequest { stayId: string; serviceTypeCode: string; description?: string }
export interface ServiceRequestCreated { requestId: string; status: RequestStatus; requestedAt: string }
export interface ServiceRequest {
  requestId: string; stayId: string; serviceTypeCode: string; serviceTypeName: string
  description: string | null; status: RequestStatus; requestedAt: string; completedAt: string | null
}

const lower = <T extends { status: string }>(x: T): T => ({ ...x, status: x.status.toLowerCase() })

export const checkIn = (b: CheckInRequest) => api<CheckInResult>('POST', '/stays/check-in', { body: b }).then(lower)
export const listStays = (status?: StayStatus) => api<StaySummary[]>('GET', '/stays', { query: { status } }).then((a) => a.map(lower))
export const getStay = (stayId: string) => api<StaySummary>('GET', `/stays/${stayId}`).then(lower)
export const checkOut = (stayId: string) => api<CheckOutResult>('POST', `/stays/${stayId}/check-out`).then(lower)

// No list-keys endpoint: the access code is only returned at creation (show once).
export const createDigitalKey = (stayId: string) => api<DigitalKey>('POST', '/digital-keys', { body: { stayId } }).then(lower)
export const revokeDigitalKey = (keyId: string) => api<DigitalKey>('POST', `/digital-keys/${keyId}/revocation`).then(lower)

export const listServiceTypes = () => api<ServiceType[]>('GET', '/service-types')
export const createServiceRequest = (b: CreateServiceRequest) => api<ServiceRequestCreated>('POST', '/service-requests', { body: b }).then(lower)
export const listServiceRequests = (q: { stayId?: string; status?: RequestStatus } = {}) =>
  api<ServiceRequest[]>('GET', '/service-requests', { query: q }).then((a) => a.map(lower))
export const getServiceRequest = (id: string) => api<ServiceRequest>('GET', `/service-requests/${id}`).then(lower)
export const updateServiceRequestStatus = (id: string, status: 'in_progress' | 'completed', chargeAmount?: number) =>
  api<ServiceRequest>('PATCH', `/service-requests/${id}/status`, { body: { status, chargeAmount } }).then(lower)

/** Caller's ACTIVE stays; [] when the caller has no guest profile. */
export const listMyStays = () => api<StaySummary[]>('GET', '/stays/mine').then((a) => a.map(lower))
