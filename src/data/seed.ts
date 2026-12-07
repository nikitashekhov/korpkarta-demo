import type {
  Card,
  ClaudeAccount,
  DemoState,
  Invoice,
  Member,
  Recurring,
  SupportMessage,
  Transaction,
  TransactionType,
} from '@/types'

export const COMPANY_NAME = 'Демо Компания'
export const COMPANY_INN = '7700000000'
export const FREE_USD = 3920.65
export const FX_RATE = 92.4
export const DEMO_OWNER_ID = 'demo-owner'

export const CARD_IDS = {
  marketing: 'demo-card-marketing',
  dev: 'demo-card-dev',
  office: 'demo-card-office',
} as const

const MS_HOUR = 3_600_000
const MS_DAY = 24 * MS_HOUR

function ago(now: number, days: number, hours = 0): string {
  return new Date(now - days * MS_DAY - hours * MS_HOUR).toISOString()
}

type TxTemplate = [
  daysAgo: number,
  hoursAgo: number,
  type: TransactionType,
  card: keyof typeof CARD_IDS | null,
  amount: number,
  title: string,
]

const TX_TEMPLATES: TxTemplate[] = [
  [0, 3, 'purchase', 'dev', -20, 'ChatGPT Plus'],
  [0, 9, 'purchase', 'marketing', -42.3, 'Meta Ads'],
  [1, 2, 'purchase', 'office', -14.4, 'Google Workspace'],
  [1, 7, 'purchase', 'dev', -4, 'GitHub'],
  [1, 12, 'topup', 'marketing', 250, 'Пополнение карты «Маркетинг»'],
  [2, 5, 'purchase', 'marketing', -15, 'Canva'],
  [2, 10, 'purchase', 'dev', -38.52, 'Amazon Web Services'],
  [3, 4, 'purchase', 'office', -15.99, 'Zoom'],
  [3, 8, 'purchase', 'marketing', -67.8, 'Google Ads'],
  [4, 1, 'purchase', 'dev', -20, 'Claude Pro'],
  [4, 6, 'purchase', 'office', -10, 'Notion'],
  [5, 3, 'invoice', null, 1082.1, 'Пополнение по счету №2026-0014'],
  [5, 11, 'purchase', 'dev', -15, 'Figma'],
  [6, 2, 'topup', 'dev', 600, 'Пополнение карты «Разработка»'],
  [6, 9, 'purchase', 'marketing', -23.45, 'Tilda'],
  [7, 5, 'purchase', 'office', -31.2, 'Яндекс Go'],
  [8, 4, 'purchase', 'dev', -89, 'DigitalOcean'],
  [8, 10, 'withdraw', 'office', -50, 'Вывод с карты «Офис»'],
  [9, 6, 'purchase', 'marketing', -54.9, 'Meta Ads'],
  [10, 2, 'purchase', 'dev', -12.6, 'Cloudflare'],
  [11, 7, 'purchase', 'office', -22.75, 'Ozon'],
  [12, 3, 'issue', 'office', 0, 'Выпуск карты «Офис»'],
  [12, 5, 'topup', 'office', 150, 'Пополнение карты «Офис»'],
  [13, 8, 'purchase', 'marketing', -120, 'Google Ads'],
  [14, 1, 'purchase', 'dev', -99, 'JetBrains'],
  [15, 4, 'purchase', 'marketing', -9.99, 'Mailchimp'],
  [16, 6, 'refund', 'marketing', 15, 'Возврат: Canva'],
  [17, 2, 'purchase', 'office', -45.3, 'Wildberries'],
  [18, 9, 'purchase', 'dev', -26.4, 'Vercel'],
  [19, 5, 'invoice', null, 1500, 'Пополнение по счету №2026-0011'],
  [20, 3, 'purchase', 'marketing', -35.6, 'Meta Ads'],
  [22, 7, 'purchase', 'dev', -7.2, 'Sentry'],
  [23, 4, 'purchase', 'office', -18.9, 'Ozon'],
  [25, 6, 'topup', 'marketing', 400, 'Пополнение карты «Маркетинг»'],
  [26, 2, 'purchase', 'marketing', -61.5, 'Google Ads'],
  [27, 8, 'purchase', 'dev', -12, 'Linear'],
  [28, 5, 'fee', 'dev', -2.5, 'Комиссия за обслуживание'],
  [29, 1, 'purchase', 'office', -8.4, 'Dropbox'],
]

