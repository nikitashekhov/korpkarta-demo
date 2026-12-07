import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { Chip, Money } from '@/components/ui'
import { formatDate, plural } from '@/lib/format'
import {
  activeRecurring,
  buildSubscriptionSpend,
  monthLabel,
  monthlyAmount,
  monthlyTotal,
  SERVICE_COLORS,
  upcomingCharges,
} from '@/lib/subscriptions'
import { useDemoStore } from '@/store/demoStore'
import type { Recurring } from '@/types'

type Period = 3 | 6 | 12
type Group = 'subscriptions' | 'employees' | 'cards'

const PERIODS: Period[] = [3, 6, 12]
const GROUPS: Array<{ id: Group; label: string }> = [
  { id: 'subscriptions', label: 'Подписки' },
  { id: 'employees', label: 'Сотрудники' },
  { id: 'cards', label: 'Карты' },
]

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: Array<{ id: T; label: string }>
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex rounded-control bg-fill-soft p-0.5"
    >
      {options.map((o) => (
        <button
          key={String(o.id)}
          role="tab"
          type="button"
          aria-selected={o.id === value}
          onClick={() => onChange(o.id)}
          className={clsx(
            'h-8 rounded-[10px] px-3 text-[13px] font-semibold transition-colors',
            o.id === value
              ? 'bg-panel-solid text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]'
              : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function ServiceIcon({ r, size = 36 }: { r: Pick<Recurring, 'service' | 'title'>; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-[10px] font-bold text-white"
      style={{ width: size, height: size, background: SERVICE_COLORS[r.service], fontSize: size / 2.4 }}
    >
      {r.title.charAt(0).toUpperCase()}
    </span>
  )
}

function Kpi({
  label,
  children,
  hint,
}: {
  label: string
  children: React.ReactNode
  hint?: React.ReactNode
}) {
  return (
    <div className="panel p-5">
      <div className="text-[13px] font-medium text-ink-3">{label}</div>
      <div className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight">{children}</div>
      {hint && <div className="mt-1.5 text-[13px] text-ink-2">{hint}</div>}
    </div>
  )
}

export function SubscriptionsSection() {
  const recurring = useDemoStore((s) => s.recurring)
  const transactions = useDemoStore((s) => s.transactions)
  const cards = useDemoStore((s) => s.cards)
  const members = useDemoStore((s) => s.members)

  const [period, setPeriod] = useState<Period>(6)
  const [group, setGroup] = useState<Group>('subscriptions')

  const now = useMemo(() => new Date(), [])
  const active = useMemo(() => activeRecurring(recurring), [recurring])
  const perMonth = monthlyTotal(recurring)
  const upcoming = useMemo(() => upcomingCharges(recurring, now, 30), [recurring, now])
  const upcomingSum = upcoming.reduce((sum, r) => sum + r.amount, 0)
  const spend = useMemo(
    () => buildSubscriptionSpend(transactions, recurring, now),
    [transactions, recurring, now],
  )
  const monthSpend = spend.monthSpend(0)

  const chart = useMemo(() => {
    const bars = Array.from({ length: period }, (_, i) => {
      const back = period - 1 - i
      return {
        label: monthLabel(now, back),
        current: spend.monthSpend(back),
        previous: spend.monthSpend(back + period),
      }
    })
    const max = Math.max(1, ...bars.flatMap((b) => [b.current, b.previous]))
    const totalCurrent = bars.reduce((s, b) => s + b.current, 0)
    const totalPrevious = bars.reduce((s, b) => s + b.previous, 0)
    return { bars, max, totalCurrent, totalPrevious }
  }, [period, spend, now])

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const rows = useMemo(() => {
    interface Row {
      key: string
      title: string
      subtitle: string
      items: Recurring[]
      monthly: number
    }
    const build = (keyOf: (r: Recurring) => string, titleOf: (k: string) => [string, string]) => {
      const map = new Map<string, Recurring[]>()
      for (const r of recurring) {
        const k = keyOf(r)
        map.set(k, [...(map.get(k) ?? []), r])
      }
      return [...map.entries()].map<Row>(([key, items]) => {
        const [title, subtitle] = titleOf(key)
        const monthly = items.filter((r) => r.status === 'active').reduce((s, r) => s + monthlyAmount(r), 0)
        return { key, title, subtitle, items, monthly }
      })
    }
    if (group === 'employees')
      return build(
        (r) => cardById.get(r.cardId)?.memberId ?? '—',
        (k) => [memberById.get(k)?.name ?? 'Не назначен', memberById.get(k)?.email ?? ''],
      )
    if (group === 'cards')
      return build(
        (r) => r.cardId,
        (k) => {
          const c = cardById.get(k)
          return [c ? `Карта «${c.name}»` : 'Карта удалена', c ? `••${c.last4}` : '']
        },
      )
    return null
  }, [group, recurring, cardById, memberById])

  const delta = spend.deltaPct

  return (
    <section className="mt-10" data-tour="subscriptions">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight">Подписки</h2>
          <p className="mt-0.5 text-[14px] text-ink-2">
            Регулярные списания с карт компании
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Активные подписки" hint={`из ${recurring.length}`}>
          {active.length}
        </Kpi>
        <Kpi label="В месяц">
          <Money value={perMonth} />
        </Kpi>
        <Kpi
          label="Спишется за 30 дней"
          hint={`${upcoming.length} ${plural(upcoming.length, ['списание', 'списания', 'списаний'])}`}
        >
          <Money value={upcomingSum} />
        </Kpi>
        <Kpi
          label="Этот месяц"
          hint={
            delta === null ? undefined : (
              <Chip tone={delta <= 0 ? 'success' : 'warning'}>
                {delta > 0 ? '+' : delta < 0 ? '−' : ''}
                {Math.abs(delta)}% к прошлому месяцу
              </Chip>
            )
          }
        >
          <Money value={monthSpend} />
        </Kpi>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Chart */}
        <div className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[17px] font-semibold">Расходы на подписки</h3>
            <Segmented
              label="Период"
              value={period}
              onChange={setPeriod}
              options={PERIODS.map((p) => ({ id: p, label: `${p} мес.` }))}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-tint" />
              Текущий период:{' '}
              <b className="text-ink">
                <Money value={chart.totalCurrent} />
              </b>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-ink-4" />
              Предыдущий период:{' '}
              <b className="text-ink">
                <Money value={chart.totalPrevious} />
              </b>
            </span>
          </div>
          <div
            className="mt-5 flex h-[190px] items-end gap-1.5 sm:gap-2.5"
            role="img"
            aria-label="Столбчатая диаграмма расходов на подписки по месяцам"
          >
            {chart.bars.map((b, i) => (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                <div className="flex flex-1 items-end justify-center gap-[3px]">
                  <div
                    className="w-full max-w-[18px] rounded-t-[5px] bg-ink-4 transition-[height] duration-300"
                    style={{ height: `${(b.previous / chart.max) * 100}%` }}
                    title={`${b.label}, предыдущий период: $${b.previous.toFixed(2)}`}
                  />
                  <div
                    className="w-full max-w-[18px] rounded-t-[5px] bg-tint transition-[height] duration-300"
                    style={{ height: `${(b.current / chart.max) * 100}%` }}
                    title={`${b.label}: $${b.current.toFixed(2)}`}
                  />
                </div>
                <div className="mt-2 text-center text-[11px] text-ink-3">{b.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming */}
        <div className="panel p-5">
          <h3 className="text-[17px] font-semibold">Ближайшие списания</h3>
          <p className="mt-0.5 text-[13px] text-ink-3">В ближайшие 30 дней</p>
          {upcoming.length === 0 ? (
            <p className="mt-6 text-[14px] text-ink-3">Списаний не запланировано</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--line-soft)]">
              {upcoming.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <ServiceIcon r={r} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold">{r.title}</div>
                    <div className="text-[12px] text-ink-3">
                      {formatDate(r.nextChargeAt)} ·{' '}
                      {r.inDays === 0 ? 'сегодня' : r.inDays === 1 ? 'завтра' : `через ${r.inDays} ${plural(r.inDays, ['день', 'дня', 'дней'])}`}
                    </div>
                  </div>
                  <Money value={r.amount} className="text-[14px] font-semibold" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* All subscriptions */}
      <div className="panel mt-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[17px] font-semibold">Все подписки</h3>
          <Segmented
            label="Группировка"
            value={group}
            onChange={setGroup}
            options={GROUPS}
          />
        </div>

        <div className="mt-3 overflow-x-auto">
          {rows === null ? (
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead>
                <tr className="text-[12px] font-medium text-ink-3">
                  <th className="py-2 pr-3 font-medium">Подписка</th>
                  <th className="py-2 pr-3 font-medium">Карта</th>
                  <th className="py-2 pr-3 font-medium">Сотрудник</th>
                  <th className="py-2 pr-3 font-medium">Следующее списание</th>
                  <th className="py-2 pr-3 text-right font-medium">В месяц</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {recurring.map((r) => {
                  const card = cardById.get(r.cardId)
                  const member = card ? memberById.get(card.memberId) : undefined
                  return (
                    <tr key={r.id} className="border-t border-[var(--line-soft)]">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3">
                          <ServiceIcon r={r} size={32} />
                          <span className="font-semibold">{r.title}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-ink-2">{card ? card.name : '—'}</td>
                      <td className="py-2.5 pr-3 text-ink-2">{member?.name ?? '—'}</td>
                      <td className="py-2.5 pr-3 text-ink-2">
                        {r.status === 'active' ? formatDate(r.nextChargeAt) : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold">
                        <Money value={monthlyAmount(r)} />
                      </td>
                      <td className="py-2.5 text-right">
                        <Chip tone={r.status === 'active' ? 'success' : 'neutral'}>
                          {r.status === 'active' ? 'Активна' : 'Приостановлена'}
                        </Chip>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[560px] text-left text-[14px]">
              <thead>
                <tr className="text-[12px] font-medium text-ink-3">
                  <th className="py-2 pr-3 font-medium">
                    {group === 'employees' ? 'Сотрудник' : 'Карта'}
                  </th>
                  <th className="py-2 pr-3 font-medium">Подписки</th>
                  <th className="py-2 text-right font-medium">В месяц</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-t border-[var(--line-soft)] align-middle">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold">{row.title}</div>
                      {row.subtitle && <div className="text-[12px] text-ink-3">{row.subtitle}</div>}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.items.map((r) => (
                          <span key={r.id} title={r.title} className="inline-flex">
                            <ServiceIcon r={r} size={26} />
                          </span>
                        ))}
                        <span className="ml-1 text-[12px] text-ink-3">
                          {row.items.length}{' '}
                          {plural(row.items.length, ['подписка', 'подписки', 'подписок'])}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-semibold">
                      <Money value={row.monthly} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  )
}
