import type { Recurring, RecurringService, Transaction } from '@/types'

const MS_DAY = 24 * 3_600_000
const round2 = (n: number) => Math.round(n * 100) / 100

/** Merchant keywords used to match purchase transactions to recurring services. */
const SERVICE_KEYWORDS: Record<RecurringService, string[]> = {
  canva: ['canva'],
  chatgpt: ['chatgpt', 'openai'],
  figma: ['figma'],
  github: ['github'],
  aws: ['amazon web services', 'aws'],
  claude: ['claude', 'anthropic'],
  google_workspace: ['google workspace'],
  zoom: ['zoom'],
  notion: ['notion'],
}

export const SERVICE_COLORS: Record<RecurringService, string> = {
  canva: '#00c4cc',
  chatgpt: '#10a37f',
  figma: '#a259ff',
  github: '#24292f',
  aws: '#ff9900',
  claude: '#d97757',
  google_workspace: '#4285f4',
  zoom: '#2d8cff',
  notion: '#3f3f46',
}

/** Monthly-equivalent amount of a subscription. */
export function monthlyAmount(r: Recurring): number {
  return r.period === 'yearly' ? r.amount / 12 : r.amount
}

export function activeRecurring(recurring: Recurring[]): Recurring[] {
  return recurring.filter((r) => r.status === 'active')
}

export function monthlyTotal(recurring: Recurring[]): number {
  return round2(activeRecurring(recurring).reduce((sum, r) => sum + monthlyAmount(r), 0))
}

function matchesRecurring(tx: Transaction, recurring: Recurring[]): boolean {
  if (tx.type !== 'purchase' || tx.status !== 'completed') return false
  const name = (tx.merchant ?? tx.title).toLowerCase()
  return recurring.some((r) => SERVICE_KEYWORDS[r.service].some((kw) => name.includes(kw)))
}

const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth()

/** Upcoming charges within `days` days, sorted by date. */
export function upcomingCharges(
  recurring: Recurring[],
  now: Date,
  days = 30,
): Array<Recurring & { inDays: number }> {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return activeRecurring(recurring)
    .map((r) => ({
      ...r,
      inDays: Math.round((new Date(r.nextChargeAt).getTime() - start) / MS_DAY),
    }))
    .filter((r) => r.inDays >= 0 && r.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays)
}

export interface SubscriptionSpend {
  /** Spend for a month, `offset` months back from the current one (0 = this month). */
  monthSpend: (offset: number) => number
  /** Month spend vs the previous month, in percent; null when there is no basis. */
  deltaPct: number | null
}

/**
 * Builds a month-by-month subscription spend lookup.
 * Months fully covered by the transaction history use real purchases; older
 * months (the demo only keeps ~30 days of history) are estimated from the
 * current recurring plan so the chart stays meaningful.
 */
export function buildSubscriptionSpend(
  transactions: Transaction[],
  recurring: Recurring[],
  now: Date = new Date(),
): SubscriptionSpend {
  const nowKey = monthIndex(now)
  const byMonth = new Map<number, number>()
  let earliest = Infinity
  for (const tx of transactions) {
    const t = new Date(tx.createdAt).getTime()
    if (t < earliest) earliest = t
    if (!matchesRecurring(tx, recurring)) continue
    const key = monthIndex(new Date(t))
    byMonth.set(key, round2((byMonth.get(key) ?? 0) + Math.abs(tx.amount)))
  }

  const base = monthlyTotal(recurring)

  const monthSpend = (offset: number): number => {
    const key = nowKey - offset
    const monthStart = new Date(Math.floor(key / 12), key % 12, 1).getTime()
    if (offset === 0 || monthStart >= earliest) return byMonth.get(key) ?? 0
    // Demo estimate: subscriptions grew gradually, with a deterministic wobble.
    const growth = Math.max(0.3, 1 - 0.04 * offset)
    const wobble = 0.9 + ((key * 37) % 21) / 100
    return round2(base * growth * wobble)
  }

  const prev = monthSpend(1)
  const deltaPct = prev > 0 ? Math.round(((monthSpend(0) - prev) / prev) * 100) : null

  return { monthSpend, deltaPct }
}

const MONTHS_SHORT = [
  'янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
]

export function monthLabel(now: Date, offset: number): string {
  const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
  return MONTHS_SHORT[d.getMonth()]
}
