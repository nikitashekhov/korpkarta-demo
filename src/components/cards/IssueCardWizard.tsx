import clsx from 'clsx'
import { Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { BusinessCardFace, CARD_DESIGNS } from '@/components/BusinessCardFace'
import { Avatar, Button, Dialog, Field, Money, Switch, useToast } from '@/components/ui'
import { formatUsd, transliterateRuToLat } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'
import type { Card, CardDesign, Member } from '@/types'

/** Balance a freshly issued card starts with. */
export const ISSUE_START_BALANCE = 10

type Purpose = 'subscription' | 'trip' | 'other'
const PURPOSES: { id: Purpose; label: string; defaultName: string }[] = [
  { id: 'subscription', label: 'Подписка', defaultName: 'Подписки' },
  { id: 'trip', label: 'Командировка', defaultName: 'Командировка' },
  { id: 'other', label: 'Другое', defaultName: '' },
]

const WIZARD_DESIGNS: CardDesign[] = [
  'business_obsidian',
  'business_midnight',
  'business_titanium',
  'business_bordeaux',
]

const LATIN_RE = /^[A-Za-z][A-Za-z' -]*$/

function splitLatin(member: Member | undefined): [string, string] {
  if (!member) return ['', '']
  const src = member.latinName?.trim() || transliterateRuToLat(member.name)
  const [first = '', ...rest] = src.split(/\s+/)
  return [first, rest.join(' ')]
}

export interface IssueCardWizardProps {
  open: boolean
  onClose: () => void
  onIssued?: (card: Card) => void
}

export function IssueCardWizard({ open, onClose, onIssued }: IssueCardWizardProps) {
  const members = useDemoStore((s) => s.members)
  const cards = useDemoStore((s) => s.cards)
  const company = useDemoStore((s) => s.company)
  const freeUsd = useDemoStore((s) => s.freeUsd)
  const issueCard = useDemoStore((s) => s.issueCard)
  const toast = useToast()

  const candidates = useMemo(() => {
    const withActive = new Set(cards.filter((c) => c.status !== 'closed').map((c) => c.memberId))
    return members
      .filter((m) => m.status !== 'disabled')
      .map((m) => ({ member: m, hasCard: withActive.has(m.id) }))
      .sort((a, b) => Number(a.hasCard) - Number(b.hasCard))
  }, [members, cards])

  const [step, setStep] = useState(1)
  const [memberId, setMemberId] = useState('')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [purpose, setPurpose] = useState<Purpose>('subscription')
  const [name, setName] = useState('Подписки')
  const [nameTouched, setNameTouched] = useState(false)
  const [sbp, setSbp] = useState(false)
  const [limit, setLimit] = useState('')
  const [design, setDesign] = useState<CardDesign>('business_midnight')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)

  // (re)initialise whenever the wizard opens
  useEffect(() => {
    if (!open) return
    const preferred = candidates[0]?.member
    const [f, l] = splitLatin(preferred)
    setStep(1)
    setMemberId(preferred?.id ?? '')
    setFirst(f)
    setLast(l)
    setPurpose('subscription')
    setName('Подписки')
    setNameTouched(false)
    setSbp(false)
    setLimit('')
    setDesign('business_midnight')
    setLabel(company.name)
    setError(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const member = members.find((m) => m.id === memberId)
  const holder = `${first} ${last}`.trim().toUpperCase()
  const previewLast4 = '0000'

  const pickMember = (id: string) => {
    setMemberId(id)
    const [f, l] = splitLatin(members.find((m) => m.id === id))
    setFirst(f)
    setLast(l)
    setError(null)
  }

  const pickPurpose = (p: Purpose) => {
    setPurpose(p)
    if (!nameTouched) setName(PURPOSES.find((x) => x.id === p)?.defaultName ?? '')
  }

  const next = () => {
    setError(null)
    if (step === 1) {
      if (!member) return setError('Выберите держателя карты')
      if (!LATIN_RE.test(first.trim()) || !LATIN_RE.test(last.trim()))
        return setError('Укажите имя и фамилию латиницей')
    }
    if (step === 2) {
      if (!name.trim()) return setError('Укажите название карты')
      if (limit.trim() && !(Number(limit.replace(',', '.')) > 0))
        return setError('Лимит должен быть больше нуля')
    }
    setStep((s) => s + 1)
  }

  const submit = () => {
    if (!member) return
    const startBalance = freeUsd >= ISSUE_START_BALANCE ? ISSUE_START_BALANCE : 0
    // keep the holder's latin name in sync with what was entered in the wizard
    const latinName = `${first.trim()} ${last.trim()}`
    if (latinName !== member.latinName)
      useDemoStore.setState((s) => ({
        members: s.members.map((m) => (m.id === member.id ? { ...m, latinName } : m)),
      }))
    const r = issueCard({
      memberId: member.id,
      name: name.trim(),
      design,
      initialTopup: startBalance,
    })
    if (r.ok && r.card) {
      toast.success(`Карта «${r.card.name}» выпущена`)
      onIssued?.(r.card)
      onClose()
    } else {
      setError(r.error ?? 'Не удалось выпустить карту')
    }
  }

  const footer =
    step === 1 ? (
      <>
        <Button variant="secondary" block onClick={onClose}>
          Отмена
        </Button>
        <Button block onClick={next}>
          Далее
        </Button>
      </>
    ) : (
      <>
        <Button
          variant="secondary"
          block
          onClick={() => {
            setError(null)
            setStep((s) => s - 1)
          }}
        >
          Назад
        </Button>
        {step < 4 ? (
          <Button block onClick={next}>
            Далее
          </Button>
        ) : (
          <Button block onClick={submit}>
            Выпустить карту
          </Button>
        )}
      </>
    )

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Выпустить карту"
      description={`Шаг ${step} из 4`}
      footer={footer}
    >
      <div className="flex flex-col gap-4 pb-2">
        {step === 1 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="issue-holder" className="px-1 text-[13px] font-medium text-ink-2">
                Держатель карты
              </label>
              <div className="flex items-center gap-3 rounded-control bg-fill-soft px-3.5">
                {member && <Avatar name={member.name} size={28} />}
                <select
                  id="issue-holder"
                  value={memberId}
                  onChange={(e) => pickMember(e.target.value)}
                  className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
                >
                  {candidates.map(({ member: m, hasCard }) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {hasCard ? ' (уже есть карта)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <p className="px-1 text-xs text-ink-3">Сначала показаны сотрудники без активной карты.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Имя (латиницей)" value={first} onChange={(e) => setFirst(e.target.value)} />
              <Field label="Фамилия (латиницей)" value={last} onChange={(e) => setLast(e.target.value)} />
            </div>
            <p className="px-1 text-xs text-ink-3">
              Имя на карте: <b className="text-ink">{holder || '—'}</b>
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 px-1 text-[13px] font-medium text-ink-2">Назначение</legend>
              {PURPOSES.map((p) => (
                <label
                  key={p.id}
                  className={clsx(
                    'flex cursor-pointer items-center gap-3 rounded-control border px-4 py-3 transition',
                    purpose === p.id ? 'border-tint bg-tint-soft' : 'border-transparent bg-fill-soft',
                  )}
                >
                  <input
                    type="radio"
                    name="purpose"
                    value={p.id}
                    checked={purpose === p.id}
                    onChange={() => pickPurpose(p.id)}
                    className="h-4 w-4 accent-[var(--tint)]"
                  />
                  <span className="text-[15px] font-medium">{p.label}</span>
                </label>
              ))}
            </fieldset>
            <Field
              label="Название карты"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setNameTouched(true)
              }}
            />
            <div className="flex items-center justify-between gap-3 rounded-control bg-fill-soft px-4 py-3">
              <div>
                <div className="text-[15px] font-medium">Оплата через СБП</div>
                <div className="text-xs text-ink-3">Разрешить платежи по QR и СБП</div>
              </div>
              <Switch checked={sbp} onChange={setSbp} label="Оплата через СБП" />
            </div>
            <Field
              label="Лимит расходов в месяц, USD"
              inputMode="decimal"
              placeholder="Без ограничений"
              prefix="$"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </>
        )}

        {step === 3 && (
          <>
            <div className="mx-auto w-full max-w-[300px]">
              <BusinessCardFace design={design} label={label || company.name} last4={previewLast4} />
            </div>
            <div>
              <div className="mb-2 px-1 text-[13px] font-medium text-ink-2">Дизайн</div>
              <div className="grid grid-cols-4 gap-3">
                {WIZARD_DESIGNS.map((id) => {
                  const meta = CARD_DESIGNS[id]
                  const active = design === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDesign(id)}
                      aria-pressed={active}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={clsx(
                          'relative grid h-12 w-full place-items-center rounded-[12px] border-2 transition',
                          active ? 'border-tint' : 'border-transparent',
                        )}
                        style={{ background: meta.gradient }}
                      >
                        {active && <Check size={18} className="text-white drop-shadow" />}
                      </span>
                      <span className={clsx('text-xs', active ? 'font-semibold' : 'text-ink-2')}>
                        {meta.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            <Field
              label="Название компании на карте"
              value={label}
              maxLength={24}
              onChange={(e) => setLabel(e.target.value)}
            />
          </>
        )}

        {step === 4 && member && (
          <>
            <div className="mx-auto w-full max-w-[300px]">
              <BusinessCardFace design={design} label={label || company.name} last4={previewLast4} />
            </div>
            <div className="divide-y divide-[var(--line-soft)] rounded-control bg-fill-soft px-4">
              <SummaryRow label="Держатель">{member.name}</SummaryRow>
              <SummaryRow label="Имя на карте">{holder}</SummaryRow>
              <SummaryRow label="Назначение">{PURPOSES.find((p) => p.id === purpose)?.label}</SummaryRow>
              <SummaryRow label="Название">{name.trim()}</SummaryRow>
              <SummaryRow label="СБП">{sbp ? 'Включена' : 'Выключена'}</SummaryRow>
              <SummaryRow label="Лимит в месяц">
                {limit.trim() ? formatUsd(Number(limit.replace(',', '.'))) : 'Без ограничений'}
              </SummaryRow>
              <SummaryRow label="Дизайн">{CARD_DESIGNS[design].name}</SummaryRow>
              <SummaryRow label="Стартовый баланс">
                <Money value={freeUsd >= ISSUE_START_BALANCE ? ISSUE_START_BALANCE : 0} />
              </SummaryRow>
            </div>
            <p className="px-1 text-xs text-ink-3">
              Стартовый баланс {formatUsd(ISSUE_START_BALANCE)} спишется со свободных средств счета.
            </p>
          </>
        )}

        {error && <p className="px-1 text-sm text-danger">{error}</p>}
      </div>
    </Dialog>
  )
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="min-w-0 truncate text-right text-sm font-medium">{children}</span>
    </div>
  )
}
