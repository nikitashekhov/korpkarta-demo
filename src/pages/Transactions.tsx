import { ChevronDown, Download, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { PageTitle } from '@/components/shell/PageTitle'
import { Button, Chip, Field, Money, useToast } from '@/components/ui'
import type { ChipTone } from '@/components/ui'
import { buildCsv, buildXlsx, downloadBlob } from '@/lib/export'
import type { Cell } from '@/lib/export'
import { formatDate, formatUsd } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'
import type { Transaction, TransactionStatus, TransactionType } from '@/types'

const PAGE_SIZE = 50

const TYPE_LABELS: Record<TransactionType, string> = {
  purchase: 'Покупка',
  refund: 'Возврат',
  topup: 'Пополнение',
  withdraw: 'Вывод',
  issue: 'Выпуск карты',
  invoice: 'Пополнение счета',
  fee: 'Комиссия',
}

const STATUS_META: Record<TransactionStatus, { label: string; tone: ChipTone }> = {
  pending: { label: 'В обработке', tone: 'warning' },
  completed: { label: 'Проведена', tone: 'success' },
  declined: { label: 'Отклонена', tone: 'danger' },
}

interface Filters {
  memberId: string
  cardId: string
  /** UI value: pending / settled (= completed) */
  status: '' | 'pending' | 'settled'
  from: string
  to: string
}

const EMPTY: Filters = { memberId: '', cardId: '', status: '', from: '', to: '' }

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  children: ReactNode
}) {
  return (
    <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
      <label className="px-1 text-[13px] font-medium text-ink-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-control bg-fill-soft px-3 text-[15px] outline-none focus:bg-transparent"
      >
        {children}
      </select>
    </div>
  )
}

const dayStart = (d: string) => new Date(`${d}T00:00:00`).getTime()
const dayEnd = (d: string) => new Date(`${d}T23:59:59.999`).getTime()

/** Fee in USD for a transaction (only explicit fee operations carry one in the demo). */
const feeOf = (t: Transaction) => (t.type === 'fee' ? Math.abs(t.amount) : 0)

