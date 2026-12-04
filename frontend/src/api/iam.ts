import { api } from './client'

export type Role = 'ROLE_SUPER_ADMIN' | 'ROLE_MANAGER' | 'ROLE_RECEPTIONIST' | 'ROLE_HOUSEKEEPING' | 'ROLE_GUEST'
export interface User { publicId: string; fullName: string; email: string; role: Role }
export interface SignUpRequest { fullName: string; email: string; password: string }
export interface SignInRequest { email: string; password: string }
export interface CreateUserRequest { fullName: string; email: string; password: string; role: Role }

export const signUp = (b: SignUpRequest) => api<User>('POST', '/authentication/sign-up', { body: b })
export const signIn = (b: SignInRequest) => api<User>('POST', '/authentication/sign-in', { body: b })
export const signOut = () => api<void>('POST', '/authentication/sign-out')
export const getMe = () => api<User>('GET', '/authentication/me')
export const createUser = (b: CreateUserRequest) => api<User>('POST', '/users', { body: b })
export const getUser = (publicId: string) => api<User>('GET', `/users/${publicId}`)
