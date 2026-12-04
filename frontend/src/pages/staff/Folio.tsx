import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Button, buttonClass, DataTable, DetailSkeleton, EmptyState, ErrorState, Input, PageHeader, Select, StatusBadge, useToast, type Column } from '../../components'
import { billing } from '../../api'
import type { Charge, Invoice, InvoiceDocumentType, Payment } from '../../api/billing'
import { useCan } from '../../auth/AuthProvider'
import { errMessage } from '../../lib/forms'
import { formatDateTime, formatMoney } from '../../lib/format'
import { Modal } from './ops/Modal'
import { StayPicker } from './ops/StayPicker'
import './ops/ops.css'

export default function Folio() {
  const { stayId } = useParams()
  const nav = useNavigate()
  if (!stayId) {
    return (
      <>
        <PageHeader eyebrow="Recepción" title="Folio y pagos" subtitle="Selecciona la estadía para ver su folio." />
        <div className="card pad" style={{ maxWidth: 480 }}><StayPicker value="" onChange={(v) => v && nav(`/staff/folio/${v}`)} /></div>
      </>
    )
  }
  return <FolioView key={stayId} stayId={stayId} />
}

function FolioView({ stayId }: { stayId: string }) {
  const can = useCan()
  const toast = useToast()
  const qc = useQueryClient()
  const [charging, setCharging] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payment, setPayment] = useState<Payment | null>(null)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [showReceipt, setShowReceipt] = useState(false)

  const folio = useQuery({ queryKey: ['folio', 'stay', stayId], queryFn: () => billing.getFolioByStay(stayId), retry: false })
  const fid = folio.data?.folioId
  const sum = useQuery({ queryKey: ['folio', 'summary', fid], queryFn: () => billing.getFolioSummary(fid!), enabled: !!fid })
  const refresh = () => qc.invalidateQueries({ queryKey: ['folio'] })

  const issue = useMutation({
    mutationFn: (t: InvoiceDocumentType) => billing.issueInvoice({ paymentId: payment!.paymentId, documentType: t }),
    onSuccess: (i) => { setInvoice(i); setShowReceipt(true); toast.success('Comprobante emitido') },
    onError: (e) => toast.error('No se pudo emitir el comprobante', errMessage(e)),
  })

  if (folio.isLoading) return <DetailSkeleton />
  if (folio.isError || !folio.data) return <ErrorState title="No encontramos el folio de esta estadía" hint="Verifica que la estadía exista." onRetry={() => void folio.refetch()} />
  const f = folio.data
  const s = sum.data
  const open = f.status === 'open'
  const total = s?.totalAmount ?? f.totalAmount

  if (showReceipt && invoice && s) return <Receipt invoice={invoice} charges={s.charges} onBack={() => setShowReceipt(false)} />

  const cols: Column<Charge>[] = [
    { key: 'c', header: 'Concepto', render: (c) => c.concept },
    { key: 'd', header: 'Fecha', render: (c) => formatDateTime(c.chargedAt) },
    { key: 'o', header: 'Origen', render: (c) => (c.serviceRequestId ? 'Servicio' : 'Manual') },
    { key: 'a', header: 'Monto', align: 'right', mono: true, render: (c) => formatMoney(c.amount) },
  ]

  return (
    <>
      <PageHeader eyebrow="Folio y pagos" title="Folio de la estadía" subtitle={`ID ${f.folioId}`}
        actions={<>
          <StatusBadge kind="folio" status={f.status} />
          {can(['stays.checkin', 'stays.checkout']) && <Link className={buttonClass('secondary')} to={`/staff/estadias/${stayId}`}>Ver estadía</Link>}
          {open && can('billing.charge') && <Button variant="secondary" onClick={() => setCharging(true)}>Agregar cargo</Button>}
          {open && can('payments.process') && <Button onClick={() => setPaying(true)}>Pagar</Button>}
        </>} />

      <div className="grid-2 folio-grid">
        <DataTable title="Cargos" rows={s?.charges} columns={cols} rowKey={(c) => c.chargeId} loading={sum.isLoading} error={sum.isError} onRetry={() => void sum.refetch()} emptyTitle="Sin cargos" emptyHint="Los cargos aparecen al agregar uno o completar un servicio con costo." />
        <section className="card pad col">
          <p className="ey">Total a pagar</p>
          <motion.b key={total} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ font: '600 40px "Cormorant Garamond",serif' }}>{formatMoney(total)}</motion.b>
          {payment && (
            <div className="col" style={{ gap: 8 }}>
              <div className="row"><StatusBadge kind="payment" status={payment.status} /></div>
              <span className="hint" style={{ margin: 0 }}>Referencia de pasarela</span><span className="mono">{payment.gatewayReference ?? '—'}</span>
              {payment.status === 'processed' && !invoice && can('invoices.issue') && (
                <>
                  <p className="hint" style={{ margin: 0 }}>Emitir comprobante</p>
                  <div className="row">
                    <Button variant="secondary" loading={issue.isPending && issue.variables === 'receipt'} onClick={() => issue.mutate('receipt')}>Boleta</Button>
                    <Button variant="secondary" loading={issue.isPending && issue.variables === 'invoice'} onClick={() => issue.mutate('invoice')}>Factura</Button>
                  </div>
                </>
              )}
              {invoice && <Button variant="bronze" onClick={() => setShowReceipt(true)}>Ver comprobante {invoice.series}-{invoice.number}</Button>}
            </div>
          )}
          {!open && !payment && <p className="hint" style={{ margin: 0 }}>Folio cerrado: ya fue pagado. El comprobante solo se puede emitir justo después del pago.</p>}
        </section>
      </div>
      {!s && !sum.isLoading && !sum.isError && <EmptyState title="Sin resumen" />}

      <Modal open={charging} title="Agregar cargo" onClose={() => setCharging(false)}>
        {charging && <ChargeForm folioId={f.folioId} onClose={() => setCharging(false)} onDone={() => { void refresh() }} />}
      </Modal>
      <Modal open={paying} title="Registrar pago" onClose={() => setPaying(false)}>
        {paying && <PayForm folioId={f.folioId} total={total} onClose={() => setPaying(false)} onDone={(p) => { setPayment(p); void refresh() }} />}
      </Modal>
    </>
  )
}

