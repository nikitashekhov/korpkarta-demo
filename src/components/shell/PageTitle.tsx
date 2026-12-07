import type { ReactNode } from 'react'

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6 mt-2">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight">{children}</h1>
      {sub && <p className="mt-1 text-[15px] text-ink-2">{sub}</p>}
    </div>
  )
}
