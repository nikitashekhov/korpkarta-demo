import { Check, Copy, Snowflake, Sun, Wallet, ArrowDownToLine, Eye, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { BusinessCardFace } from '@/components/BusinessCardFace'
import { Avatar, Button, Chip, Dialog, Field, Money, useToast } from '@/components/ui'
import { formatDate, formatUsd } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'
import type { Card, Member } from '@/types'

/** Minimum balance that has to stay on the card after a withdrawal. */
export const MIN_CARD_BALANCE = 5

type View = 'detail' | 'requisites' | 'topup' | 'withdraw' | 'close'

export function holderName(member: Member | undefined): string {
  return (member?.latinName || member?.name || '').toUpperCase()
}

export function CardStatusChip({ status }: { status: Card['status'] }) {
  if (status === 'active') return <Chip tone="success">Активна</Chip>
  if (status === 'frozen') return <Chip tone="info">Заморожена</Chip>
  return <Chip tone="neutral">Закрыта</Chip>
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      /* clipboard might be unavailable in demo environments */
    }
    setCopied(true)
    toast.success(`${label}: скопировано`)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="flex items-center gap-3 rounded-control bg-fill-soft px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-ink-3">{label}</div>
        <div className="tabular break-words text-[15px] font-semibold">{value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Скопировать: ${label}`}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fill text-ink-2 transition hover:bg-fill-strong"
      >
        {copied ? <Check size={16} className="text-success" /> : <Copy size={16} />}
      </button>
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="min-w-0 text-right text-sm font-medium">{children}</span>
    </div>
  )
}

export interface CardDetailDialogProps {
  cardId: string | null
  onClose: () => void
}

export function CardDetailDialog({ cardId, onClose }: CardDetailDialogProps) {
  const cards = useDemoStore((s) => s.cards)
  const members = useDemoStore((s) => s.members)
  const company = useDemoStore((s) => s.company)
  const freeUsd = useDemoStore((s) => s.freeUsd)
  const topupCard = useDemoStore((s) => s.topupCard)
  const withdrawCard = useDemoStore((s) => s.withdrawCard)
  const freezeCard = useDemoStore((s) => s.freezeCard)
  const unfreezeCard = useDemoStore((s) => s.unfreezeCard)
  const renameCard = useDemoStore((s) => s.renameCard)
  const closeCard = useDemoStore((s) => s.closeCard)
  const transactions = useDemoStore((s) => s.transactions)
  const toast = useToast()

  const card = cards.find((c) => c.id === cardId)
  const member = members.find((m) => m.id === card?.memberId)

  const [view, setView] = useState<View>('detail')
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [step, setStep] = useState<1 | 2>(1)
  const [error, setError] = useState<string | null>(null)

  // reset sub-flows whenever another card is opened
  useEffect(() => {
    setView('detail')
    setAmount('')
    setStep(1)
    setError(null)
    setName(cards.find((c) => c.id === cardId)?.name ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId])

  const initialAmount = useMemo(() => {
    if (!card) return 0
    const first = transactions
      .filter((t) => t.cardId === card.id && t.type === 'topup')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
    return first?.amount ?? 0
  }, [card, transactions])

  if (!card) return null

  const back = () => {
    setView('detail')
    setAmount('')
    setStep(1)
    setError(null)
  }
  const goto = (v: View) => {
    setAmount('')
    setStep(1)
    setError(null)
    setView(v)
  }
  const num = Number(amount.replace(',', '.'))
  const closed = card.status === 'closed'
  const holder = holderName(member)

  const saveName = () => {
    const next = name.trim()
    if (next === card.name) return
    const r = renameCard(card.id, next)
    if (r.ok) toast.success('Название карты обновлено')
    else {
      toast.error(r.error ?? 'Не удалось переименовать')
      setName(card.name)
    }
  }

  const toggleFreeze = () => {
    const r = card.status === 'frozen' ? unfreezeCard(card.id) : freezeCard(card.id)
    if (r.ok) toast.success(card.status === 'frozen' ? 'Карта разморожена' : 'Карта заморожена')
    else toast.error(r.error ?? 'Ошибка')
  }

  /* ----------------------------- requisites ----------------------------- */
  if (view === 'requisites') {
    return (
      <Dialog
        open
        onClose={back}
        title="Реквизиты карты"
        description={`«${card.name}»`}
        footer={
          <Button variant="secondary" block onClick={back}>
            Назад
          </Button>
        }
      >
        <div className="flex flex-col gap-2.5">
          <CopyRow label="Номер карты" value={`4931 0000 0000 ${card.last4}`} />
          <CopyRow label="Держатель" value={holder} />
          <div className="grid grid-cols-2 gap-2.5">
            <CopyRow label="Срок действия" value="12/29" />
            <CopyRow label="CVV" value="000" />
          </div>
          <CopyRow
            label="Платёжный адрес (США)"
            value="1000 N West Street, Suite 1200, Wilmington, DE 19801, USA"
          />
          <p className="px-1 pt-1 text-xs text-ink-3">
            Демо-реквизиты. Не используйте их для реальных платежей.
          </p>
        </div>
      </Dialog>
    )
  }

  /* -------------------------------- topup -------------------------------- */
  if (view === 'topup') {
    const next = () => {
      if (!(num > 0)) return setError('Введите сумму больше нуля')
      if (num > freeUsd) return setError('Недостаточно средств на счете')
      setError(null)
      setStep(2)
    }
    const submit = () => {
      const r = topupCard(card.id, num)
      if (r.ok) {
        toast.success(`Карта пополнена на ${formatUsd(num)}`)
        back()
      } else {
        toast.error(r.error ?? 'Не удалось пополнить карту')
        setStep(1)
      }
    }
    return (
      <Dialog
        open
        onClose={back}
        title="Пополнить карту"
        description={`Шаг ${step} из 2 · «${card.name}»`}
        footer={
          step === 1 ? (
            <>
              <Button variant="secondary" block onClick={back}>
                Отмена
              </Button>
              <Button block onClick={next}>
                Далее
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" block onClick={() => setStep(1)}>
                Назад
              </Button>
              <Button block onClick={submit}>
                Пополнить
              </Button>
            </>
          )
        }
      >
        {step === 1 ? (
          <div className="flex flex-col gap-3">
            <Field
              label="Сумма, USD"
              inputMode="decimal"
              autoFocus
              placeholder="0.00"
              prefix="$"
              value={amount}
              error={error}
              onChange={(e) => {
                setAmount(e.target.value)
                setError(null)
              }}
              onKeyDown={(e) => e.key === 'Enter' && next()}
              hint={`Доступно на счете: ${formatUsd(freeUsd)}`}
            />
            <div className="flex flex-wrap gap-2">
              {[10, 50, 100, 500].map((v) => (
                <Button key={v} size="sm" variant="secondary" onClick={() => setAmount(String(v))}>
                  ${v}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--line-soft)] rounded-control bg-fill-soft px-4">
            <InfoRow label="Карта">{`${card.name} · •••• ${card.last4}`}</InfoRow>
            <InfoRow label="Сумма пополнения">
              <Money value={num} />
            </InfoRow>
            <InfoRow label="Баланс счета после">
              <Money value={freeUsd - num} />
            </InfoRow>
            <InfoRow label="Баланс карты после">
              <Money value={card.balance + num} />
            </InfoRow>
          </div>
        )}
      </Dialog>
    )
  }

  /* ------------------------------- withdraw ------------------------------- */
  if (view === 'withdraw') {
    const max = Math.max(0, Math.round((card.balance - MIN_CARD_BALANCE) * 100) / 100)
    const submit = () => {
      if (max <= 0) return setError(`На карте должно остаться не менее ${formatUsd(MIN_CARD_BALANCE)}`)
      if (!(num > 0)) return setError('Введите сумму больше нуля')
      if (num > max) return setError(`Можно вывести не более ${formatUsd(max)}`)
      const r = withdrawCard(card.id, num)
      if (r.ok) {
        toast.success(`${formatUsd(num)} выведено на баланс`)
        back()
      } else setError(r.error ?? 'Не удалось вывести средства')
    }
    return (
      <Dialog
        open
        onClose={back}
        title="Вывести на баланс"
        description={`«${card.name}» · на карте ${formatUsd(card.balance)}`}
        footer={
          <>
            <Button variant="secondary" block onClick={back}>
              Отмена
            </Button>
            <Button block onClick={submit} disabled={max <= 0}>
              Вывести
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field
            label="Сумма, USD"
            inputMode="decimal"
            autoFocus
            placeholder="0.00"
            prefix="$"
            value={amount}
            error={error}
            onChange={(e) => {
              setAmount(e.target.value)
              setError(null)
            }}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            hint={
              max > 0
                ? `Доступно к выводу: ${formatUsd(max)}. На карте остаётся минимум ${formatUsd(MIN_CARD_BALANCE)}.`
                : `На карте должно остаться не менее ${formatUsd(MIN_CARD_BALANCE)} — вывод недоступен.`
            }
          />
          {max > 0 && (
            <div>
              <Button size="sm" variant="secondary" onClick={() => setAmount(String(max))}>
                Вывести всё доступное
              </Button>
            </div>
          )}
        </div>
      </Dialog>
    )
  }

  /* -------------------------------- close -------------------------------- */
  if (view === 'close') {
    const submit = () => {
      const r = closeCard(card.id)
      if (r.ok) {
        toast.success('Карта закрыта')
        onClose()
      } else toast.error(r.error ?? 'Не удалось закрыть карту')
    }
    return (
      <Dialog
        open
        onClose={back}
        title="Закрыть карту?"
        description={`«${card.name}» · •••• ${card.last4}`}
        footer={
          <>
            <Button variant="secondary" block onClick={back}>
              Отмена
            </Button>
            <Button variant="danger" block onClick={submit}>
              Закрыть карту
            </Button>
          </>
        }
      >
        <p className="text-[15px] text-ink-2">
          Карта будет закрыта без возможности восстановления. Остаток{' '}
          <b className="text-ink">{formatUsd(card.balance)}</b> вернётся на баланс счета, регулярные
          платежи по этой карте будут приостановлены.
        </p>
      </Dialog>
    )
  }

  /* -------------------------------- detail -------------------------------- */
  return (
    <Dialog open onClose={onClose} title="Карта" className="sm:max-w-[560px]!">
      <div className="flex flex-col gap-5 pb-2">
        <div className="mx-auto w-full max-w-[340px]">
          <BusinessCardFace
            design={card.design}
            label={company.name}
            last4={card.last4}
            frozen={card.status === 'frozen'}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-ink-3">Баланс карты</div>
            <Money value={card.balance} className="text-[28px] font-bold leading-tight" />
          </div>
          <CardStatusChip status={card.status} />
        </div>

        {!closed && (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => goto('requisites')}>
              <Eye size={16} /> Показать реквизиты
            </Button>
            <Button variant="secondary" onClick={() => goto('topup')} disabled={card.status === 'closed'}>
              <Wallet size={16} /> Пополнить карту
            </Button>
            <Button variant="secondary" onClick={toggleFreeze}>
              {card.status === 'frozen' ? <Sun size={16} /> : <Snowflake size={16} />}
              {card.status === 'frozen' ? 'Разморозить' : 'Заморозить'}
            </Button>
            <Button variant="secondary" onClick={() => goto('withdraw')}>
              <ArrowDownToLine size={16} /> Вывести на баланс
            </Button>
            <Button variant="danger" className="col-span-2" onClick={() => goto('close')}>
              <XCircle size={16} /> Закрыть карту
            </Button>
          </div>
        )}

        <section>
          <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-ink-3">Детали</h3>
          <div className="divide-y divide-[var(--line-soft)]">
            <div className="py-2.5">
              <Field
                label="Название карты"
                value={name}
                disabled={closed}
                onChange={(e) => setName(e.target.value)}
                onBlur={saveName}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </div>
            <InfoRow label="Сотрудник">
              <span className="inline-flex items-center gap-2">
                {member && <Avatar name={member.name} size={24} />}
                {member?.name ?? '—'}
              </span>
            </InfoRow>
            <InfoRow label="Начальная сумма">
              <Money value={initialAmount} />
            </InfoRow>
            <InfoRow label="Дата создания">{formatDate(card.createdAt, 'long')}</InfoRow>
          </div>
        </section>

        <section>
          <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-ink-3">Коды</h3>
          <p className="rounded-control bg-fill-soft px-4 py-3 text-sm text-ink-3">Кодов пока нет</p>
        </section>

        <section>
          <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-ink-3">
            Лимиты провайдера
          </h3>
          <p className="rounded-control bg-fill-soft px-4 py-3 text-sm text-ink-3">Не указан</p>
        </section>
      </div>
    </Dialog>
  )
}
