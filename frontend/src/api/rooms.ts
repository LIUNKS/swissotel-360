import { api, lc, type Page } from './client'

export type RoomStatus = 'available' | 'occupied' | 'cleaning' | 'out_of_service'
export interface RoomType { publicId: string; name: string; capacity: number; description: string | null; currentPrice: number | null }
export interface RoomTypeRequest { name: string; capacity: number; description?: string }
export interface Room { publicId: string; roomNumber: string; floor: number; roomTypePublicId: string; roomTypeName: string; status: RoomStatus }
export interface CreateRoomRequest { roomTypePublicId: string; roomNumber: string; floor: number }
export interface UpdateRoomRequest { roomTypePublicId: string; floor: number }
export interface Rate { publicId: string; roomTypePublicId: string; price: number; season: string | null; validFrom: string; validTo: string | null }
export interface CreateRateRequest { price: number; season?: string; validFrom: string; validTo?: string }
export interface Availability { roomTypePublicId: string; roomTypeName: string; capacity: number; availableRooms: number; pricePerNight: number; totalAmount: number }
export interface Quote {
  roomTypePublicId: string; checkIn: string; checkOut: string; nights: number; totalAmount: number
  breakdown: { date: string; price: number }[]
}

type RawRoom = Omit<Room, 'status'> & { status: string }
const room = (r: RawRoom): Room => ({ ...r, status: lc<RoomStatus>(r.status) })

export const listRoomTypes = () => api<RoomType[]>('GET', '/room-types')
export const getRoomType = (id: string) => api<RoomType>('GET', `/room-types/${id}`)
/** Backend caps size at 100: walk pages until the last one. */
export const listAllRooms = async (q: { roomTypePublicId?: string; status?: RoomStatus } = {}) => {
  const first = await listRooms({ ...q, size: 100, page: 0 })
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => listRooms({ ...q, size: 100, page: i + 1 })))
  return { ...first, content: [first, ...rest].flatMap((p) => p.content), size: 100 }
}
export const createRoomType = (b: RoomTypeRequest) => api<RoomType>('POST', '/room-types', { body: b })
export const updateRoomType = (id: string, b: RoomTypeRequest) => api<RoomType>('PUT', `/room-types/${id}`, { body: b })
export const deleteRoomType = (id: string) => api<void>('DELETE', `/room-types/${id}`)

export const listRooms = async (q: { roomTypePublicId?: string; status?: RoomStatus; page?: number; size?: number } = {}) => {
  const p = await api<Page<RawRoom>>('GET', '/rooms', { query: { ...q, status: q.status?.toUpperCase() } })
  return { ...p, content: p.content.map(room) }
}
export const createRoom = async (b: CreateRoomRequest) => room(await api<RawRoom>('POST', '/rooms', { body: b }))
export const updateRoom = async (id: string, b: UpdateRoomRequest) => room(await api<RawRoom>('PUT', `/rooms/${id}`, { body: b }))
/** Sends UPPERCASE as the backend expects. */
export const updateRoomStatus = async (id: string, status: RoomStatus) =>
  room(await api<RawRoom>('PATCH', `/rooms/${id}/status`, { body: { status: status.toUpperCase() } }))

export const listRates = (roomTypeId: string) => api<Rate[]>('GET', `/room-types/${roomTypeId}/rates`)
export const createRate = (roomTypeId: string, b: CreateRateRequest) => api<Rate>('POST', `/room-types/${roomTypeId}/rates`, { body: b })
export const closeRate = (roomTypeId: string, rateId: string, validTo: string) =>
  api<Rate>('PATCH', `/room-types/${roomTypeId}/rates/${rateId}/close`, { body: { validTo } })
export const deleteRate = (roomTypeId: string, rateId: string) => api<void>('DELETE', `/room-types/${roomTypeId}/rates/${rateId}`)

export const getAvailability = (q: { checkIn: string; checkOut: string; guests?: number }) => api<Availability[]>('GET', '/availability', { query: q })
export const getQuote = (roomTypeId: string, q: { checkIn: string; checkOut: string }) => api<Quote>('GET', `/room-types/${roomTypeId}/quote`, { query: q })

/** Allowed manual transitions (UI hint; backend is authoritative). */
export const nextRoomStatuses = (from: RoomStatus, canManage: boolean, isHousekeeping: boolean): RoomStatus[] => {
  if (from === 'available') return canManage ? ['out_of_service'] : []
  if (from === 'cleaning') return canManage ? ['available', 'out_of_service'] : isHousekeeping ? ['available'] : []
  if (from === 'out_of_service') return canManage ? ['available'] : []
  return []
}
