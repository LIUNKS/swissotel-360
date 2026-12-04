import { api } from './client'

export type FolioStatus = 'open' | 'closed'
export type PaymentStatus = 'pending' | 'processed' | 'rejected'
export interface Folio { folioId: string; stayId: string; status: FolioStatus; totalAmount: number }
export interface Charge { chargeId: string; concept: string; amount: number; chargedAt: string; serviceRequestId: string | null }
export interface FolioSummary { folioId: string; status: FolioStatus; charges: Charge[]; totalAmount: number }
export interface AddChargeRequest { concept: string; amount: number; serviceRequestId?: string }
export interface PaymentMethod { code: string; name: string }
export interface Payment { paymentId: string; status: PaymentStatus; gatewayReference: string | null; paidAt: string | null }
export type InvoiceDocumentType = 'receipt' | 'invoice'
export interface Invoice { invoiceId: string; documentType: string; series: string; number: string | number; totalAmount: number; issuedAt: string }

const lower = <T extends { status: string }>(x: T): T => ({ ...x, status: x.status.toLowerCase() })

export const getFolioByStay = (stayId: string) => api<Folio>('GET', '/folios', { query: { stayId } }).then(lower)
export const getFolio = (folioId: string) => api<Folio>('GET', `/folios/${folioId}`).then(lower)
export const getFolioSummary = (folioId: string) => api<FolioSummary>('GET', `/folios/${folioId}/summary`).then(lower)
export const addCharge = (folioId: string, b: AddChargeRequest) => api<Charge>('POST', `/folios/${folioId}/charges`, { body: b })
export const listPaymentMethods = () => api<PaymentMethod[]>('GET', '/payment-methods')
/** amount must equal the folio total exactly. */
export const createPayment = (b: { folioId: string; paymentMethodCode: string; amount: number }) => api<Payment>('POST', '/payments', { body: b }).then(lower)
export const issueInvoice = (b: { paymentId: string; documentType: InvoiceDocumentType }) => api<Invoice>('POST', '/invoices', { body: b })
