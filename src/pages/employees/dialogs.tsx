import clsx from 'clsx'
import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Button,
  Chip,
  Dialog,
  Field,
  Money,
  Select,
  Switch,
  useToast,
} from '@/components/ui'
import { formatUsd, maskCard } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'
import type { CardDesign, Member, MemberRole } from '@/types'
import {
  DESIGN_OPTIONS,
  PURPOSE_OPTIONS,
  ROLE_OPTIONS,
  limitToString,
  parseLimit,
} from './shared'

const EMAIL_RE = /^\S+@\S+\.\S+$/

/* --------------------------------- bits ------------------------------------- */

function SbpAndLimits({
  sbp,
  onSbp,
  daily,
  monthly,
  total,
  onDaily,
  onMonthly,
  onTotal,
  errors,
}: {
  sbp: boolean
  onSbp: (v: boolean) => void
  daily: string
  monthly: string
  total: string
  onDaily: (v: string) => void
  onMonthly: (v: string) => void
  onTotal: (v: string) => void
  errors?: { daily?: string; monthly?: string; total?: string }
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 rounded-control bg-fill-soft px-4 py-3">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold">Оплата по СБП</div>
          <div className="text-xs text-ink-3">Разрешить сотруднику платежи через СБП</div>
        </div>
        <Switch checked={sbp} onChange={onSbp} label="СБП" />
      </div>
      <Field
        label="Дневной лимит"
        prefix="$"
        inputMode="decimal"
        placeholder="Без лимита"
        value={daily}
        error={errors?.daily}
        onChange={(e) => onDaily(e.target.value)}
      />
      <Field
        label="Месячный лимит"
        prefix="$"
        inputMode="decimal"
        placeholder="Без лимита"
        value={monthly}
        error={errors?.monthly}
        onChange={(e) => onMonthly(e.target.value)}
      />
      <Field
        label="Общий лимит"
        prefix="$"
        inputMode="decimal"
        placeholder="Без лимита"
        value={total}
        error={errors?.total}
        onChange={(e) => onTotal(e.target.value)}
      />
    </div>
  )
}

export interface CardFormValue {
  name: string
  company: string
  purpose: string
  design: CardDesign
}

function CardFields({
  value,
  onChange,
  nameLabel = 'Название карты',
  nameError,
  nameHint,
}: {
  value: CardFormValue
  onChange: (v: CardFormValue) => void
  nameLabel?: string
  nameError?: string | null
  nameHint?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4">
      <Field
        label={nameLabel}
        value={value.name}
        error={nameError}
        hint={nameHint}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
      />
      <Field
        label="Название компании на карте"
        value={value.company}
        onChange={(e) => onChange({ ...value, company: e.target.value })}
      />
      <Select
        label="Назначение"
        value={value.purpose}
        options={PURPOSE_OPTIONS}
        onChange={(e) => onChange({ ...value, purpose: e.target.value })}
      />
      <div className="flex flex-col gap-1.5">
        <span className="px-1 text-[13px] font-medium text-ink-2">Дизайн карты</span>
        <div className="grid grid-cols-4 gap-2">
          {DESIGN_OPTIONS.map((d) => {
            const active = value.design === d.value
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...value, design: d.value })}
                className={clsx(
                  'flex flex-col items-center gap-1.5 rounded-control border p-2 text-xs font-medium transition',
                  active ? 'border-tint bg-tint-soft' : 'border-transparent bg-fill-soft hover:bg-fill',
                )}
              >
                <span
                  className="block h-9 w-full rounded-lg shadow-[0_2px_8px_rgb(0_0_0/0.25)]"
                  style={{ background: d.gradient }}
                />
                {d.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="text-xs font-semibold text-ink-3">
        Шаг {step} из {total}
      </span>
      <div className="ml-1 flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={clsx('h-1.5 w-8 rounded-full', i < step ? 'bg-tint' : 'bg-fill-strong')}
          />
        ))}
      </div>
    </div>
  )
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

/* ----------------------------- invite wizard -------------------------------- */

