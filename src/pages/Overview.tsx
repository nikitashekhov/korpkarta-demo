import { ArrowRight, CreditCard, FileText, Receipt, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BusinessCardFace } from '@/components/BusinessCardFace'
import { IntroTour, tourSeenKey } from '@/components/overview/IntroTour'
import { SubscriptionsSection } from '@/components/overview/SubscriptionsSection'
import { PageTitle } from '@/components/shell/PageTitle'
import { Button, Money } from '@/components/ui'
import { formatDate, formatFx, plural } from '@/lib/format'
import {
  selectCardsTotal,
  selectOpenCards,
  selectTotalBalance,
  useDemoStore,
} from '@/store/demoStore'

/** Transforms for the card fan, indexed by [cardCount - 1][position] (back → front). */
const FAN: Array<Array<{ x: number; y: number; r: number }>> = [
  [{ x: 18, y: 18, r: -4 }],
  [
    { x: 0, y: 34, r: -9 },
    { x: 44, y: 6, r: 3 },
  ],
  [
    { x: 0, y: 42, r: -11 },
    { x: 30, y: 22, r: -3 },
    { x: 62, y: 0, r: 5 },
  ],
]

function StatLink({
  to,
  icon: Icon,
  label,
  value,
  hint,
}: {
  to: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
  label: string
  value: number
  hint: ReactNode
}) {
  return (
    <Link
      to={to}
      className="panel group flex items-center gap-4 p-5 transition-transform duration-150 hover:-translate-y-0.5"
    >
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-tint-soft text-tint">
        <Icon size={22} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-ink-3">{label}</span>
        <span className="mt-0.5 flex items-baseline gap-2">
          <span className="tabular text-[26px] font-bold leading-none tracking-tight">{value}</span>
        </span>
        <span className="mt-1 block truncate text-[13px] text-ink-2">{hint}</span>
      </span>
      <ArrowRight
        size={18}
        className="shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-2"
      />
    </Link>
  )
}

