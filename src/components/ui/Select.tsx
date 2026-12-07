import clsx from 'clsx'
import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode, SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string
  hint?: ReactNode
  options: SelectOption[]
  /** Compact height for toolbars */
  compact?: boolean
}

export function Select({ label, hint, options, compact, className, id, ...rest }: SelectProps) {
  const auto = useId()
  const selectId = id ?? auto
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={selectId} className="px-1 text-[13px] font-medium text-ink-2">
          {label}
        </label>
      )}
      <div
        className={clsx(
          'relative flex items-center rounded-control border border-transparent bg-fill-soft transition-colors focus-within:border-tint',
          compact ? 'h-11' : 'h-12',
        )}
      >
        <select
          id={selectId}
          className="h-full w-full cursor-pointer appearance-none bg-transparent pl-3.5 pr-9 text-[15px] outline-none"
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 text-ink-3" />
      </div>
      {hint && <p className="px-1 text-xs text-ink-3">{hint}</p>}
    </div>
  )
}
