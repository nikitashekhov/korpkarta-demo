import { LogOut, Menu } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Chip } from '@/components/ui'
import { selectCurrentMember, useDemoStore } from '@/store/demoStore'

const ROLE_LABEL = { owner: 'Владелец', admin: 'Администратор', employee: 'Сотрудник' } as const

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const company = useDemoStore((s) => s.company)
  const me = useDemoStore(selectCurrentMember)
  const logout = useDemoStore((s) => s.logout)
  const navigate = useNavigate()

  return (
    <header className="glass mx-3 mt-3 flex h-14 items-center gap-3 rounded-full px-4 sm:mx-4 sm:px-5">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Меню"
        className="grid h-10 w-10 place-items-center rounded-full bg-[var(--fill)] text-[var(--ink-2)] lg:hidden"
      >
        <Menu size={20} />
      </button>

      <div className="min-w-0 truncate text-[15px] font-semibold tracking-tight">
        {company.name}
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="hidden text-[15px] font-medium sm:inline">{me?.name}</span>
          {me && <Chip tone="info">{ROLE_LABEL[me.role]}</Chip>}
        </div>
        <button
          type="button"
          aria-label="Выйти"
          title="Выйти"
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="grid h-9 w-9 place-items-center rounded-full text-[var(--ink-3)] transition hover:bg-[var(--fill)] hover:text-[var(--ink)]"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}
