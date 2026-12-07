import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createSeedState, DEMO_OWNER_ID } from '@/data/seed'
import { transliterateRuToLat } from '@/lib/format'
import type {
  ActionResult,
  Card,
  CardDesign,
  DemoState,
  Invoice,
  Member,
  MemberRole,
  Session,
  Transaction,
} from '@/types'

export const DEMO_STORAGE_KEY = 'korpkarta-business.demo.v1'
export const SESSION_STORAGE_KEY = 'korpkarta-business.session'

/** Demo invoices are "paid" automatically after this delay. */
export const INVOICE_AUTO_CREDIT_MS = 5000
const SUPPORT_REPLY_MS = 1400

/* ------------------------------ session helpers ------------------------------ */

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    return parsed?.userId ? parsed : null
  } catch {
    return null
  }
}

function writeSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/* --------------------------------- types ------------------------------------ */

export interface InviteMemberInput {
  email: string
  role?: MemberRole
  monthlyLimit?: number | null
  dailyLimit?: number | null
  totalLimit?: number | null
  sbpEnabled?: boolean
  name?: string
  job?: string
  department?: string
  telegram?: string
  /** Demo shortcut: mark the invitee as active immediately instead of «invited». */
  activate?: boolean
}

export interface CreateMemberInput {
  name: string
  email: string
  phone?: string
  role?: MemberRole
  monthlyLimit?: number | null
}

export type MemberSettingsPatch = Partial<
  Pick<Member, 'sbpEnabled' | 'dailyLimit' | 'monthlyLimit' | 'totalLimit'>
>

export interface IssueCardInput {
  memberId: string
  name: string
  design?: CardDesign
  company?: string
  purpose?: string
  initialTopup?: number
}

export interface DemoActions {
  session: Session | null
  ensureSession: () => void
  /** Starts a session as the given member (defaults to the demo owner). */
  login: (userId?: string) => void
  logout: () => void

  resetDemo: () => void
  nextSeq: () => number

  inviteMember: (input: InviteMemberInput) => ActionResult & { member?: Member }
  createMember: (input: CreateMemberInput) => ActionResult & { member?: Member }
  updateMember: (
    id: string,
    patch: Partial<
      Pick<Member, 'name' | 'email' | 'phone' | 'role' | 'job' | 'department' | 'telegram'>
    >,
  ) => ActionResult
  disableMember: (id: string) => ActionResult
  enableMember: (id: string) => ActionResult
  deleteMember: (id: string) => ActionResult
  updateMemberLimits: (id: string, monthlyLimit: number | null) => ActionResult
  /** Updates SBP flag and daily / monthly / total limits of a member. */
  updateMemberSettings: (id: string, patch: MemberSettingsPatch) => ActionResult

  issueCard: (input: IssueCardInput) => ActionResult & { card?: Card }
  topupCard: (cardId: string, amount: number) => ActionResult
  withdrawCard: (cardId: string, amount: number) => ActionResult
  freezeCard: (cardId: string) => ActionResult
  unfreezeCard: (cardId: string) => ActionResult
  renameCard: (cardId: string, name: string) => ActionResult
  closeCard: (cardId: string) => ActionResult

  createInvoice: (amountRub: number) => ActionResult & { invoice?: Invoice }
  cancelInvoice: (id: string) => ActionResult
  /** Marks a pending invoice as paid and credits the free balance (demo auto-credit). */
  creditInvoice: (id: string) => void

  addSupportMessage: (text: string) => void
}

export type DemoStore = DemoState & DemoActions

const ok = (): ActionResult => ({ ok: true })
const fail = (error: string): ActionResult => ({ ok: false, error })
const round2 = (n: number) => Math.round(n * 100) / 100

