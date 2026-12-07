import { CheckCircle2, ExternalLink, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageTitle } from '@/components/shell/PageTitle'
import { Button, Chip, Dialog, Money, useToast } from '@/components/ui'
import type { ChipTone } from '@/components/ui'
import { formatDate, formatRub, formatUsd } from '@/lib/format'
import { openInvoiceDocument } from '@/lib/invoiceDoc'
import { selectFreeUsd, useDemoStore } from '@/store/demoStore'
import type { Invoice, InvoiceStatus } from '@/types'

const STATUS: Record<InvoiceStatus, { label: string; tone: ChipTone }> = {
  paid: { label: 'Зачислен', tone: 'success' },
  pending: { label: 'Ожидает оплаты', tone: 'warning' },
  cancelled: { label: 'Отменен', tone: 'neutral' },
}

const MAX_RUB = 100_000_000

export default function Account() {
  const fx = useDemoStore((s) => s.fx)
  const freeUsd = useDemoStore(selectFreeUsd)
  const company = useDemoStore((s) => s.company)
  const invoices = useDemoStore((s) => s.invoices)
  const createInvoice = useDemoStore((s) => s.createInvoice)
  const cancelInvoice = useDemoStore((s) => s.cancelInvoice)
  const toast = useToast()

  const [raw, setRaw] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [toCancel, setToCancel] = useState<Invoice | null>(null)

  const amount = raw ? Number(raw) : 0
  const usd = amount > 0 ? Math.round((amount / fx) * 100) / 100 : 0

  // Always read the live invoice so the banner reflects auto-credit.
  const created = createdId ? (invoices.find((i) => i.id === createdId) ?? null) : null

  const sorted = useMemo(
    () => [...invoices].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [invoices],
  )

  const open = (inv: Invoice) => {
    if (!openInvoiceDocument(inv, company)) {
      toast.error('Браузер заблокировал новое окно. Разрешите всплывающие окна и повторите')
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!(amount > 0)) {
      setError('Введите сумму пополнения')
      return
    }
    const res = createInvoice(amount)
    if (!res.ok || !res.invoice) {
      setError(res.error ?? 'Не удалось сформировать счет')
      return
    }
    setError(null)
    setRaw('')
    setCreatedId(res.invoice.id)
    toast.success(`Счет №${res.invoice.number} сформирован`)
  }

  const confirmCancel = () => {
    if (!toCancel) return
    const res = cancelInvoice(toCancel.id)
    if (res.ok) toast.success(`Счет №${toCancel.number} отменен`)
    else toast.error(res.error ?? 'Не удалось отменить счет')
    setToCancel(null)
  }

  return (
    <>
      <PageTitle sub={<>Баланс компании: <Money value={freeUsd} className="font-semibold text-ink" /></>}>
        Счет
      </PageTitle>

      <section className="panel p-6 sm:p-8">
        <h2 className="text-xl font-bold tracking-tight">Пополнение баланса</h2>
        <p className="mt-1 text-sm text-ink-2">
          Укажите сумму в рублях, мы сформируем счет на оплату. После оплаты деньги зачислятся на баланс компании в долларах.
        </p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rub-amount" className="px-1 text-[13px] font-medium text-ink-2">
              Сумма пополнения
            </label>
            <div
              className={`flex items-baseline gap-3 rounded-control border bg-fill-soft px-5 py-4 transition-colors focus-within:border-tint focus-within:bg-transparent ${
                error ? 'border-danger' : 'border-transparent'
              }`}
            >
              <input
                id="rub-amount"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={raw ? Number(raw).toLocaleString('ru-RU') : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9)
                  setRaw(Number(digits) > MAX_RUB ? String(MAX_RUB) : digits)
                  setError(null)
                }}
                className="tabular min-w-0 flex-1 bg-transparent text-[40px] font-bold leading-none tracking-tight outline-none placeholder:text-ink-4 focus-visible:outline-none"
              />
              <span className="text-[32px] font-bold leading-none text-ink-3">₽</span>
            </div>
            {error && <p className="px-1 text-xs text-danger">{error}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 text-sm">
            <span className="text-ink-2">
              Курс: <span className="tabular font-semibold text-ink">1 $ = {formatRub(fx)}</span>
            </span>
            <span className="text-ink-2">
              К зачислению:{' '}
              <span className="tabular text-lg font-bold text-ink">≈ {formatUsd(usd)}</span>
            </span>
          </div>

          <Button type="submit" size="md" disabled={!(amount > 0)} className="sm:self-start">
            <FileText size={18} />
            Сформировать счет
          </Button>
        </form>

        {created && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center gap-3 rounded-control bg-[var(--chip-success-bg)] px-4 py-3"
          >
            <CheckCircle2 size={20} className="shrink-0 text-[var(--chip-success)]" />
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold">Счет №{created.number} сформирован</div>
              <div className="text-ink-2">
                {formatRub(created.amountRub)} → {formatUsd(created.amountUsd)}.{' '}
                {created.status === 'pending'
                  ? 'В демо оплата засчитается автоматически через несколько секунд.'
                  : created.status === 'paid'
                    ? 'Деньги зачислены на баланс.'
                    : 'Счет отменен.'}
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => open(created)}>
              <ExternalLink size={14} />
              Открыть счет
            </Button>
          </div>
        )}
      </section>

      <section className="panel mt-6 overflow-hidden">
        <div className="px-6 pb-3 pt-6 sm:px-8">
          <h2 className="text-xl font-bold tracking-tight">История счетов</h2>
        </div>
        {sorted.length === 0 ? (
          <p className="px-6 pb-8 pt-2 text-sm text-ink-2 sm:px-8">Счетов пока нет.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[13px] text-ink-3">
                  <th className="px-6 py-3 font-medium sm:pl-8">Номер</th>
                  <th className="px-3 py-3 font-medium">Дата</th>
                  <th className="px-3 py-3 text-right font-medium">Сумма ₽</th>
                  <th className="px-3 py-3 text-right font-medium">Курс</th>
                  <th className="px-3 py-3 text-right font-medium">К зачислению $</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-6 py-3 text-right font-medium sm:pr-8">Действия</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((inv) => {
                  const st = STATUS[inv.status]
                  return (
                    <tr key={inv.id} className="border-b border-line-soft last:border-0">
                      <td className="tabular px-6 py-3.5 font-semibold sm:pl-8">№{inv.number}</td>
                      <td className="px-3 py-3.5 text-ink-2">{formatDate(inv.createdAt, 'datetime')}</td>
                      <td className="tabular px-3 py-3.5 text-right">{formatRub(inv.amountRub)}</td>
                      <td className="tabular px-3 py-3.5 text-right text-ink-2">{inv.fx.toFixed(2).replace('.', ',')}</td>
                      <td className="tabular px-3 py-3.5 text-right font-semibold">{formatUsd(inv.amountUsd)}</td>
                      <td className="px-3 py-3.5">
                        <Chip tone={st.tone}>{st.label}</Chip>
                      </td>
                      <td className="px-6 py-3.5 sm:pr-8">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => open(inv)}>
                            Счет
                          </Button>
                          {inv.status === 'pending' && (
                            <Button size="sm" variant="danger" onClick={() => setToCancel(inv)}>
                              Отменить
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        title="Отменить счет?"
        description={
          toCancel
            ? `Счет №${toCancel.number} на ${formatRub(toCancel.amountRub)} перестанет действовать. Если вы уже оплатили его, не отменяйте и напишите в поддержку.`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" block onClick={() => setToCancel(null)}>
              Нет, оставить
            </Button>
            <Button variant="danger" block onClick={confirmCancel}>
              Отменить счет
            </Button>
          </>
        }
      />
    </>
  )
}
