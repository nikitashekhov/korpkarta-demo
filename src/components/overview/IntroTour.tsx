import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui'

export interface TourStep {
  /** Value of the `data-tour` attribute of the highlighted element */
  target: string
  title: string
  text: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: 'balance',
    title: 'Баланс компании',
    text: 'С него вы пополняете карты сотрудников. Пополнить сам баланс можно на странице «Счет».',
  },
  {
    target: 'stats',
    title: 'Сотрудники',
    text: 'Пригласите сотрудников или создайте пользователей, настройте лимиты и пополнение через СБП.',
  },
  {
    target: 'cards-fan',
    title: 'Карты',
    text: 'Выпуск, пополнение и статус каждой карты. Здесь же подтверждение телефона кодом.',
  },
  {
    target: 'issue-card',
    title: 'Транзакции',
    text: 'Все покупки по картам компании и выгрузка в Excel для бухгалтерии.',
  },
  {
    target: 'invoice',
    title: 'Счет',
    text: 'Пополните баланс компании по счету — с него потом зачисляете деньги на карты.',
  },
  {
    target: 'subscriptions',
    title: 'Вопросы и ответы',
    text: 'Ответы на частые вопросы и связь с поддержкой, если что-то пошло не так.',
  },
]

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const POPOVER_W = 320
const GAP = 14
const PAD = 8

export function tourSeenKey(userId: string): string {
  return `korpkarta-business.tour-seen.${userId}`
}

export function IntroTour({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [popH, setPopH] = useState(180)
  const popRef = useRef<HTMLDivElement>(null)
  const step = TOUR_STEPS[index]
  const last = index === TOUR_STEPS.length - 1

  const measure = useCallback(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
    if (!el) {
      setRect(null)
      return
    }
    const r = el.getBoundingClientRect()
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
  }, [step.target])

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    measure()
    // Re-measure while smooth scrolling settles.
    const timers = [120, 300, 600].map((ms) => window.setTimeout(measure, ms))
    return () => timers.forEach(window.clearTimeout)
  }, [step.target, measure])

  useEffect(() => {
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useLayoutEffect(() => {
    if (popRef.current) setPopH(popRef.current.offsetHeight)
  }, [index])

  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(POPOVER_W, vw - 24)
  let top = Math.max(12, (vh - popH) / 2)
  let left = (vw - width) / 2
  if (rect) {
    const below = rect.top + rect.height + PAD + GAP
    const fitsBelow = below + popH <= vh - 12
    top = fitsBelow ? below : Math.max(12, rect.top - PAD - GAP - popH)
    left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), vw - width - 12)
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-label="Знакомство с кабинетом">
      {/* click-catcher; highlight cut-out is drawn by the box-shadow below */}
      <div className="absolute inset-0" />
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-[26px] transition-all duration-300"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: '0 0 0 9999px var(--overlay), 0 0 0 2px var(--tint)',
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[var(--overlay)]" />
      )}

      <div
        ref={popRef}
        className="panel absolute bg-sheet p-5 [animation:sheet-up_.25s_ease-out]"
        style={{ top, left, width, background: 'var(--sheet)' }}
      >
        <div className="text-[12px] font-semibold text-ink-3">
          Шаг {index + 1} из {TOUR_STEPS.length}
        </div>
        <div className="mt-1 text-[17px] font-bold">{step.title}</div>
        <p className="mt-1.5 text-[14px] leading-snug text-ink-2">{step.text}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Пропустить
          </Button>
          <Button
            size="sm"
            onClick={() => (last ? onClose() : setIndex((i) => i + 1))}
          >
            {last ? 'Готово' : 'Далее'}
          </Button>
        </div>
      </div>
    </div>
  )
}
