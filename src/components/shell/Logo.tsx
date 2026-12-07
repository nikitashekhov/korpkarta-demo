export function Logo({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="leading-tight">
        <div className="text-[16px] font-bold tracking-tight">Корпкарта</div>
        <div className="text-xs font-medium leading-snug text-ink-3">
          Зарубежная карта и сервисы
          <br />
          для сотрудников
        </div>
      </div>
    </div>
  )
}
