import { KeyRound, Smartphone } from 'lucide-react'
import { PageTitle } from '@/components/shell/PageTitle'

export default function Codes() {
  return (
    <>
      <PageTitle sub="Коды подтверждения 3-D Secure и SMS от банков и сервисов, на которые выпущены карты компании">
        Коды
      </PageTitle>

      <section className="panel grid place-items-center px-6 py-16 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-soft text-tint">
          <KeyRound size={28} />
        </span>
        <h2 className="mt-5 text-xl font-bold tracking-tight">Кодов пока нет</h2>
        <p className="mt-2 max-w-[440px] text-[15px] text-ink-2">
          Когда сервис попросит подтвердить платеж или привязку карты, код придет сюда. Он появится автоматически, обновлять страницу не нужно.
        </p>
      </section>

      <div className="mt-4 flex items-start gap-3 rounded-control bg-fill-soft px-4 py-3.5 text-sm text-ink-2">
        <Smartphone size={18} className="mt-0.5 shrink-0 text-ink-3" />
        <p>
          Страница сама проверяет новые коды каждые несколько секунд. Те же коды видит сотрудник в приложении Корпкарты на app.virtualcards.store, поэтому он может подтвердить платеж и без вас.
        </p>
      </div>
    </>
  )
}
