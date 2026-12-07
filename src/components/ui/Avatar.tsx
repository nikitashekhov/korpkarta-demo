import clsx from 'clsx'
import { initials } from '@/lib/format'

const PALETTE = ['#4b93ff', '#af84c4', '#00c7be', '#f07230', '#ff2d55', '#5856d6', '#34c759']

function colorFor(name: string): string {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

export function Avatar({
  name,
  size = 40,
  className,
}: {
  name: string
  size?: number
  className?: string
}) {
  const color = colorFor(name)
  return (
    <span
      aria-hidden
      className={clsx('inline-grid shrink-0 place-items-center rounded-full font-semibold text-white', className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 55%, #000))`,
      }}
    >
      {initials(name)}
    </span>
  )
}
