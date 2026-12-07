import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { DemoBanner } from './DemoBanner'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar */}
        <div className="sticky top-0 hidden h-dvh w-[264px] shrink-0 p-3 lg:block">
          <div className="panel h-full overflow-y-auto">
            <Sidebar />
          </div>
        </div>

        {/* Mobile drawer */}
        {menuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-[var(--overlay)] [animation:fade-in_.2s_ease-out]"
              onClick={() => setMenuOpen(false)}
            />
            <div className="panel absolute inset-y-3 left-3 w-[264px] bg-sheet">
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenuOpen(true)} />
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-12 pt-2 sm:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
