import { Bot, Copy, RefreshCw, ShoppingCart } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageTitle } from '@/components/shell/PageTitle'
import { Button, Chip, Dialog, Field, Money, Select, useToast } from '@/components/ui'
import type { ChipTone } from '@/components/ui'
import {
  CLAUDE_CATALOG,
  PLAN_LABEL,
  findClaudeSku,
  renewSkuFor,
  type ClaudeCatalogItem,
  type ClaudeSkuKind,
} from '@/data/claudeCatalog'
import { formatDate, formatUsd } from '@/lib/format'
import { selectFreeUsd, useDemoStore } from '@/store/demoStore'
import type { ClaudeAccount, ClaudeAccountStatus } from '@/types'

const STATUS: Record<ClaudeAccountStatus, { label: string; tone: ChipTone }> = {
  issued: { label: 'Выдан', tone: 'success' },
  pending: { label: 'Собираем', tone: 'warning' },
  banned: { label: 'Заблокирован', tone: 'danger' },
  cancelled: { label: 'Отменен', tone: 'neutral' },
}

function copyText(value: string, toast: ReturnType<typeof useToast>) {
  void navigator.clipboard.writeText(value).then(
    () => toast.success('Скопировано'),
    () => toast.error('Не удалось скопировать'),
  )
}

