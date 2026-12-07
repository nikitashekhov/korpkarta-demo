export type MemberRole = 'owner' | 'admin' | 'employee'
/** provisioned = created by admin, has not signed in to the app yet */
export type MemberStatus = 'active' | 'invited' | 'provisioned' | 'disabled'

export interface Member {
  id: string
  name: string
  email: string
  phone?: string
  /** Latin transliteration used for the card holder name */
  latinName: string
  job?: string
  department?: string
  telegram?: string
  role: MemberRole
  status: MemberStatus
  /** Monthly spending limit in USD; null = no limit */
  monthlyLimit: number | null
  /** Daily spending limit in USD; null/undefined = no limit */
  dailyLimit?: number | null
  /** Total spending limit in USD; null/undefined = no limit */
  totalLimit?: number | null
  /** SBP (fast payments system) enabled */
  sbpEnabled?: boolean
  /** Spent this month in USD */
  monthlySpent: number
  createdAt: string
  lastActiveAt: string | null
}

export type CardDesign =
  | 'business_bordeaux'
  | 'business_midnight'
  | 'business_obsidian'
  | 'business_titanium'
  | 'business_graphite'
  | 'business_ocean'

export type CardStatus = 'active' | 'frozen' | 'closed'

export interface Card {
  id: string
  name: string
  last4: string
  design: CardDesign
  /** Free-form company label printed on the card */
  company?: string
  /** Card purpose, e.g. «Подписки» */
  purpose?: string
  /** Balance in USD */
  balance: number
  status: CardStatus
  memberId: string
  createdAt: string
}

export type TransactionType =
  | 'purchase'
  | 'topup'
  | 'withdraw'
  | 'issue'
  | 'invoice'
  | 'refund'
  | 'fee'

export type TransactionStatus = 'completed' | 'pending' | 'declined'

export interface Transaction {
  id: string
  type: TransactionType
  status: TransactionStatus
  /** Signed amount in USD (negative = money out of the card / account) */
  amount: number
  title: string
  merchant?: string
  cardId: string | null
  memberId: string | null
  createdAt: string
}

export type InvoiceStatus = 'pending' | 'paid' | 'cancelled'

export interface Invoice {
  id: string
  number: string
  amountRub: number
  amountUsd: number
  fx: number
  status: InvoiceStatus
  createdAt: string
  paidAt: string | null
}

export type RecurringService =
  | 'canva'
  | 'chatgpt'
  | 'figma'
  | 'github'
  | 'aws'
  | 'claude'
  | 'google_workspace'
  | 'zoom'
  | 'notion'

export interface Recurring {
  id: string
  service: RecurringService
  title: string
  amount: number
  period: 'monthly' | 'yearly'
  cardId: string
  nextChargeAt: string
  status: 'active' | 'paused'
}

export interface SupportMessage {
  id: string
  from: 'user' | 'agent'
  text: string
  createdAt: string
}

export type ClaudeAccountStatus = 'pending' | 'issued' | 'banned' | 'cancelled'
export type ClaudeSupplierStatus = 'new' | 'processing' | 'issued' | 'error'

/** Issued / in-progress Claude account for the company (payment_info.claude_accounts). */
export interface ClaudeAccount {
  id: string
  code: string
  ref: string
  plan: 'pro' | 'max5'
  status: ClaudeAccountStatus
  sku: string
  kind: 'new' | 'renew'
  months: 1 | 3 | 6 | 12
  title: string
  priceUsdt: number
  supplierOrderId: number | null
  supplierStatus: ClaudeSupplierStatus
  /** Member this account is assigned to (optional in demo). */
  memberId: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
  /** Demo credentials shown after issue. */
  login?: string
  password?: string
  proxy?: string
}

export interface CompanyInfo {
  name: string
  inn: string
}

export interface DemoState {
  version: 1
  company: CompanyInfo
  /** Free (non-card) USD balance */
  freeUsd: number
  /** RUB per 1 USD */
  fx: number
  currentUserId: string
  members: Member[]
  cards: Card[]
  transactions: Transaction[]
  invoices: Invoice[]
  recurring: Recurring[]
  support: SupportMessage[]
  claudeAccounts: ClaudeAccount[]
  seq: number
}

export interface Session {
  userId: string
  startedAt: string
}

export interface ActionResult {
  ok: boolean
  error?: string
}
