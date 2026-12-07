import { ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CardDetailDialog, CardStatusChip, holderName } from '@/components/cards/CardDetailDialog'
import { CardThumb } from '@/components/cards/CardThumb'
import { IssueCardWizard } from '@/components/cards/IssueCardWizard'
import { PageTitle } from '@/components/shell/PageTitle'
import { Avatar, Button, Money, Switch } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'

export default function Cards() {
  const cards = useDemoStore((s) => s.cards)
  const members = useDemoStore((s) => s.members)
  const [params, setParams] = useSearchParams()
  const [hideInactive, setHideInactive] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  const issueOpen = params.get('issue') === '1'
  const setIssueOpen = (open: boolean) => {
    const next = new URLSearchParams(params)
    if (open) next.set('issue', '1')
    else next.delete('issue')
    setParams(next, { replace: true })
  }

  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const liveCount = cards.filter((c) => c.status !== 'closed').length

  const rows = useMemo(
    () =>
      cards
        .filter((c) => (hideInactive ? c.status === 'active' : true))
        .slice()
        .sort((a, b) => {
          const rank = (s: string) => (s === 'active' ? 0 : s === 'frozen' ? 1 : 2)
          return rank(a.status) - rank(b.status) || b.createdAt.localeCompare(a.createdAt)
        }),
    [cards, hideInactive],
  )

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle sub="Выпуск и средства на корпоративных картах сотрудников">Карты</PageTitle>
        <div className="mt-3 flex items-center gap-4">
          <label className="flex items-center gap-2.5 text-sm font-medium text-ink-2">
            <Switch checked={hideInactive} onChange={setHideInactive} label="Скрыть неактивные" />
            Скрыть неактивные
          </label>
          <Button onClick={() => setIssueOpen(true)}>
            <Plus size={18} /> Выпустить карту
          </Button>
        </div>
      </div>

      <p className="-mt-3 mb-4 text-sm text-ink-3">Карты: {liveCount} · без ограничений</p>

      <section className="panel overflow-hidden">
        {rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-ink-3">Карт пока нет</p>
        ) : (
          rows.map((card) => {
            const member = memberById.get(card.memberId)
            return (
              <button
                key={card.id}
                type="button"
                className="card-row"
                onClick={() => setOpenId(card.id)}
              >
                <CardThumb design={card.design} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold">{card.name}</div>
                  <div className="tabular text-[13px] text-ink-3">•••• {card.last4} · USD</div>
                </div>
                <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">
                  <Avatar name={member?.name ?? '?'} size={32} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold tracking-wide">
                      {holderName(member)}
                    </div>
                    <div className="truncate text-xs text-ink-3">{member?.name}</div>
                  </div>
                </div>
                <div className="hidden sm:block">
                  <CardStatusChip status={card.status} />
                </div>
                <Money value={card.balance} className="w-[110px] text-right text-[15px] font-semibold" />
                <ChevronRight size={18} className="shrink-0 text-ink-4" />
              </button>
            )
          })
        )}
      </section>

      <CardDetailDialog cardId={openId} onClose={() => setOpenId(null)} />
      <IssueCardWizard open={issueOpen} onClose={() => setIssueOpen(false)} onIssued={(c) => setOpenId(c.id)} />
    </>
  )
}
