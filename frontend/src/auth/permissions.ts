import type { Role } from '../api/iam'

export const ALL_PERMISSIONS = [
  'users.manage', 'roles.manage', 'rooms.view', 'rooms.manage', 'rooms.update_status', 'rates.manage',
  'guests.view', 'guests.manage', 'reservations.view', 'reservations.create', 'reservations.cancel',
  'stays.checkin', 'stays.checkout', 'keys.manage', 'service_requests.view', 'service_requests.create',
  'service_requests.handle', 'billing.view', 'billing.charge', 'payments.process', 'invoices.issue',
] as const
export type Permission = (typeof ALL_PERMISSIONS)[number]

const RECEPTIONIST: Permission[] = [
  'rooms.view', 'rooms.update_status', 'guests.view', 'guests.manage', 'reservations.view', 'reservations.create',
  'reservations.cancel', 'stays.checkin', 'stays.checkout', 'keys.manage', 'service_requests.view',
  'service_requests.create', 'billing.view', 'billing.charge', 'payments.process', 'invoices.issue',
]

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ROLE_SUPER_ADMIN: ALL_PERMISSIONS,
  ROLE_MANAGER: ALL_PERMISSIONS.filter((p) => p !== 'roles.manage'),
  ROLE_RECEPTIONIST: RECEPTIONIST,
  ROLE_HOUSEKEEPING: ['rooms.view', 'rooms.update_status', 'service_requests.view', 'service_requests.handle'],
  ROLE_GUEST: ['reservations.view', 'reservations.create', 'reservations.cancel', 'service_requests.view', 'service_requests.create'],
}

export const ROLE_LABEL: Record<Role, string> = {
  ROLE_SUPER_ADMIN: 'Super Admin', ROLE_MANAGER: 'Gerente', ROLE_RECEPTIONIST: 'Recepcionista',
  ROLE_HOUSEKEEPING: 'Housekeeping', ROLE_GUEST: 'Huésped',
}

export const isStaff = (r: Role) => r !== 'ROLE_GUEST'
export const homeFor = (r: Role) => (isStaff(r) ? '/staff' : '/')
