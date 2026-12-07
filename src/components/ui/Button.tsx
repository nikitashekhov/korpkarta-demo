import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'md' | 'sm'
  block?: boolean
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-tint !text-white hover:brightness-110 active:brightness-95',
  secondary: 'bg-fill text-ink hover:bg-fill-strong',
  ghost: 'bg-transparent text-ink-2 hover:bg-fill-soft hover:text-ink',
  danger: 'bg-[var(--chip-danger-bg)] text-danger hover:brightness-110',
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-[background,filter,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
        size === 'md' ? 'h-11 px-5 text-[15px]' : 'h-8 rounded-[10px] px-3 text-[13px]',
        block && 'w-full',
        variants[variant],
        className,
      )}
      {...rest}
    />
  )
}