export default function ClaudeAccounts() {
  const freeUsd = useDemoStore(selectFreeUsd)
  const members = useDemoStore((s) => s.members)
  const accounts = useDemoStore((s) => s.claudeAccounts ?? [])
  const orderClaudeAccount = useDemoStore((s) => s.orderClaudeAccount)
  const renewClaudeAccount = useDemoStore((s) => s.renewClaudeAccount)
  const toast = useToast()

  const [kind, setKind] = useState<ClaudeSkuKind>('new')
  const [orderOpen, setOrderOpen] = useState(false)
  const [sku, setSku] = useState('pro-1m')
  const [memberId, setMemberId] = useState('')
  const [detail, setDetail] = useState<ClaudeAccount | null>(null)
  const [renewFor, setRenewFor] = useState<ClaudeAccount | null>(null)

  const catalog = useMemo(
    () => CLAUDE_CATALOG.filter((i) => i.kind === kind),
    [kind],
  )

  const selected: ClaudeCatalogItem | undefined = CLAUDE_CATALOG.find((i) => i.sku === sku)

  const sorted = useMemo(
    () => [...accounts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [accounts],
  )

  const openOrder = (item?: ClaudeCatalogItem) => {
    const next = item ?? catalog[0]
    if (!next) return
    setKind('new')
    setSku(next.sku)
    setMemberId('')
    setOrderOpen(true)
  }

  const submitOrder = () => {
    const res = orderClaudeAccount(sku, memberId || null)
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось создать заказ')
      return
    }
    setOrderOpen(false)
    toast.success('Заказ принят. Аккаунт обычно выдаём в тот же день')
  }

  const submitRenew = () => {
    if (!renewFor) return
    const res = renewClaudeAccount(renewFor.id, 1)
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось продлить')
      return
    }
    setRenewFor(null)
    toast.success(`Аккаунт ${renewFor.code} продлён`)
  }

  const renewItem = renewFor
    ? findClaudeSku(renewSkuFor(renewFor.plan, 1))
    : undefined

  return (
    <>
      <PageTitle
        sub={
          <>
            Готовые аккаунты Claude для компании. Цена списывается со свободного баланса:{' '}
            <Money value={freeUsd} className="font-semibold text-ink" />
          </>
        }
      >
        Claude
      </PageTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-control bg-fill-soft p-1">
          {(
            [
              ['new', 'Новые аккаунты'],
              ['renew', 'Продления'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={
                kind === id
                  ? 'rounded-[10px] bg-panel-solid px-3 py-1.5 text-sm font-semibold shadow-sm'
                  : 'rounded-[10px] px-3 py-1.5 text-sm text-ink-2'
              }
            >
              {label}
            </button>
          ))}
        </div>
        {kind === 'new' && (
          <Button className="ml-auto" onClick={() => openOrder()}>
            <ShoppingCart size={16} />
            Заказать аккаунт
          </Button>
        )}
      </div>

      {kind === 'new' ? (
        <section className="panel overflow-hidden">
          <div className="grid gap-0 sm:grid-cols-2 xl:grid-cols-4">
            {catalog.map((item) => (
              <div
                key={item.sku}
                className="flex flex-col border-b border-line-soft p-5 sm:border-r sm:odd:[&:nth-last-child(-n+2)]:border-b-0 xl:border-b-0 xl:[&:nth-child(4n)]:border-r-0"
              >
                <div className="flex-1 text-[17px] font-bold tracking-tight">{item.title}</div>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-[12px] text-ink-3">Цена</div>
                    <div className="text-[20px] font-bold tabular-nums">
                      {formatUsd(item.price_usdt)}
                    </div>
                  </div>
                  <Button size="sm" onClick={() => openOrder(item)}>
                    Заказать
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="panel p-5 text-[15px] text-ink-2">
          Продление на 1 месяц оформляется из списка аккаунтов компании ниже. Цена зависит от
          тарифа аккаунта (Pro или Max 5×).
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {catalog.map((item) => (
              <div key={item.sku} className="rounded-control bg-fill-soft px-4 py-3">
                <div className="font-semibold text-ink">{item.title}</div>
                <div className="mt-1 tabular-nums text-ink-2">{formatUsd(item.price_usdt)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel mt-6 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line-soft px-5 py-4">
          <Bot size={18} className="text-tint" />
          <h2 className="text-[17px] font-bold tracking-tight">Аккаунты компании</h2>
          <span className="text-sm text-ink-3">{sorted.length}</span>
        </div>

        {sorted.length === 0 ? (
          <div className="px-5 py-12 text-center text-ink-2">
            Аккаунтов пока нет. Закажите первый Claude Pro или Max 5×.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead className="text-[12px] uppercase tracking-wide text-ink-3">
                <tr className="border-b border-line-soft">
                  <th className="px-5 py-3 font-medium">Заказ</th>
                  <th className="px-3 py-3 font-medium">Тариф</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-3 py-3 font-medium">Срок до</th>
                  <th className="px-3 py-3 font-medium">Сотрудник</th>
                  <th className="px-3 py-3 font-medium">Цена</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((a) => {
                  const st = STATUS[a.status]
                  const member = members.find((m) => m.id === a.memberId)
                  return (
                    <tr key={a.id} className="border-b border-line-soft last:border-0">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          className="font-semibold tabular-nums text-tint hover:underline"
                          onClick={() => setDetail(a)}
                        >
                          {a.code}
                        </button>
                        <div className="text-[12px] text-ink-3">{a.ref}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{PLAN_LABEL[a.plan]}</div>
                        <div className="text-[12px] text-ink-3">{a.sku}</div>
                      </td>
                      <td className="px-3 py-3">
                        <Chip tone={st.tone}>{st.label}</Chip>
                        {a.supplierStatus === 'processing' && a.status === 'pending' && (
                          <div className="mt-1 text-[12px] text-ink-3">у поставщика</div>
                        )}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {a.expiresAt ? formatDate(a.expiresAt) : '—'}
                      </td>
                      <td className="px-3 py-3 text-ink-2">{member?.name ?? '—'}</td>
                      <td className="px-3 py-3 tabular-nums">{formatUsd(a.priceUsdt)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setDetail(a)}>
                            Открыть
                          </Button>
                          {a.status === 'issued' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setRenewMonths(1)
                                setRenewFor(a)
                              }}
                            >
                              <RefreshCw size={14} />
                              Продлить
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
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        title="Заказать аккаунт Claude"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOrderOpen(false)}>
              Отмена
            </Button>
            <Button onClick={submitOrder} disabled={!selected}>
              Списать {selected ? formatUsd(selected.price_usdt) : ''} и заказать
            </Button>
          </>
        }
      >
        <p className="mb-4 text-[14px] text-ink-2">
          Аккаунт собирают вручную. Обычно выдаём в тот же день; заказ поздно вечером — на следующий
          день. В демо доступ появится через пару секунд.
        </p>
        <Select
          label="Позиция"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          options={CLAUDE_CATALOG.filter((i) => i.kind === 'new').map((i) => ({
            value: i.sku,
            label: `${i.title} — ${formatUsd(i.price_usdt)}`,
          }))}
        />
        <div className="mt-3">
          <Select
            label="Сотрудник (необязательно)"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            options={[
              { value: '', label: 'Не назначать' },
              ...members
                .filter((m) => m.status === 'active')
                .map((m) => ({ value: m.id, label: m.name })),
            ]}
          />
        </div>
        {selected && (
          <p className="mt-4 rounded-control bg-fill-soft px-3 py-2 text-[13px] text-ink-2">
            {selected.description}
          </p>
        )}
      </Dialog>

      <Dialog
        open={!!renewFor}
        onClose={() => setRenewFor(null)}
        title={renewFor ? `Продлить ${renewFor.code}` : 'Продление'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenewFor(null)}>
              Отмена
            </Button>
            <Button onClick={submitRenew}>Продлить</Button>
          </>
        }
      >
        {renewFor && (
          <p className="text-[14px] text-ink-2">
            Тариф {PLAN_LABEL[renewFor.plan]}, продление на 1 месяц
            {renewItem ? ` — ${formatUsd(renewItem.price_usdt)}` : ''}. Срок добавится к текущей
            дате окончания или от сегодня, если подписка уже истекла.
          </p>
        )}
      </Dialog>

      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? detail.code : 'Аккаунт'}
        className="sm:max-w-[560px]"
        footer={
          <Button variant="secondary" onClick={() => setDetail(null)}>
            Закрыть
          </Button>
        }
      >
        {detail && (
          <div className="space-y-4 text-[14px]">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Вид аккаунта" value={detail.sku} readOnly />
              <Field
                label="Срок до"
                value={detail.expiresAt ? formatDate(detail.expiresAt, 'long') : '—'}
                readOnly
              />
            </div>

            {detail.status === 'issued' && (
              <div className="rounded-control border border-line-soft p-4">
                <div className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-ink-3">
                  Доступы (демо)
                </div>
                {[
                  ['Логин', detail.login],
                  ['Пароль', detail.password],
                  ['Прокси', detail.proxy],
                ].map(([label, value]) =>
                  value ? (
                    <div key={label} className="mb-2 flex items-center gap-2 last:mb-0">
                      <span className="w-20 shrink-0 text-ink-3">{label}</span>
                      <code className="min-w-0 flex-1 truncate rounded-[8px] bg-fill-soft px-2 py-1 text-[13px]">
                        {value}
                      </code>
                      <button
                        type="button"
                        className="grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-fill-soft"
                        aria-label={`Скопировать ${label}`}
                        onClick={() => copyText(value, toast)}
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  ) : null,
                )}
              </div>
            )}

            {detail.status === 'pending' && (
              <p className="rounded-control bg-fill-soft px-4 py-3 text-ink-2">
                Аккаунт скоро будет доступен. Если данные не обновились — сообщите в поддержку.
              </p>
            )}
          </div>
        )}
      </Dialog>
    </>
  )
}
