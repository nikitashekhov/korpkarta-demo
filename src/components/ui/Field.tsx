import clsx from 'clsx'
import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string
  hint?: ReactNode
  error?: string | null
  prefix?: ReactNode
  suffix?: ReactNode
}

export function Field({ label, hint, error, prefix, suffix, className, id, ...rest }: FieldProps) {
  const auto = useId()
  const inputId = id ?? auto
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="px-1 text-[13px] font-medium text-ink-2">
          {label}
        </label>
      )}
      <div
        className={clsx(
          'flex h-12 items-center gap-2 rounded-control border bg-fill-soft px-3.5 transition-colors focus-within:border-tint focus-within:bg-transparent',
          error ? 'border-danger' : 'border-transparent',
        )}
      >
        {prefix && <span className="text-ink-3">{prefix}</span>}
        <input
          id={inputId}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-4 focus-visible:outline-none"
          {...rest}
        />
        {suffix && <span className="text-ink-3">{suffix}</span>}
      </div>
      {error ? (
        <p className="px-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="px-1 text-xs text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}
