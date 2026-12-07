import type { ReactNode } from 'react'

export function AuthLayout({
  title,
  children,
  brand = true,
}: {
  title: string
  children?: ReactNode
  brand?: boolean
}) {
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="panel w-full max-w-[420px] p-8">
        {brand && (
          <div className="mb-5 leading-tight">
            <div className="text-[16px] font-bold tracking-tight">Корпкарта</div>
            <div className="mt-0.5 text-xs font-medium text-ink-3">
              Зарубежная карта и сервисы
              <br />
              для сотрудников
            </div>
          </div>
        )}
        <h1 className="mb-6 text-[28px] font-bold tracking-tight">{title}</h1>
        {children}
      </div>
    </div>
  )
}