export default function Overview() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const company = useDemoStore((s) => s.company)
  const fx = useDemoStore((s) => s.fx)
  const freeUsd = useDemoStore((s) => s.freeUsd)
  const cards = useDemoStore((s) => s.cards)
  const members = useDemoStore((s) => s.members)
  const invoices = useDemoStore((s) => s.invoices)
  const currentUserId = useDemoStore((s) => s.currentUserId)

  const slice = useMemo(() => ({ cards, freeUsd }), [cards, freeUsd])
  const total = selectTotalBalance(slice)
  const onCards = selectCardsTotal(slice)
  const cardsPct = total > 0 ? Math.round((onCards / total) * 100) : 0

  const openCards = useMemo(() => selectOpenCards({ cards }), [cards])
  const fanCards = openCards.slice(0, 3)
  const fan = FAN[Math.max(0, fanCards.length - 1)]

  const pendingInvites = members.filter((m) => m.status === 'invited').length
  const pendingInvoices = invoices.filter((i) => i.status === 'pending').length

  /* ------------------------------ intro tour ------------------------------ */
  const seenKey = tourSeenKey(currentUserId)
  const [tourOpen, setTourOpen] = useState(false)
  useEffect(() => {
    let seen = false
    try {
      seen = localStorage.getItem(seenKey) === '1'
    } catch {
      /* ignore */
    }
    if (searchParams.get('tour') === '1' || !seen) setTourOpen(true)
    // Decide once on mount.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const closeTour = () => {
    setTourOpen(false)
    try {
      localStorage.setItem(seenKey, '1')
    } catch {
      /* ignore */
    }
    if (searchParams.has('tour')) {
      const next = new URLSearchParams(searchParams)
      next.delete('tour')
      setSearchParams(next, { replace: true })
    }
  }

  return (
    <>
      <PageTitle>Обзор</PageTitle>

      {/* Hero: company balance */}
      <section
        className="panel relative grid items-center gap-8 overflow-hidden p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px]"
        aria-label="Баланс компании"
      >
        <div data-tour="balance" className="min-w-0 rounded-[20px]">
          <div className="text-[14px] font-medium text-ink-2">Баланс компании</div>
          <div className="mt-1 text-[44px] font-bold leading-none tracking-tight sm:text-[52px]">
            <Money value={total} />
          </div>

          <div
            className="mt-6 flex h-2.5 w-full max-w-[520px] overflow-hidden rounded-full bg-fill"
            role="img"
            aria-label={`На картах ${cardsPct}%, свободно ${100 - cardsPct}%`}
          >
            <div
              className="h-full bg-tint transition-[width] duration-500"
              style={{ width: `${total > 0 ? (onCards / total) * 100 : 0}%` }}
            />
            <div
              className="h-full bg-success transition-[width] duration-500"
              style={{ width: `${total > 0 ? (freeUsd / total) * 100 : 0}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[14px]">
            <div className="flex items-center gap-2">
              <i className="h-2.5 w-2.5 rounded-full bg-tint" />
              <span className="text-ink-2">На картах</span>
              <b className="font-semibold">
                <Money value={onCards} />
              </b>
            </div>
            <div className="flex items-center gap-2">
              <i className="h-2.5 w-2.5 rounded-full bg-success" />
              <span className="text-ink-2">Свободно</span>
              <b className="font-semibold">
                <Money value={freeUsd} />
              </b>
            </div>
          </div>

          <p className="mt-5 text-[13px] text-ink-3">
            Расчетный курс: {formatFx(fx)} ₽ за 1 $ (на {formatDate(new Date(), 'long')})
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button data-tour="invoice" onClick={() => navigate('/account')}>
              <FileText size={18} />
              Выставить счет
            </Button>
            <Button
              data-tour="issue-card"
              variant="secondary"
              onClick={() => navigate('/cards?issue=1')}
            >
              <CreditCard size={18} />
              Выпустить карту
            </Button>
          </div>
        </div>

        {/* Card fan */}
        <div
          data-tour="cards-fan"
          className="relative mx-auto hidden h-[230px] w-full max-w-[340px] rounded-[20px] sm:block"
        >
          {fanCards.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-[18px] border border-dashed border-[var(--line)] px-6 text-center text-[14px] text-ink-3">
              Выпустите первую карту для сотрудника
            </div>
          ) : (
            fanCards.map((card, i) => {
              const t = fan[i]
              return (
                <div
                  key={card.id}
                  className="absolute w-[240px] transition-transform duration-300 hover:-translate-y-1"
                  style={{
                    left: t.x,
                    top: t.y,
                    zIndex: i + 1,
                    transform: `rotate(${t.r}deg)`,
                  }}
                >
                  <BusinessCardFace
                    design={card.design}
                    label={company.name}
                    last4={card.last4}
                    frozen={card.status === 'frozen'}
                  />
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* Stats strip */}
      <section data-tour="stats" className="mt-3 grid gap-3 rounded-[26px] md:grid-cols-3">
        <StatLink
          to="/employees"
          icon={Users}
          label="Сотрудники"
          value={members.length}
          hint={
            pendingInvites === 0
              ? 'все приглашения приняты'
              : `${pendingInvites} ${plural(pendingInvites, [
                  'приглашение ожидает',
                  'приглашения ожидают',
                  'приглашений ожидают',
                ])} ответа`
          }
        />
        <StatLink
          to="/cards"
          icon={CreditCard}
          label="Карты"
          value={openCards.length}
          hint="выпущены и закреплены за сотрудниками"
        />
        <StatLink
          to="/account"
          icon={Receipt}
          label="Счета"
          value={pendingInvoices}
          hint={
            pendingInvoices === 0
              ? 'нет неоплаченных счетов'
              : `${plural(pendingInvoices, ['счет ожидает', 'счета ожидают', 'счетов ожидают'])} оплаты`
          }
        />
      </section>

      <SubscriptionsSection />

      {tourOpen && <IntroTour onClose={closeTour} />}
    </>
  )
}
