import clsx from 'clsx'
import type { HTMLAttributes } from 'react'

export type ChipTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

const tones: Record<ChipTone, string> = {
  neutral: 'bg-[var(--chip-neutral-bg)] text-[var(--chip-neutral)]',
  success: 'bg-[var(--chip-success-bg)] text-[var(--chip-success)]',
  warning: 'bg-[var(--chip-warning-bg)] text-[var(--chip-warning)]',
  danger: 'bg-[var(--chip-danger-bg)] text-[var(--chip-danger)]',
  info: 'bg-[var(--chip-info-bg)] text-[var(--chip-info)]',
}

export function Chip({
  tone = 'neutral',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: ChipTone }) {
  return (
    <span
      className={clsx(
        'inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...rest}
    />
  )
}