export function InviteDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const members = useDemoStore((s) => s.members)
  const companyName = useDemoStore((s) => s.company.name)
  const inviteMember = useDemoStore((s) => s.inviteMember)
  const issueCard = useDemoStore((s) => s.issueCard)

  const [mode, setMode] = useState<'manual' | 'file'>('manual')
  const [step, setStep] = useState(1)
  const [info, setInfo] = useState({
    name: '',
    email: '',
    job: '',
    department: '',
    role: 'employee' as MemberRole,
    telegram: '',
  })
  const [sbp, setSbp] = useState(false)
  const [limits, setLimits] = useState({ daily: '', monthly: '', total: '' })
  const [card, setCard] = useState<CardFormValue>({
    name: '',
    company: companyName,
    purpose: 'Другое',
    design: 'business_graphite',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateStep1 = (): boolean => {
    const e: Record<string, string> = {}
    if (!info.name.trim()) e.name = 'Укажите имя сотрудника'
    const email = info.email.trim().toLowerCase()
    if (!email) e.email = 'Укажите email'
    else if (!EMAIL_RE.test(email)) e.email = 'Введите корректный email'
    else if (members.some((m) => m.email.toLowerCase() === email))
      e.email = 'Сотрудник с таким email уже есть'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const parsedLimits = () => ({
    daily: parseLimit(limits.daily),
    monthly: parseLimit(limits.monthly),
    total: parseLimit(limits.total),
  })

  const validateStep2 = (): boolean => {
    const p = parsedLimits()
    const e: Record<string, string> = {}
    if (p.daily === undefined) e.daily = 'Введите число'
    if (p.monthly === undefined) e.monthly = 'Введите число'
    if (p.total === undefined) e.total = 'Введите число'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    if (step === 1 && !card.name) setCard((c) => ({ ...c, name: `Карта ${firstName(info.name)}` }))
    setErrors({})
    setStep((s) => s + 1)
  }

  const submit = () => {
    const p = parsedLimits()
    const res = inviteMember({
      name: info.name,
      email: info.email,
      job: info.job,
      department: info.department,
      telegram: info.telegram,
      role: info.role,
      sbpEnabled: sbp,
      dailyLimit: p.daily ?? null,
      monthlyLimit: p.monthly ?? null,
      totalLimit: p.total ?? null,
      activate: true,
    })
    if (!res.ok || !res.member) {
      toast.error(res.error ?? 'Не удалось пригласить сотрудника')
      setStep(1)
      setErrors({ email: res.error ?? '' })
      return
    }
    let cardNote = ''
    if (card.name.trim()) {
      const cardRes = issueCard({
        memberId: res.member.id,
        name: card.name,
        company: card.company,
        purpose: card.purpose,
        design: card.design,
      })
      cardNote = cardRes.ok ? ' и карта выпущена' : ''
      if (!cardRes.ok) toast.error(cardRes.error ?? 'Не удалось выпустить карту')
    }
    toast.success(`Сотрудник ${res.member.name} приглашён${cardNote}`)
    onClose()
  }

  const title = (
    <>
      Пригласить сотрудника
    </>
  )

  const footer =
    mode === 'file' ? (
      <Button variant="secondary" block onClick={onClose}>
        Закрыть
      </Button>
    ) : (
      <>
        <Button
          variant="secondary"
          className="flex-1"
          onClick={step === 1 ? onClose : () => setStep((s) => s - 1)}
        >
          {step === 1 ? 'Отмена' : 'Назад'}
        </Button>
        {step < 3 ? (
          <Button className="flex-1" onClick={next}>
            Далее
          </Button>
        ) : (
          <Button className="flex-1" onClick={submit}>
            Пригласить
          </Button>
        )}
      </>
    )

  return (
    <Dialog open onClose={onClose} title={title} footer={footer}>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-control bg-fill-soft p-1">
        {(
          [
            ['manual', 'Вручную'],
            ['file', 'Из файла'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            className={clsx(
              'h-9 rounded-[10px] text-sm font-semibold transition',
              mode === key ? 'bg-panel-solid shadow-sm' : 'text-ink-2 hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'file' ? (
        <div className="rounded-control bg-fill-soft px-4 py-8 text-center text-[15px] text-ink-2">
          В демо доступно ручное приглашение
        </div>
      ) : (
        <>
          <StepDots step={step} total={3} />

          {step === 1 && (
            <div className="flex flex-col gap-4">
              <Field
                label="Имя и фамилия *"
                value={info.name}
                error={errors.name}
                autoFocus
                onChange={(e) => setInfo({ ...info, name: e.target.value })}
              />
              <Field
                label="Email *"
                type="email"
                value={info.email}
                error={errors.email}
                onChange={(e) => setInfo({ ...info, email: e.target.value })}
              />
              <Field
                label="Должность"
                value={info.job}
                onChange={(e) => setInfo({ ...info, job: e.target.value })}
              />
              <Field
                label="Отдел"
                value={info.department}
                onChange={(e) => setInfo({ ...info, department: e.target.value })}
              />
              <Select
                label="Роль"
                value={info.role}
                options={ROLE_OPTIONS}
                onChange={(e) => setInfo({ ...info, role: e.target.value as MemberRole })}
              />
              <Field
                label="Telegram"
                placeholder="@username"
                value={info.telegram}
                onChange={(e) => setInfo({ ...info, telegram: e.target.value })}
              />
            </div>
          )}

          {step === 2 && (
            <SbpAndLimits
              sbp={sbp}
              onSbp={setSbp}
              daily={limits.daily}
              monthly={limits.monthly}
              total={limits.total}
              onDaily={(v) => setLimits((l) => ({ ...l, daily: v }))}
              onMonthly={(v) => setLimits((l) => ({ ...l, monthly: v }))}
              onTotal={(v) => setLimits((l) => ({ ...l, total: v }))}
              errors={errors}
            />
          )}

          {step === 3 && (
            <CardFields
              value={card}
              onChange={setCard}
              nameLabel="Название карты"
              nameHint="Оставьте пустым, если карту выпускать пока не нужно"
            />
          )}
        </>
      )}
    </Dialog>
  )
}

/* ------------------------------ create user --------------------------------- */

export function CreateDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const createMember = useDemoStore((s) => s.createMember)
  const members = useDemoStore((s) => s.members)
  const [v, setV] = useState({ name: '', email: '', phone: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (!v.name.trim()) err.name = 'Укажите имя сотрудника'
    const email = v.email.trim().toLowerCase()
    if (!email) err.email = 'Укажите email'
    else if (!EMAIL_RE.test(email)) err.email = 'Введите корректный email'
    else if (members.some((m) => m.email.toLowerCase() === email))
      err.email = 'Сотрудник с таким email уже есть'
    const digits = v.phone.replace(/\D/g, '')
    if (!v.phone.trim()) err.phone = 'Укажите телефон'
    else if (digits.length < 10) err.phone = 'Введите корректный телефон'
    setErrors(err)
    if (Object.keys(err).length) return
    const res = createMember({ name: v.name, email: v.email, phone: v.phone })
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось создать пользователя')
      return
    }
    toast.success(`Пользователь ${res.member?.name ?? ''} создан`.trim())
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Создать пользователя"
      description="Сотрудник появится в списке со статусом «Создан без входа в приложение»"
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="create-member-form" className="flex-1">
            Создать
          </Button>
        </>
      }
    >
      <form id="create-member-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field
          label="Имя и фамилия *"
          value={v.name}
          error={errors.name}
          autoFocus
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
        <Field
          label="Email *"
          type="email"
          value={v.email}
          error={errors.email}
          onChange={(e) => setV({ ...v, email: e.target.value })}
        />
        <Field
          label="Телефон *"
          type="tel"
          placeholder="+7"
          value={v.phone}
          error={errors.phone}
          onChange={(e) => setV({ ...v, phone: e.target.value })}
        />
      </form>
    </Dialog>
  )
}

/* ------------------------------ edit employee ------------------------------- */

export function EditDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const toast = useToast()
  const updateMember = useDemoStore((s) => s.updateMember)
  const [job, setJob] = useState(member.job ?? '')
  const [department, setDepartment] = useState(member.department ?? '')
  const [role, setRole] = useState<MemberRole>(member.role)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const res = updateMember(member.id, {
      job,
      department,
      ...(member.role !== 'owner' ? { role } : {}),
    })
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось сохранить')
      return
    }
    toast.success('Данные сотрудника сохранены')
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Редактировать сотрудника"
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="edit-member-form" className="flex-1">
            Сохранить
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-control bg-fill-soft px-4 py-3">
        <div className="text-[15px] font-semibold">{member.name}</div>
        <div className="text-sm text-ink-3">{member.email}</div>
      </div>
      <form id="edit-member-form" onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Должность" value={job} onChange={(e) => setJob(e.target.value)} />
        <Field label="Отдел" value={department} onChange={(e) => setDepartment(e.target.value)} />
        {member.role !== 'owner' && (
          <Select
            label="Роль"
            value={role}
            options={ROLE_OPTIONS}
            onChange={(e) => setRole(e.target.value as MemberRole)}
          />
        )}
      </form>
    </Dialog>
  )
}

/* --------------------------- card limits / settings -------------------------- */

export function LimitsDialog({
  memberIds,
  onClose,
}: {
  memberIds: string[]
  onClose: () => void
}) {
  const toast = useToast()
  const members = useDemoStore((s) => s.members)
  const allCards = useDemoStore((s) => s.cards)
  const updateMemberSettings = useDemoStore((s) => s.updateMemberSettings)
  const freezeCard = useDemoStore((s) => s.freezeCard)
  const unfreezeCard = useDemoStore((s) => s.unfreezeCard)

  const targets = members.filter((m) => memberIds.includes(m.id))
  const single = targets.length === 1 ? targets[0] : null

  const [sbp, setSbp] = useState(single?.sbpEnabled ?? false)
  const [daily, setDaily] = useState(limitToString(single?.dailyLimit))
  const [monthly, setMonthly] = useState(limitToString(single?.monthlyLimit))
  const [total, setTotal] = useState(limitToString(single?.totalLimit))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const cards = useMemo(
    () => (single ? allCards.filter((c) => c.memberId === single.id && c.status !== 'closed') : []),
    [allCards, single],
  )

  const submit = () => {
    const p = { daily: parseLimit(daily), monthly: parseLimit(monthly), total: parseLimit(total) }
    const e: Record<string, string> = {}
    if (p.daily === undefined) e.daily = 'Введите число'
    if (p.monthly === undefined) e.monthly = 'Введите число'
    if (p.total === undefined) e.total = 'Введите число'
    setErrors(e)
    if (Object.keys(e).length) return
    let failed = 0
    for (const m of targets) {
      const res = updateMemberSettings(m.id, {
        sbpEnabled: sbp,
        dailyLimit: p.daily ?? null,
        monthlyLimit: p.monthly ?? null,
        totalLimit: p.total ?? null,
      })
      if (!res.ok) failed += 1
    }
    if (failed) toast.error('Не удалось сохранить настройки')
    else toast.success(single ? 'Лимиты сохранены' : `Настройки применены: ${targets.length}`)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={single ? 'Настройки карт и лимиты' : `Настройки для ${targets.length} сотрудников`}
      description={
        single
          ? single.name
          : 'Новые значения заменят текущие у всех выбранных сотрудников. Пустое поле — без лимита.'
      }
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
          <Button className="flex-1" onClick={submit}>
            Сохранить
          </Button>
        </>
      }
    >
      <SbpAndLimits
        sbp={sbp}
        onSbp={setSbp}
        daily={daily}
        monthly={monthly}
        total={total}
        onDaily={setDaily}
        onMonthly={setMonthly}
        onTotal={setTotal}
        errors={errors}
      />

      {single && (
        <div className="mt-5">
          <div className="mb-2 px-1 text-[13px] font-medium text-ink-2">Карты сотрудника</div>
          {cards.length === 0 ? (
            <div className="rounded-control bg-fill-soft px-4 py-3 text-sm text-ink-3">
              У сотрудника нет активных карт
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {cards.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-control bg-fill-soft px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold">{c.name}</div>
                    <div className="tabular text-xs text-ink-3">
                      {maskCard(c.last4)} · {formatUsd(c.balance)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Chip tone={c.status === 'active' ? 'success' : 'info'}>
                      {c.status === 'active' ? 'Активна' : 'Заморожена'}
                    </Chip>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const res = c.status === 'active' ? freezeCard(c.id) : unfreezeCard(c.id)
                        if (!res.ok) toast.error(res.error ?? 'Ошибка')
                        else toast.success(c.status === 'active' ? 'Карта заморожена' : 'Карта разморожена')
                      }}
                    >
                      {c.status === 'active' ? 'Заморозить' : 'Разморозить'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}

/* -------------------------------- issue card --------------------------------- */

export function IssueCardDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const toast = useToast()
  const companyName = useDemoStore((s) => s.company.name)
  const issueCard = useDemoStore((s) => s.issueCard)
  const [card, setCard] = useState<CardFormValue>({
    name: `Карта ${firstName(member.name)}`,
    company: companyName,
    purpose: 'Другое',
    design: 'business_graphite',
  })
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!card.name.trim()) {
      setError('Укажите название карты')
      return
    }
    const res = issueCard({
      memberId: member.id,
      name: card.name,
      company: card.company,
      purpose: card.purpose,
      design: card.design,
    })
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось выпустить карту')
      return
    }
    toast.success(`Карта «${card.name.trim()}» выпущена`)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Выпустить карту"
      description={member.name}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="issue-card-form" className="flex-1">
            Выпустить
          </Button>
        </>
      }
    >
      <form id="issue-card-form" onSubmit={submit}>
        <CardFields value={card} onChange={setCard} nameError={error} />
      </form>
    </Dialog>
  )
}

/* ---------------------------------- topup ------------------------------------ */

export function TopupDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const toast = useToast()
  const freeUsd = useDemoStore((s) => s.freeUsd)
  const allCards = useDemoStore((s) => s.cards)
  const topupCard = useDemoStore((s) => s.topupCard)

  const cards = useMemo(
    () => allCards.filter((c) => c.memberId === member.id && c.status === 'active'),
    [allCards, member.id],
  )
  const [cardId, setCardId] = useState(cards[0]?.id ?? '')
  const [amount, setAmount] = useState('')
  const [step, setStep] = useState<1 | 2>(1)
  const [error, setError] = useState<string | null>(null)

  const card = cards.find((c) => c.id === cardId)
  const value = Number(amount.replace(',', '.'))

  const toConfirm = (e?: FormEvent) => {
    e?.preventDefault()
    if (!card) return setError('Выберите карту')
    if (!amount.trim() || !Number.isFinite(value) || value <= 0)
      return setError('Введите сумму больше нуля')
    if (value > freeUsd) return setError('Недостаточно средств на счете')
    setError(null)
    setStep(2)
  }

  const confirm = () => {
    if (!card) return
    const res = topupCard(card.id, value)
    if (!res.ok) {
      toast.error(res.error ?? 'Не удалось пополнить карту')
      setStep(1)
      setError(res.error ?? null)
      return
    }
    toast.success(`Карта «${card.name}» пополнена на ${formatUsd(value)}`)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Пополнить карту"
      description={member.name}
      footer={
        step === 1 ? (
          <>
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Отмена
            </Button>
            <Button className="flex-1" onClick={() => toConfirm()} disabled={cards.length === 0}>
              Далее
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setStep(1)}>
              Назад
            </Button>
            <Button className="flex-1" onClick={confirm}>
              Пополнить
            </Button>
          </>
        )
      }
    >
      {cards.length === 0 ? (
        <div className="rounded-control bg-fill-soft px-4 py-6 text-center text-ink-2">
          У сотрудника нет активных карт
        </div>
      ) : step === 1 ? (
        <form onSubmit={toConfirm} className="flex flex-col gap-4">
          {cards.length > 1 && (
            <Select
              label="Карта"
              value={cardId}
              options={cards.map((c) => ({
                value: c.id,
                label: `${c.name} ${maskCard(c.last4)}`,
              }))}
              onChange={(e) => setCardId(e.target.value)}
            />
          )}
          {card && cards.length === 1 && (
            <div className="rounded-control bg-fill-soft px-4 py-3">
              <div className="text-[15px] font-semibold">{card.name}</div>
              <div className="tabular text-xs text-ink-3">
                {maskCard(card.last4)} · Баланс {formatUsd(card.balance)}
              </div>
            </div>
          )}
          <Field
            label="Сумма пополнения"
            prefix="$"
            inputMode="decimal"
            autoFocus
            value={amount}
            error={error}
            hint={
              <>
                Доступно на счете: <Money value={freeUsd} />
              </>
            }
            onChange={(e) => {
              setAmount(e.target.value)
              setError(null)
            }}
          />
          <div className="flex flex-wrap gap-2">
            {[50, 100, 500, 1000].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setAmount(String(n))
                  setError(null)
                }}
                className="h-8 rounded-full bg-fill px-3.5 text-[13px] font-semibold transition hover:bg-fill-strong"
              >
                ${n}
              </button>
            ))}
          </div>
          <button type="submit" hidden />
        </form>
      ) : (
        card && (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">
              Подтвердите пополнение. Сумма будет списана со свободного баланса.
            </p>
            <div className="divide-y divide-[var(--line-soft)] rounded-control bg-fill-soft px-4">
              <Row label="Карта" value={`${card.name} ${maskCard(card.last4)}`} />
              <Row label="Сумма" value={formatUsd(value)} />
              <Row label="Свободный баланс сейчас" value={formatUsd(freeUsd)} />
              <Row label="Свободный баланс после" value={formatUsd(freeUsd - value)} />
              <Row label="Баланс карты после" value={formatUsd(card.balance + value)} />
            </div>
          </div>
        )
      )}
    </Dialog>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
      <span className="text-ink-2">{label}</span>
      <span className="tabular text-right font-semibold">{value}</span>
    </div>
  )
}