export default function Transactions() {
  const transactions = useDemoStore((s) => s.transactions)
  const cards = useDemoStore((s) => s.cards)
  const members = useDemoStore((s) => s.members)
  const toast = useToast()

  const [draft, setDraft] = useState<Filters>(EMPTY)
  const [applied, setApplied] = useState<Filters>(EMPTY)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [fetchedAt, setFetchedAt] = useState(() => new Date())

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const holderOf = (t: Transaction) => {
    const id = t.memberId ?? (t.cardId ? cardById.get(t.cardId)?.memberId : null)
    const m = id ? memberById.get(id) : undefined
    return m ? m.latinName || m.name : '—'
  }
  const cardLabel = (t: Transaction) => {
    const c = t.cardId ? cardById.get(t.cardId) : undefined
    return c ? `${c.name} •••• ${c.last4}` : '—'
  }

  const filtered = useMemo(() => {
    const a = applied
    return transactions
      .filter((t) => {
        if (a.memberId) {
          const owner = t.memberId ?? (t.cardId ? cardById.get(t.cardId)?.memberId : null)
          if (owner !== a.memberId) return false
        }
        if (a.cardId && t.cardId !== a.cardId) return false
        if (a.status === 'pending' && t.status !== 'pending') return false
        if (a.status === 'settled' && t.status !== 'completed') return false
        const ts = new Date(t.createdAt).getTime()
        if (a.from && ts < dayStart(a.from)) return false
        if (a.to && ts > dayEnd(a.to)) return false
        return true
      })
      .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
  }, [transactions, applied, cardById])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const apply = () => {
    setApplied(draft)
    setPage(1)
  }
  const reset = () => {
    setDraft(EMPTY)
    setApplied(EMPTY)
    setPage(1)
  }

  const refresh = () => {
    setFetchedAt(new Date())
    toast.success('Данные обновлены')
  }

  const exportRows = (): Cell[][] => [
    ['ID', 'Мерчант', 'Тип', 'Карта', 'Держатель', 'Дата', 'Сумма, USD', 'Комиссия, USD', 'Статус'],
    ...filtered.map((t) => [
      t.id,
      t.merchant ?? t.title,
      TYPE_LABELS[t.type],
      cardLabel(t),
      holderOf(t),
      new Date(t.createdAt).toLocaleString('ru-RU'),
      t.amount,
      feeOf(t),
      STATUS_META[t.status].label,
    ]),
  ]
  const stamp = () => new Date().toISOString().slice(0, 10)
  const downloadCsv = () => {
    downloadBlob(buildCsv(exportRows()), `transactions-${stamp()}.csv`)
    toast.success(`CSV: ${filtered.length} операций`)
  }
  const downloadXlsx = () => {
    downloadBlob(buildXlsx(exportRows(), 'Операции'), `transactions-${stamp()}.xlsx`)
    toast.success(`XLSX: ${filtered.length} операций`)
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle sub={`Операций: ${filtered.length}`}>Транзакции</PageTitle>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={refresh}>
            <RefreshCw size={16} /> Обновить данные
          </Button>
          <Button variant="secondary" onClick={downloadCsv}>
            <Download size={16} /> Скачать CSV
          </Button>
          <Button variant="secondary" onClick={downloadXlsx}>
            <FileSpreadsheet size={16} /> Скачать XLSX
          </Button>
        </div>
      </div>

      <section className="panel mb-5 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Держатель" value={draft.memberId} onChange={(v) => setDraft({ ...draft, memberId: v })}>
            <option value="">Все</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          <Select label="Карта" value={draft.cardId} onChange={(v) => setDraft({ ...draft, cardId: v })}>
            <option value="">Все</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} •••• {c.last4}
              </option>
            ))}
          </Select>
          <Select
            label="Статус"
            value={draft.status}
            onChange={(v) => setDraft({ ...draft, status: v as Filters['status'] })}
          >
            <option value="">Все</option>
            <option value="pending">В обработке</option>
            <option value="settled">Проведена</option>
          </Select>
          <Field
            label="Дата с"
            type="date"
            className="min-w-[160px] flex-1"
            value={draft.from}
            max={draft.to || undefined}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          />
          <Field
            label="Дата по"
            type="date"
            className="min-w-[160px] flex-1"
            value={draft.to}
            min={draft.from || undefined}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          />
          <div className="flex gap-2">
            <Button onClick={apply}>Применить</Button>
            <Button variant="secondary" onClick={reset}>
              Сбросить
            </Button>
          </div>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-soft text-xs uppercase tracking-wide text-ink-3">
                <th className="px-5 py-3 font-semibold">Мерчант</th>
                <th className="px-3 py-3 font-semibold">Карта</th>
                <th className="px-3 py-3 font-semibold">Держатель</th>
                <th className="px-3 py-3 font-semibold">Дата</th>
                <th className="px-3 py-3 text-right font-semibold">Сумма</th>
                <th className="px-3 py-3 font-semibold">Статус</th>
                <th className="px-5 py-3 text-right font-semibold">Детали</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-ink-3">
                    Операций не найдено
                  </td>
                </tr>
              )}
              {visible.map((t) => {
                const st = STATUS_META[t.status]
                const open = expanded === t.id
                return (
                  <Fragment key={t.id}>
                    <tr className="border-b border-line-soft last:border-0 hover:bg-fill-soft">
                      <td className="px-5 py-3">
                        <div className="font-semibold">{t.merchant ?? t.title}</div>
                        <div className="text-xs text-ink-3">{TYPE_LABELS[t.type]}</div>
                      </td>
                      <td className="px-3 py-3 text-ink-2">{cardLabel(t)}</td>
                      <td className="px-3 py-3 text-ink-2">{holderOf(t)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-2">
                        {formatDate(t.createdAt, 'datetime')}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">
                        <Money value={t.amount} sign colored />
                      </td>
                      <td className="px-3 py-3">
                        <Chip tone={st.tone}>{st.label}</Chip>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-label="Детали операции"
                          onClick={() => setExpanded(open ? null : t.id)}
                          className="inline-grid h-8 w-8 place-items-center rounded-full text-ink-2 transition hover:bg-fill"
                        >
                          <ChevronDown size={16} className={open ? 'rotate-180 transition' : 'transition'} />
                        </button>
                      </td>
                    </tr>
                    {open && (
                      <tr className="border-b border-line-soft bg-fill-soft last:border-0">
                        <td colSpan={7} className="px-5 py-4">
                          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                            <div>
                              <dt className="text-xs text-ink-3">ID</dt>
                              <dd className="tabular break-all font-medium">{t.id}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-ink-3">fetched_at</dt>
                              <dd className="tabular font-medium">{fetchedAt.toISOString()}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-ink-3">Комиссия</dt>
                              <dd className="font-medium">{formatUsd(feeOf(t))}</dd>
                            </div>
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-line-soft px-5 py-3 text-sm text-ink-2">
            <span>
              Страница {current} из {pages}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>
                Назад
              </Button>
              <Button size="sm" variant="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>
                Вперёд
              </Button>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
