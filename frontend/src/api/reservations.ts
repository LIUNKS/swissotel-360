import { api, lc, type Page } from './client'

export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'
export type PaymentType = 'immediate' | 'deferred'
export interface CreateReservationRequest { guestPublicId?: string; roomTypePublicId: string; checkInDate: string; checkOutDate: string; paymentType: PaymentType }
export interface UpdateReservationRequest { roomTypePublicId: string; checkInDate: string; checkOutDate: string }
export interface ReservationSummary {
  publicId: string; reservationCode: string; status: ReservationStatus; guestPublicId: string; guestName: string
  roomTypePublicId: string; roomTypeName: string; checkInDate: string; checkOutDate: string
  paymentType: PaymentType; totalAmount: number; createdAt: string
}
export interface Reservation {
  publicId: string; reservationCode: string; status: ReservationStatus
  guest: { publicId: string; fullName: string }; roomType: { publicId: string; name: string }
  checkInDate: string; checkOutDate: string; nights: number; paymentType: PaymentType; totalAmount: number
  priceBreakdown: { date: string; price: number }[]; holdExpiresAt: string | null; createdAt: string
  prepayment: { status: string; message: string } | null
}
export interface ReservationFilters { status?: ReservationStatus; guestPublicId?: string; code?: string; checkInFrom?: string; checkInTo?: string; page?: number; size?: number }

type Raw<T extends { status: ReservationStatus; paymentType: PaymentType }> = Omit<T, 'status' | 'paymentType'> & { status: string; paymentType: string }
const norm = <T extends { status: ReservationStatus; paymentType: PaymentType }>(r: Raw<T>): T =>
  ({ ...r, status: lc<ReservationStatus>(r.status), paymentType: lc<PaymentType>(r.paymentType) }) as unknown as T

export const createReservation = async (b: CreateReservationRequest) => norm<Reservation>(await api('POST', '/reservations', { body: b }))
export const listReservations = async (q: ReservationFilters = {}) => {
  const p = await api<Page<Raw<ReservationSummary>>>('GET', '/reservations', { query: { ...q } })
  return { ...p, content: p.content.map((r) => norm<ReservationSummary>(r)) }
}
export const getReservation = async (id: string) => norm<Reservation>(await api('GET', `/reservations/${id}`))
export const getReservationByCode = async (code: string) => norm<Reservation>(await api('GET', `/reservations/by-code/${encodeURIComponent(code)}`))
export const updateReservation = async (id: string, b: UpdateReservationRequest) => norm<Reservation>(await api('PUT', `/reservations/${id}`, { body: b }))
export const confirmReservation = async (id: string) => norm<Reservation>(await api('POST', `/reservations/${id}/confirm`))
export const cancelReservation = async (id: string, note?: string) => norm<Reservation>(await api('POST', `/reservations/${id}/cancel`, { body: { note } }))
