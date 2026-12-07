import clsx from 'clsx'
import { formatRub, formatUsd } from '@/lib/format'

export function Money({
  value,
  currency = 'usd',
  sign,
  colored,
  className,
}: {
  value: number
  currency?: 'usd' | 'rub'
  sign?: boolean
  /** Color positives green, negatives default */
  colored?: boolean
  className?: string
}) {
  const text = currency === 'usd' ? formatUsd(value, { sign }) : formatRub(value, { sign })
  return (
    <span
      className={clsx(
        'tabular whitespace-nowrap',
        colored && value > 0 && 'text-[var(--chip-success)]',
        className,
      )}
    >
      {text}
    </span>
  )
}