function ChargeForm({ folioId, onClose, onDone }: { folioId: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const [err, setErr] = useState<string | null>(null)
  const mut = useMutation({
    mutationFn: (v: { concept: string; amount: number }) => billing.addCharge(folioId, v),
    onSuccess: () => { toast.success('Cargo agregado'); onDone(); onClose() },
    onError: (e) => setErr(errMessage(e)),
  })
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setErr(null); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; mut.mutate({ concept: f.concept!.trim(), amount: Number(f.amount) }) }
  return (
    <form className="col" onSubmit={submit}>
      <Input name="concept" label="Concepto" required maxLength={120} showCounter />
      <Input name="amount" label="Monto (S/)" type="number" min={0} step="0.01" required />
      {err && <div className="alert" role="alert">{err}</div>}
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mut.isPending}>Agregar</Button></div>
    </form>
  )
}

function PayForm({ folioId, total, onClose, onDone }: { folioId: string; total: number; onClose: () => void; onDone: (p: Payment) => void }) {
  const toast = useToast()
  const [method, setMethod] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const methods = useQuery({ queryKey: ['payment-methods'], queryFn: billing.listPaymentMethods, staleTime: 3600_000 })
  const mut = useMutation({
    mutationFn: () => billing.createPayment({ folioId, paymentMethodCode: method, amount: total }),
    onSuccess: (p) => { if (p.status === 'rejected') { setErr('El pago fue rechazado por la pasarela.'); return } toast.success('Pago procesado'); onDone(p); onClose() },
    onError: (e) => setErr(errMessage(e)),
  })
  return (
    <form className="col" onSubmit={(e) => { e.preventDefault(); setErr(null); mut.mutate() }}>
      <Select label="Método de pago" value={method} onChange={(e) => setMethod(e.target.value)} required disabled={methods.isLoading}>
        <option value="">Selecciona</option>{methods.data?.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
      </Select>
      <Input label="Monto (S/)" value={total.toFixed(2)} readOnly disabled hint="Se paga el total del folio; no se admiten pagos parciales." />
      {err && <div className="alert" role="alert">{err}</div>}
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={onClose} disabled={mut.isPending}>Cancelar</Button><Button type="submit" loading={mut.isPending} disabled={!method}>Pagar {formatMoney(total)}</Button></div>
    </form>
  )
}

function Receipt({ invoice, charges, onBack }: { invoice: Invoice; charges: Charge[]; onBack: () => void }) {
  return (
    <>
      <div className="row no-print" style={{ marginBottom: 16 }}><Button variant="secondary" onClick={onBack}>Volver al folio</Button><Button onClick={() => window.print()}>Imprimir</Button></div>
      <motion.article className="card rcpt" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} aria-label="Comprobante">
        <b style={{ textAlign: 'center', letterSpacing: '.2em' }}>SWISSOTEL 360</b>
        <span style={{ textAlign: 'center' }}>{invoice.documentType.toLowerCase() === 'invoice' ? 'FACTURA' : 'BOLETA DE VENTA'}</span>
        <b style={{ textAlign: 'center', fontSize: 18 }}>{invoice.series}-{invoice.number}</b>
        <span style={{ textAlign: 'center' }}>{formatDateTime(invoice.issuedAt)}</span>
        <hr />
        {charges.map((c) => <div className="ln" key={c.chargeId}><span>{c.concept}</span><span>{formatMoney(c.amount)}</span></div>)}
        <hr />
        <div className="ln"><b>TOTAL</b><b>{formatMoney(invoice.totalAmount)}</b></div>
        <span style={{ textAlign: 'center' }}>Gracias por su preferencia</span>
      </motion.article>
    </>
  )
}