const SUPPORT_REPLIES = [
  'Спасибо за сообщение! Это демо-кабинет, поэтому ответ автоматический. В боевом кабинете вам ответит оператор в течение нескольких минут.',
  'Приняли ваш вопрос. В демо мы не обрабатываем обращения, но в реальном кабинете поддержка отвечает ежедневно с 9:00 до 21:00 по Москве.',
]

/* --------------------------------- store ------------------------------------ */

export const useDemoStore = create<DemoStore>()(
  persist(
    (set, get) => {
      const seedInitial = createSeedState()

      const take = (): number => {
        const n = get().seq + 1
        set({ seq: n })
        return n
      }

      const makeTx = (
        partial: Pick<Transaction, 'type' | 'amount' | 'title'> &
          Partial<Omit<Transaction, 'type' | 'amount' | 'title'>>,
      ): Transaction => ({
        id: `tx-${take()}`,
        status: 'completed',
        cardId: null,
        memberId: null,
        createdAt: new Date().toISOString(),
        ...partial,
      })

      const findCard = (id: string) => get().cards.find((c) => c.id === id)
      const findMember = (id: string) => get().members.find((m) => m.id === id)

      const patchCard = (id: string, patch: Partial<Card>) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
      const patchMember = (id: string, patch: Partial<Member>) =>
        set((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) }))

      const creditInvoice = (id: string) => {
        const inv = get().invoices.find((i) => i.id === id)
        if (!inv || inv.status !== 'pending') return
        const tx = makeTx({
          type: 'invoice',
          amount: inv.amountUsd,
          title: `Пополнение по счету №${inv.number}`,
          memberId: get().currentUserId,
        })
        set((s) => ({
          freeUsd: round2(s.freeUsd + inv.amountUsd),
          invoices: s.invoices.map((i) =>
            i.id === id ? { ...i, status: 'paid', paidAt: new Date().toISOString() } : i,
          ),
          transactions: [tx, ...s.transactions],
        }))
      }

      const scheduleCredit = (id: string, delay = INVOICE_AUTO_CREDIT_MS) => {
        setTimeout(() => creditInvoice(id), delay)
      }

      return {
        ...seedInitial,
        session: readSession(),

        /* ----------------------------- session ----------------------------- */
        ensureSession: () => {
          if (get().session) return
          const session = { userId: DEMO_OWNER_ID, startedAt: new Date().toISOString() }
          writeSession(session)
          set({ session, currentUserId: DEMO_OWNER_ID })
        },
        login: (userId) => {
          const id =
            userId && get().members.some((m) => m.id === userId) ? userId : DEMO_OWNER_ID
          const session = { userId: id, startedAt: new Date().toISOString() }
          writeSession(session)
          set({ session, currentUserId: id })
        },
        logout: () => {
          writeSession(null)
          set({ session: null })
        },

        /* ------------------------------ misc ------------------------------- */
        resetDemo: () => {
          const fresh = createSeedState()
          set({ ...fresh })
        },
        nextSeq: take,

        /* ----------------------------- members ----------------------------- */
        inviteMember: ({
          email,
          role = 'employee',
          monthlyLimit = null,
          dailyLimit = null,
          totalLimit = null,
          sbpEnabled = false,
          name,
          job,
          department,
          telegram,
          activate = false,
        }) => {
          const trimmed = email.trim().toLowerCase()
          if (!/^\S+@\S+\.\S+$/.test(trimmed)) return fail('Введите корректный email')
          if (get().members.some((m) => m.email.toLowerCase() === trimmed))
            return fail('Сотрудник с таким email уже есть')
          const displayName = name?.trim() || trimmed.split('@')[0]
          const member: Member = {
            id: `member-${take()}`,
            name: displayName,
            latinName: transliterateRuToLat(displayName),
            email: trimmed,
            job: job?.trim() || undefined,
            department: department?.trim() || undefined,
            telegram: telegram?.trim() || undefined,
            role,
            status: activate ? 'active' : 'invited',
            monthlyLimit,
            dailyLimit,
            totalLimit,
            sbpEnabled,
            monthlySpent: 0,
            createdAt: new Date().toISOString(),
            lastActiveAt: null,
          }
          set((s) => ({ members: [...s.members, member] }))
          return { ok: true, member }
        },
        createMember: ({ name, email, phone, role = 'employee', monthlyLimit = null }) => {
          const trimmedName = name.trim()
          const trimmedEmail = email.trim().toLowerCase()
          if (!trimmedName) return fail('Укажите имя сотрудника')
          if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) return fail('Введите корректный email')
          if (get().members.some((m) => m.email.toLowerCase() === trimmedEmail))
            return fail('Сотрудник с таким email уже есть')
          const member: Member = {
            id: `member-${take()}`,
            name: trimmedName,
            latinName: transliterateRuToLat(trimmedName),
            email: trimmedEmail,
            phone: phone?.trim() || undefined,
            role,
            status: 'provisioned',
            monthlyLimit,
            monthlySpent: 0,
            createdAt: new Date().toISOString(),
            lastActiveAt: null,
          }
          set((s) => ({ members: [...s.members, member] }))
          return { ok: true, member }
        },
        updateMember: (id, patch) => {
          const m = findMember(id)
          if (!m) return fail('Сотрудник не найден')
          const next: Partial<Member> = { ...patch }
          for (const key of ['job', 'department', 'telegram'] as const) {
            if (patch[key] !== undefined) next[key] = patch[key]?.trim() || undefined
          }
          if (patch.name !== undefined) {
            if (!patch.name.trim()) return fail('Укажите имя сотрудника')
            next.name = patch.name.trim()
            next.latinName = transliterateRuToLat(next.name)
          }
          patchMember(id, next)
          return ok()
        },
        disableMember: (id) => {
          const m = findMember(id)
          if (!m) return fail('Сотрудник не найден')
          if (m.role === 'owner') return fail('Нельзя отключить владельца')
          patchMember(id, { status: 'disabled' })
          set((s) => ({
            cards: s.cards.map((c) =>
              c.memberId === id && c.status === 'active' ? { ...c, status: 'frozen' } : c,
            ),
          }))
          return ok()
        },
        enableMember: (id) => {
          const m = findMember(id)
          if (!m) return fail('Сотрудник не найден')
          patchMember(id, { status: 'active' })
          return ok()
        },
        deleteMember: (id) => {
          const m = findMember(id)
          if (!m) return fail('Сотрудник не найден')
          if (m.role === 'owner') return fail('Нельзя удалить владельца')
          if (get().cards.some((c) => c.memberId === id && c.status !== 'closed'))
            return fail('Сначала закройте карты сотрудника')
          set((s) => ({ members: s.members.filter((x) => x.id !== id) }))
          return ok()
        },
        updateMemberLimits: (id, monthlyLimit) => {
          if (!findMember(id)) return fail('Сотрудник не найден')
          if (monthlyLimit !== null && (!Number.isFinite(monthlyLimit) || monthlyLimit < 0))
            return fail('Некорректный лимит')
          patchMember(id, { monthlyLimit })
          return ok()
        },
        updateMemberSettings: (id, patch) => {
          if (!findMember(id)) return fail('Сотрудник не найден')
          for (const key of ['dailyLimit', 'monthlyLimit', 'totalLimit'] as const) {
            const v = patch[key]
            if (v !== undefined && v !== null && (!Number.isFinite(v) || v < 0))
              return fail('Некорректный лимит')
          }
          patchMember(id, patch)
          return ok()
        },

        /* ------------------------------ cards ------------------------------ */
        issueCard: ({
          memberId,
          name,
          design = 'business_midnight',
          company,
          purpose,
          initialTopup = 0,
        }) => {
          const member = findMember(memberId)
          if (!member) return fail('Сотрудник не найден')
          if (member.status === 'disabled') return fail('Сотрудник отключён')
          const cardName = name.trim()
          if (!cardName) return fail('Укажите название карты')
          if (initialTopup < 0) return fail('Некорректная сумма')
          if (initialTopup > get().freeUsd) return fail('Недостаточно средств на счете')
          const seq = take()
          const last4 = String(1000 + ((seq * 7919 + 3571) % 9000))
          const card: Card = {
            id: `card-${seq}`,
            name: cardName,
            last4,
            design,
            company: company?.trim() || undefined,
            purpose: purpose?.trim() || undefined,
            balance: round2(initialTopup),
            status: 'active',
            memberId,
            createdAt: new Date().toISOString(),
          }
          const txs = [
            makeTx({
              type: 'issue',
              amount: 0,
              title: `Выпуск карты «${cardName}»`,
              cardId: card.id,
              memberId,
            }),
          ]
          if (initialTopup > 0)
            txs.unshift(
              makeTx({
                type: 'topup',
                amount: round2(initialTopup),
                title: `Пополнение карты «${cardName}»`,
                cardId: card.id,
                memberId,
              }),
            )
          set((s) => ({
            cards: [...s.cards, card],
            freeUsd: round2(s.freeUsd - initialTopup),
            transactions: [...txs, ...s.transactions],
          }))
          return { ok: true, card }
        },
        topupCard: (cardId, amount) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (card.status === 'closed') return fail('Карта закрыта')
          if (!(amount > 0)) return fail('Введите сумму больше нуля')
          if (amount > get().freeUsd) return fail('Недостаточно средств на счете')
          const tx = makeTx({
            type: 'topup',
            amount: round2(amount),
            title: `Пополнение карты «${card.name}»`,
            cardId,
            memberId: card.memberId,
          })
          set((s) => ({
            freeUsd: round2(s.freeUsd - amount),
            cards: s.cards.map((c) =>
              c.id === cardId ? { ...c, balance: round2(c.balance + amount) } : c,
            ),
            transactions: [tx, ...s.transactions],
          }))
          return ok()
        },
        withdrawCard: (cardId, amount) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (card.status === 'closed') return fail('Карта закрыта')
          if (!(amount > 0)) return fail('Введите сумму больше нуля')
          if (amount > card.balance) return fail('Недостаточно средств на карте')
          const tx = makeTx({
            type: 'withdraw',
            amount: -round2(amount),
            title: `Вывод с карты «${card.name}»`,
            cardId,
            memberId: card.memberId,
          })
          set((s) => ({
            freeUsd: round2(s.freeUsd + amount),
            cards: s.cards.map((c) =>
              c.id === cardId ? { ...c, balance: round2(c.balance - amount) } : c,
            ),
            transactions: [tx, ...s.transactions],
          }))
          return ok()
        },
        freezeCard: (cardId) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (card.status !== 'active') return fail('Карту нельзя заморозить')
          patchCard(cardId, { status: 'frozen' })
          return ok()
        },
        unfreezeCard: (cardId) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (card.status !== 'frozen') return fail('Карта не заморожена')
          patchCard(cardId, { status: 'active' })
          return ok()
        },
        renameCard: (cardId, name) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (!name.trim()) return fail('Укажите название карты')
          patchCard(cardId, { name: name.trim() })
          return ok()
        },
        closeCard: (cardId) => {
          const card = findCard(cardId)
          if (!card) return fail('Карта не найдена')
          if (card.status === 'closed') return fail('Карта уже закрыта')
          const returned = card.balance
          const txs: Transaction[] = []
          if (returned > 0)
            txs.push(
              makeTx({
                type: 'withdraw',
                amount: -returned,
                title: `Закрытие карты «${card.name}»: остаток возвращён на счет`,
                cardId,
                memberId: card.memberId,
              }),
            )
          set((s) => ({
            freeUsd: round2(s.freeUsd + returned),
            cards: s.cards.map((c) =>
              c.id === cardId ? { ...c, status: 'closed', balance: 0 } : c,
            ),
            recurring: s.recurring.map((r) =>
              r.cardId === cardId ? { ...r, status: 'paused' } : r,
            ),
            transactions: [...txs, ...s.transactions],
          }))
          return ok()
        },

        /* ----------------------------- invoices ---------------------------- */
        createInvoice: (amountRub) => {
          if (!Number.isFinite(amountRub) || amountRub <= 0) return fail('Введите сумму счета')
          const { fx } = get()
          const seq = take()
          const invoice: Invoice = {
            id: `inv-${seq}`,
            number: `${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`,
            amountRub: round2(amountRub),
            amountUsd: round2(amountRub / fx),
            fx,
            status: 'pending',
            createdAt: new Date().toISOString(),
            paidAt: null,
          }
          set((s) => ({ invoices: [invoice, ...s.invoices] }))
          scheduleCredit(invoice.id)
          return { ok: true, invoice }
        },
        creditInvoice,
        cancelInvoice: (id) => {
          const inv = get().invoices.find((i) => i.id === id)
          if (!inv) return fail('Счет не найден')
          if (inv.status !== 'pending') return fail('Счет уже нельзя отменить')
          set((s) => ({
            invoices: s.invoices.map((i) => (i.id === id ? { ...i, status: 'cancelled' } : i)),
          }))
          return ok()
        },

        /* ------------------------------ support ---------------------------- */
        addSupportMessage: (text) => {
          const trimmed = text.trim()
          if (!trimmed) return
          const userMsg = {
            id: `msg-${take()}`,
            from: 'user' as const,
            text: trimmed,
            createdAt: new Date().toISOString(),
          }
          set((s) => ({ support: [...s.support, userMsg] }))
          setTimeout(() => {
            const n = take()
            set((s) => ({
              support: [
                ...s.support,
                {
                  id: `msg-${n}`,
                  from: 'agent' as const,
                  text: SUPPORT_REPLIES[n % SUPPORT_REPLIES.length],
                  createdAt: new Date().toISOString(),
                },
              ],
            }))
          }, SUPPORT_REPLY_MS)
        },
      }
    },
    {
      name: DEMO_STORAGE_KEY,
      version: 1,
      partialize: (s): DemoState => ({
        version: s.version,
        company: s.company,
        freeUsd: s.freeUsd,
        fx: s.fx,
        currentUserId: s.currentUserId,
        members: s.members,
        cards: s.cards,
        transactions: s.transactions,
        invoices: s.invoices,
        recurring: s.recurring,
        support: s.support,
        seq: s.seq,
      }),
      onRehydrateStorage: () => (state) => {
        // Resume auto-credit for invoices left pending across page reloads.
        if (!state) return
        state.invoices
          .filter((i) => i.status === 'pending')
          .forEach((i) => {
            const elapsed = Date.now() - new Date(i.createdAt).getTime()
            const delay = Math.max(0, INVOICE_AUTO_CREDIT_MS - elapsed)
            setTimeout(() => state.creditInvoice(i.id), delay)
          })
      },
    },
  ),
)

/* -------------------------------- selectors --------------------------------- */

type BalanceSlice = Pick<DemoState, 'cards' | 'freeUsd'>

export const selectCardsTotal = (s: BalanceSlice): number =>
  round2(s.cards.filter((c) => c.status !== 'closed').reduce((sum, c) => sum + c.balance, 0))

export const selectFreeUsd = (s: BalanceSlice): number => s.freeUsd

export const selectTotalBalance = (s: BalanceSlice): number =>
  round2(selectCardsTotal(s) + s.freeUsd)

export const selectCurrentMember = (s: Pick<DemoState, 'members' | 'currentUserId'>) =>
  s.members.find((m) => m.id === s.currentUserId) ?? s.members[0]

export const selectOpenCards = (s: Pick<DemoState, 'cards'>) =>
  s.cards.filter((c) => c.status !== 'closed')
