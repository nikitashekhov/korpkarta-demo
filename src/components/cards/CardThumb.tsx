import { CARD_DESIGNS } from '@/components/BusinessCardFace'
import type { CardDesign } from '@/types'

/** Small card thumbnail used in lists. */
export function CardThumb({ design, width = 56 }: { design: CardDesign; width?: number }) {
  const meta = CARD_DESIGNS[design] ?? CARD_DESIGNS.business_midnight
  return (
    <span
      aria-hidden
      className="relative inline-block shrink-0 overflow-hidden rounded-[8px] shadow-[0_4px_10px_rgb(0_0_0/0.2)]"
      style={{ width, height: Math.round(width / 1.586), background: meta.gradient }}
    >
      <span
        className="absolute inset-0"
        style={{ background: 'radial-gradient(120% 90% at 100% 0%, rgb(255 255 255 / .25), transparent 55%)' }}
      />
      <span className="absolute bottom-[14%] left-[12%] h-[14%] w-[34%] rounded-full bg-white/55" />
    </span>
  )
}
