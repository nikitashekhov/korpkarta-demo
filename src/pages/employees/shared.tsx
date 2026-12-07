import clsx from 'clsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { CardDesign, MemberRole, MemberStatus } from '@/types'
import type { ChipTone } from '@/components/ui'

export const ROLE_LABEL: Record<MemberRole, string> = {
  owner: 'Владелец',
  admin: 'Администратор',
  employee: 'Сотрудник',
}

export const ROLE_TONE: Record<MemberRole, ChipTone> = {
  owner: 'info',
  admin: 'warning',
  employee: 'neutral',
}

export const STATUS_LABEL: Record<MemberStatus, string> = {
  invited: 'Приглашен',
  provisioned: 'Создан без входа в приложение',
  active: 'Активен',
  disabled: 'Отключен',
}

export const STATUS_TONE: Record<MemberStatus, ChipTone> = {
  invited: 'info',
  provisioned: 'warning',
  active: 'success',
  disabled: 'danger',
}

export const ROLE_OPTIONS = [
  { value: 'employee', label: 'Сотрудник' },
  { value: 'admin', label: 'Администратор' },
]

export const PURPOSE_OPTIONS = [
  { value: 'Другое', label: 'Другое' },
  { value: 'Подписки', label: 'Подписки' },
  { value: 'Поездки', label: 'Поездки' },
]

export const DESIGN_OPTIONS: { value: CardDesign; label: string; gradient: string }[] = [
  { value: 'business_graphite', label: 'Графит', gradient: 'linear-gradient(135deg,#4a4d55,#16171b)' },
  { value: 'business_ocean', label: 'Океан', gradient: 'linear-gradient(135deg,#2b8cff,#0a2f78)' },
  { value: 'business_obsidian', label: 'Титан', gradient: 'linear-gradient(135deg,#9aa0ad,#3a3e48)' },
  { value: 'business_bordeaux', label: 'Закат', gradient: 'linear-gradient(135deg,#ff7a45,#9d1b4f)' },
]

export function pluralPeople(n: number): string {
  const mod100 = n % 100
  const mod10 = n % 10
  if (mod100 >= 11 && mod100 <= 14) return 'человек'
  if (mod10 >= 2 && mod10 <= 4) return 'человека'
  return 'человек'
}

/** Parses a limit input: empty -> null, invalid -> undefined */
export function parseLimit(raw: string): number | null | undefined {
  const t = raw.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0) return undefined
  return n
}

export function limitToString(v: number | null | undefined): string {
  return v === null || v === undefined ? '' : String(v)
}

/* ------------------------------- row menu ----------------------------------- */

export interface MenuEntry {
  key: string
  label: string
  icon?: ReactNode
  danger?: boolean
  onSelect: () => void
}

const MENU_W = 272

export function RowMenu({
  trigger,
  entries,
  disabled,
  title,
}: {
  trigger: ReactNode
  entries: MenuEntry[]
  disabled?: boolean
  title?: string
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number }>({ left: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    const left = Math.max(8, Math.min(window.innerWidth - MENU_W - 8, r.right - MENU_W))
    const estimatedHeight = entries.length * 44 + 16
    if (r.bottom + estimatedHeight + 8 > window.innerHeight && r.top > estimatedHeight) {
      setPos({ left, bottom: window.innerHeight - r.top + 6 })
    } else {
      setPos({ left, top: r.bottom + 6 })
    }
  }, [open, entries.length])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return
      close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-full text-ink-2 transition hover:bg-fill disabled:pointer-events-auto disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: MENU_W }}
            className="fixed z-[55] flex flex-col rounded-2xl border border-[var(--panel-border)] bg-sheet p-1.5 shadow-sheet backdrop-blur-2xl [animation:fade-in_.12s_ease-out]"
          >
            {entries.map((e) => (
              <button
                key={e.key}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  e.onSelect()
                }}
                className={clsx(
                  'flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-fill-soft',
                  e.danger ? 'text-danger' : 'text-ink',
                )}
              >
                {e.icon && <span className="text-ink-3">{e.icon}</span>}
                {e.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
