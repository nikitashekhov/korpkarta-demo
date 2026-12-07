import { FlaskConical } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, useToast } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'

export function DemoBanner() {
  const resetDemo = useDemoStore((s) => s.resetDemo)
  const navigate = useNavigate()
  const toast = useToast()

  return (
    <div className="flex items-center gap-3 border-b border-[var(--chip-warning-bg)] bg-[var(--chip-warning-bg)] px-4 py-2 text-[13px] sm:px-8">
      <FlaskConical size={16} className="shrink-0 text-[var(--chip-warning)]" />
      <p className="min-w-0 flex-1 font-medium text-ink">
        Демо-кабинет: компания, сотрудники и карты ненастоящие, деньги не списываются
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          resetDemo()
          toast.success('Демо сброшено')
          navigate('/login', { replace: true })
        }}
      >
        Сбросить демо
      </Button>
    </div>
  )
}
