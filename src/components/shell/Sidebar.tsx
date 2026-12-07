import clsx from 'clsx'
import { NavLink } from 'react-router-dom'
import { Switch } from '@/components/ui'
import { useTheme } from '@/lib/useTheme'
import { Logo } from './Logo'
import { NAV_FOOTER, NAV_ITEMS } from './nav'

function NavList({
  items,
  onNavigate,
}: {
  items: typeof NAV_ITEMS
  onNavigate?: () => void
}) {
  return (
    <div className="flex flex-col gap-1">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            clsx(
              'flex h-[42px] items-center gap-3 rounded-[14px] px-3 text-[15px] transition-colors',
              isActive
                ? 'bg-[var(--fill)] font-semibold text-[var(--ink)]'
                : 'font-normal text-[var(--ink-2)] hover:bg-[var(--fill-soft)] hover:text-[var(--ink)]',
            )
          }
        >
          <Icon size={20} strokeWidth={1.9} />
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </div>
  )
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'

  return (
    <aside className="flex h-full w-full flex-col gap-5 p-4">
      <Logo className="px-2 pt-1" />

      <nav className="flex flex-1 flex-col" aria-label="Разделы">
        <NavList items={NAV_ITEMS} onNavigate={onNavigate} />
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <nav aria-label="Справка">
          <NavList items={NAV_FOOTER} onNavigate={onNavigate} />
        </nav>

        <div className="flex items-center gap-3 rounded-[14px] px-3 py-2 text-[15px] text-[var(--ink-2)]">
          <span className="flex-1">Темная тема</span>
          <Switch checked={dark} onChange={toggle} label="Темная тема" />
        </div>

        <p className="px-3 pb-1 text-[12px] text-[var(--ink-3)]">сборка local</p>
      </div>
    </aside>
  )
}