function buildTransactions(now: number, members: Record<string, string>): Transaction[] {
  const cardOwner: Record<keyof typeof CARD_IDS, string> = {
    marketing: members.anna,
    dev: members.dmitry,
    office: members.igor,
  }
  return TX_TEMPLATES.map(([d, h, type, card, amount, title], i) => ({
    id: `demo-tx-${String(i + 1).padStart(3, '0')}`,
    type,
    status: 'completed' as const,
    amount,
    title,
    merchant: type === 'purchase' || type === 'refund' ? title.replace('Возврат: ', '') : undefined,
    cardId: card ? CARD_IDS[card] : null,
    memberId: card ? cardOwner[card] : DEMO_OWNER_ID,
    createdAt: ago(now, d, h),
  }))
}

export function createSeedMembers(now: number): Member[] {
  return [
    {
      id: DEMO_OWNER_ID,
      job: 'Финансовый директор',
      department: 'Финансы',
      name: 'Елена Морозова',
      latinName: 'Elena Morozova',
      email: 'e.morozova@demo.com',
      phone: '+7 900 000-00-01',
      role: 'owner',
      status: 'active',
      monthlyLimit: null,
      monthlySpent: 0,
      createdAt: ago(now, 120),
      lastActiveAt: ago(now, 0, 0.1),
    },
    {
      id: 'demo-anna',
      job: 'Руководитель маркетинга',
      department: 'Маркетинг',
      name: 'Ольга Новикова',
      latinName: 'Olga Novikova',
      email: 'o.novikova@demo.com',
      phone: '+7 900 000-00-02',
      role: 'employee',
      status: 'active',
      monthlyLimit: 600,
      monthlySpent: 0,
      createdAt: ago(now, 90),
      lastActiveAt: ago(now, 0, 5),
    },
    {
      id: 'demo-dmitry',
      job: 'Технический директор',
      department: 'Разработка',
      name: 'Алексей Смирнов',
      latinName: 'Aleksei Smirnov',
      email: 'a.smirnov@demo.com',
      phone: '+7 900 000-00-03',
      role: 'employee',
      status: 'active',
      monthlyLimit: 1500,
      monthlySpent: 0,
      createdAt: ago(now, 75),
      lastActiveAt: ago(now, 1, 3),
    },
    {
      id: 'demo-igor',
      job: 'Офис-менеджер',
      department: 'Администрация',
      name: 'Павел Кузнецов',
      latinName: 'Pavel Kuznetsov',
      email: 'p.kuznetsov@demo.com',
      phone: '+7 900 000-00-04',
      role: 'admin',
      status: 'active',
      monthlyLimit: 300,
      monthlySpent: 0,
      createdAt: ago(now, 60),
      lastActiveAt: ago(now, 2, 1),
    },
  ]
}

export function createSeedCards(now: number): Card[] {
  return [
    {
      id: CARD_IDS.marketing,
      name: 'Маркетинг',
      last4: '4417',
      design: 'business_bordeaux',
      company: COMPANY_NAME,
      purpose: 'Подписки',
      balance: 312.4,
      status: 'active',
      memberId: 'demo-anna',
      createdAt: ago(now, 96),
    },
    {
      id: CARD_IDS.dev,
      name: 'Разработка',
      last4: '8052',
      design: 'business_midnight',
      company: COMPANY_NAME,
      purpose: 'Подписки',
      balance: 1184.75,
      status: 'active',
      memberId: 'demo-dmitry',
      createdAt: ago(now, 94),
    },
    {
      id: CARD_IDS.office,
      name: 'Офис',
      last4: '2296',
      design: 'business_obsidian',
      company: COMPANY_NAME,
      purpose: 'Подписки',
      balance: 86.1,
      status: 'active',
      memberId: 'demo-igor',
      createdAt: ago(now, 90),
    },
  ]
}

/** Next charge dates use day-of-month from the original demo. */
function nextOnDay(now: number, day: number): string {
  const d = new Date(now)
  const candidate = new Date(d.getFullYear(), d.getMonth(), day, 12, 0, 0)
  if (candidate.getTime() <= now) {
    candidate.setMonth(candidate.getMonth() + 1)
  }
  return candidate.toISOString()
}

