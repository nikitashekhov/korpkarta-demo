import clsx from 'clsx'
import type { CSSProperties } from 'react'
import { maskCard } from '@/lib/format'
import type { CardDesign } from '@/types'

export interface CardDesignMeta {
  name: string
  gradient: string
}

export const CARD_DESIGNS: Record<CardDesign, CardDesignMeta> = {
  business_bordeaux: {
    name: 'Закат',
    gradient: 'linear-gradient(135deg,#6d28d9,#3b0f5c 45%,#f2545b)',
  },
  business_midnight: {
    name: 'Океан',
    gradient: 'linear-gradient(135deg,#0a6f8f,#08214a 55%,#1d4ed8)',
  },
  business_obsidian: {
    name: 'Графит',
    gradient: 'linear-gradient(135deg,#34353b,#121214 60%,#08080a)',
  },
  business_titanium: {
    name: 'Титан',
    gradient: 'linear-gradient(160deg,#8d929a,#60646b 60%,#4a4d53)',
  },
  // Legacy aliases kept for compatibility with older seed data.
  business_graphite: {
    name: 'Титан',
    gradient: 'linear-gradient(160deg,#8d929a,#60646b 60%,#4a4d53)',
  },
  business_ocean: {
    name: 'Океан',
    gradient: 'linear-gradient(135deg,#0a6f8f,#08214a 55%,#1d4ed8)',
  },
}

export interface BusinessCardFaceProps {
  design: CardDesign
  /** Company (or card) label shown in the top-left corner */
  label: string
  last4: string
  frozen?: boolean
  className?: string
  style?: CSSProperties
}

/** Bank-card preview in the Корпкарта Бизнес style. Fills the width of its container. */
export function BusinessCardFace({
  design,
  label,
  last4,
  frozen,
  className,
  style,
}: BusinessCardFaceProps) {
  const meta = CARD_DESIGNS[design] ?? CARD_DESIGNS.business_midnight
  return (
    <div
      className={clsx(
        'relative aspect-[1.586/1] w-full select-none overflow-hidden rounded-[18px] p-[6%] text-white',
        'shadow-[0_18px_40px_rgb(8_10_30/0.32),0_1px_0_rgb(255_255_255/0.22)_inset]',
        className,
      )}
      style={{ background: meta.gradient, ...style }}
      aria-label={`Карта ${label}, ${maskCard(last4)}`}
    >
      {/* soft highlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 100% 0%, rgb(255 255 255 / 0.22), transparent 55%)',
        }}
      />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <span className="truncate text-[13px] font-semibold leading-tight opacity-95">
            {label}
          </span>
          <span className="text-[11px] font-extrabold tracking-[0.18em] opacity-90">
            КОРПКАРТА
          </span>
        </div>
        <div className="flex items-end justify-between">
          <span className="tabular text-[15px] font-semibold tracking-[0.12em]">
            {maskCard(last4)}
          </span>
          <span className="text-[11px] font-semibold opacity-80">
            {frozen ? 'Заморожена' : 'Business'}
          </span>
        </div>
      </div>
    </div>
  )
}