/* ------------------------------ confirm disable / delete --------------------- */

export type ConfirmKind = 'disable' | 'delete'

export function ConfirmDialog({
  kind,
  memberIds,
  onClose,
  onDone,
}: {
  kind: ConfirmKind
  memberIds: string[]
  onClose: () => void
  onDone?: () => void
}) {
  const toast = useToast()
  const members = useDemoStore((s) => s.members)
  const cards = useDemoStore((s) => s.cards)
  const disableMember = useDemoStore((s) => s.disableMember)
  const deleteMember = useDemoStore((s) => s.deleteMember)
  const closeCard = useDemoStore((s) => s.closeCard)

  const targets = members.filter((m) => memberIds.includes(m.id) && m.role !== 'owner')
  const single = targets.length === 1 ? targets[0] : null
  const subject = single ? single.name : `выбранных сотрудников (${targets.length})`
  const openCards = cards.filter(
    (c) => c.status !== 'closed' && targets.some((m) => m.id === c.memberId),
  )

  const run = () => {
    let done = 0
    let lastError: string | undefined
    for (const m of targets) {
      if (kind === 'disable') {
        const res = disableMember(m.id)
        if (res.ok) done += 1
        else lastError = res.error
      } else {
        const toClose = useDemoStore
          .getState()
          .cards.filter((c) => c.memberId === m.id && c.status !== 'closed')
        toClose.forEach((c) => closeCard(c.id))
        const res = deleteMember(m.id)
        if (res.ok) done += 1
        else lastError = res.error
      }
    }
    if (lastError && done === 0) toast.error(lastError)
    else if (lastError) toast.error(`Выполнено: ${done} из ${targets.length}. ${lastError}`)
    else if (kind === 'disable')
      toast.success(single ? `Сотрудник ${single.name} отключен` : `Отключено сотрудников: ${done}`)
    else toast.success(single ? `Сотрудник ${single.name} удален` : `Удалено сотрудников: ${done}`)
    onDone?.()
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={kind === 'disable' ? 'Отключить сотрудника?' : 'Удалить сотрудника?'}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
          <Button
            variant={kind === 'delete' ? 'danger' : 'primary'}
            className="flex-1"
            onClick={run}
            disabled={targets.length === 0}
          >
            {kind === 'disable' ? 'Отключить' : 'Удалить'}
          </Button>
        </>
      }
    >
      <p className="text-[15px] text-ink-2">
        {kind === 'disable'
          ? `Вы отключаете ${subject}. Сотрудник потеряет доступ, а его активные карты будут заморожены.`
          : `Вы удаляете ${subject}. Это действие нельзя отменить.`}
      </p>
      {kind === 'delete' && openCards.length > 0 && (
        <p className="mt-3 rounded-control bg-[var(--chip-warning-bg)] px-4 py-3 text-sm text-[var(--chip-warning)]">
          Открытые карты ({openCards.length}) будут закрыты, а остаток средств вернётся на свободный
          баланс.
        </p>
      )}
    </Dialog>
  )
}
