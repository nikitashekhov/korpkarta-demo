import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/shell/AppShell'
import { ToastProvider } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'
import Accept from '@/pages/Accept'
import Account from '@/pages/Account'
import Cards from '@/pages/Cards'
import ClaudeAccounts from '@/pages/ClaudeAccounts'
import Codes from '@/pages/Codes'
import Employees from '@/pages/Employees'
import Faq from '@/pages/Faq'
import Forgot from '@/pages/Forgot'
import Login from '@/pages/Login'
import Overview from '@/pages/Overview'
import Support from '@/pages/Support'
import Transactions from '@/pages/Transactions'

/** Gate for authenticated routes. The demo auto-creates a session when missing. */
function Protected() {
  const session = useDemoStore((s) => s.session)
  const ensureSession = useDemoStore((s) => s.ensureSession)

  useEffect(() => {
    if (!session) ensureSession()
  }, [session, ensureSession])

  if (!session) return null
  return <Outlet />
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/accept" element={<Accept />} />

          <Route element={<Protected />}>
            <Route element={<AppShell />}>
              <Route index element={<Overview />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/cards" element={<Cards />} />
              <Route path="/claude" element={<ClaudeAccounts />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/account" element={<Account />} />
              <Route path="/codes" element={<Codes />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="/support" element={<Support />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}