export function createSeedRecurring(now: number): Recurring[] {
  const mk = (
    service: Recurring['service'],
    title: string,
    amount: number,
    card: keyof typeof CARD_IDS,
    day: number,
  ): Recurring => ({
    id: `demo-rec-${service}`,
    service,
    title,
    amount,
    period: 'monthly',
    cardId: CARD_IDS[card],
    nextChargeAt: nextOnDay(now, day),
    status: 'active',
  })
  return [
    mk('canva', 'Canva', 15, 'marketing', 3),
    mk('chatgpt', 'ChatGPT', 20, 'marketing', 9),
    mk('figma', 'Figma', 45, 'marketing', 17),
    mk('github', 'GitHub', 84, 'dev', 1),
    mk('aws', 'Amazon Web Services', 412.3, 'dev', 2),
    mk('claude', 'Claude', 150, 'dev', 12),
    mk('google_workspace', 'Google Workspace', 72, 'office', 5),
    mk('zoom', 'Zoom', 15.99, 'office', 21),
    mk('notion', 'Notion', 24, 'office', 25),
  ]
}

export function createSeedInvoices(now: number): Invoice[] {
  return [
    {
      id: 'demo-invoice-1',
      number: 'ТК-ДЕМО-0001',
      amountRub: 500_000,
      amountUsd: 5411.26,
      fx: FX_RATE,
      status: 'paid',
      createdAt: ago(now, 88),
      paidAt: ago(now, 86),
    },
    {
      id: 'demo-invoice-2',
      number: 'ТК-ДЕМО-0002',
      amountRub: 250_000,
      amountUsd: 2705.63,
      fx: FX_RATE,
      status: 'paid',
      createdAt: ago(now, 31),
      paidAt: ago(now, 29),
    },
  ]
}

export function createSeedSupport(_now: number): SupportMessage[] {
  return []
}

function makeCode(n: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  let x = n * 7919 + 42
  for (let i = 0; i < 8; i++) {
    out += alphabet[x % alphabet.length]
    x = Math.floor(x / alphabet.length) + (i + 1) * 97
    if (i === 3) out += '-'
  }
  return out
}

export function createSeedClaudeAccounts(now: number): ClaudeAccount[] {
  const expires = (days: number) => new Date(now + days * MS_DAY).toISOString()
  return [
    {
      id: 'demo-claude-1',
      code: 'K7QM-4XPT',
      ref: '132-1',
      plan: 'max5',
      status: 'issued',
      sku: 'max5-1m',
      kind: 'new',
      months: 1,
      title: 'Claude Max 5×',
      priceUsdt: 399,
      supplierOrderId: 132,
      supplierStatus: 'issued',
      memberId: 'demo-dmitry',
      expiresAt: expires(17),
      createdAt: ago(now, 14),
      updatedAt: ago(now, 13),
      login: 'demo.max5@virtualcards.store',
      password: 'Demo-Max5-Access',
      proxy: 'res.proxy.demo:10001:user:pass',
    },
    {
      id: 'demo-claude-2',
      code: makeCode(201),
      ref: '140-1',
      plan: 'pro',
      status: 'issued',
      sku: 'pro-1m',
      kind: 'new',
      months: 1,
      title: 'Claude Pro',
      priceUsdt: 299,
      supplierOrderId: 140,
      supplierStatus: 'issued',
      memberId: 'demo-anna',
      expiresAt: expires(68),
      createdAt: ago(now, 22),
      updatedAt: ago(now, 21),
      login: 'demo.pro@virtualcards.store',
      password: 'Demo-Pro-Access',
      proxy: 'res.proxy.demo:10002:user:pass',
    },
  ]
}

/** Builds a fresh demo state relative to the current moment. */
export function createSeedState(nowDate: Date = new Date()): DemoState {
  const now = nowDate.getTime()
  const members = createSeedMembers(now)
  return {
    version: 1,
    company: { name: COMPANY_NAME, inn: COMPANY_INN },
    freeUsd: FREE_USD,
    fx: FX_RATE,
    currentUserId: DEMO_OWNER_ID,
    members,
    cards: createSeedCards(now),
    transactions: buildTransactions(now, {
      anna: 'demo-anna',
      dmitry: 'demo-dmitry',
      igor: 'demo-igor',
    }),
    invoices: createSeedInvoices(now),
    recurring: createSeedRecurring(now),
    support: createSeedSupport(now),
    claudeAccounts: createSeedClaudeAccounts(now),
    seq: 100,
  }
}
