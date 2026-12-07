import clsx from 'clsx'
import { ChevronDown, Mail, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PageTitle } from '@/components/shell/PageTitle'
import faqData from '@/data/faq.json'

interface FaqLink {
  to: string
  label: string
}
interface FaqTable {
  columns: string[]
  rows: string[][]
}
interface FaqItem {
  id: string
  q: string
  a?: string[]
  steps?: string[]
  table?: FaqTable
  links?: FaqLink[]
  example?: string
  support?: boolean
}
interface FaqCategory {
  id: string
  title: string
  items: FaqItem[]
}

const CATEGORIES = faqData as FaqCategory[]

const SUPPORT_EMAIL = 'support@virtualcards.store'

function matches(item: FaqItem, q: string): boolean {
  if (!q) return true
  const hay = [
    item.q,
    ...(item.a ?? []),
    ...(item.steps ?? []),
    item.example ?? '',
    ...(item.table ? [...item.table.columns, ...item.table.rows.flat()] : []),
    ...(item.links ?? []).map((l) => l.label),
  ]
    .join('\n')
    .toLowerCase()
  return q.split(/\s+/).every((word) => hay.includes(word))
}

function FaqEntry({
  item,
  open,
  onToggle,
}: {
  item: FaqItem
  open: boolean
  onToggle: (open: boolean) => void
}) {
  return (
    <details
      id={item.id}
      open={open}
      onToggle={(e) => {
        const next = (e.currentTarget as HTMLDetailsElement).open
        if (next !== open) onToggle(next)
      }}
      className="group scroll-mt-6 border-b border-line-soft last:border-0"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-[15px] font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{item.q}</span>
        <ChevronDown
          size={18}
          className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180"
        />
      </summary>

      <div className="flex flex-col gap-3 pb-5 text-[15px] leading-relaxed text-ink-2">
        {item.a?.map((p, i) => <p key={i}>{p}</p>)}

        {item.steps && (
          <ol className="flex flex-col gap-2">
            {item.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-tint-soft text-xs font-bold text-tint">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">{step}</span>
              </li>
            ))}
          </ol>
        )}

        {item.table && (
          <div className="overflow-x-auto rounded-control border border-line">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead>
                <tr className="bg-fill-soft text-ink">
                  {item.table.columns.map((c, i) => (
                    <th key={i} className="px-3.5 py-2.5 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {item.table.rows.map((row, ri) => (
                  <tr key={ri} className="border-t border-line-soft align-top">
                    {row.map((cell, ci) => (
                      <td key={ci} className={clsx('px-3.5 py-2.5', ci === 0 && 'font-medium text-ink')}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {item.example && (
          <blockquote className="rounded-control border-l-4 border-tint bg-fill-soft px-4 py-3 text-ink">
            {item.example}
          </blockquote>
        )}

        {(item.links?.length || item.support) && (
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium">
            {item.links?.map((l) => (
              <Link key={l.to + l.label} to={l.to} className="text-tint hover:underline">
                {l.label} →
              </Link>
            ))}
            {item.support && (
              <Link to="/support" className="text-tint hover:underline">
                Написать в поддержку →
              </Link>
            )}
          </div>
        )}
      </div>
    </details>
  )
}

export default function Faq() {
  const { hash } = useLocation()
  const [query, setQuery] = useState('')
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set())
  const [activeCat, setActiveCat] = useState<string>(CATEGORIES[0]?.id ?? '')

  const q = query.trim().toLowerCase()

  const filtered = useMemo(
    () =>
      CATEGORIES.map((c) => ({ ...c, items: c.items.filter((i) => matches(i, q)) })).filter(
        (c) => c.items.length > 0,
      ),
    [q],
  )
  const total = filtered.reduce((n, c) => n + c.items.length, 0)

  // Hash navigation: #item-id opens the item, #category-id scrolls to the section.
  useEffect(() => {
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    if (!id) return
    const cat = CATEGORIES.find((c) => c.id === id)
    const targetId = cat ? `section-${cat.id}` : id
    if (!cat) {
      if (!CATEGORIES.some((c) => c.items.some((i) => i.id === id))) return
      setQuery('')
      setOpenIds((prev) => new Set(prev).add(id))
    } else {
      setActiveCat(cat.id)
    }
    const t = setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => clearTimeout(t)
  }, [hash])

  // Highlight the category currently in view.
  useEffect(() => {
    const els = filtered
      .map((c) => document.getElementById(`section-${c.id}`))
      .filter((el): el is HTMLElement => !!el)
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible) setActiveCat(visible.target.id.replace('section-', ''))
      },
      { rootMargin: '0px 0px -70% 0px' },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [filtered])

  const setItemOpen = (id: string, open: boolean) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })

  const goToCategory = (id: string) => {
    setActiveCat(id)
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageTitle sub="Ответы на частые вопросы о сотрудниках, картах, лимитах и балансе">
        Вопросы и ответы
      </PageTitle>

      <div className="relative mb-6">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            const value = e.target.value
            setQuery(value)
            // Auto-expand when the search narrows down to a few answers.
            const needle = value.trim().toLowerCase()
            if (!needle) return
            const hits = CATEGORIES.flatMap((c) => c.items).filter((i) => matches(i, needle))
            if (hits.length > 0 && hits.length <= 3) setOpenIds(new Set(hits.map((i) => i.id)))
          }}
          placeholder="Поиск по вопросам"
          aria-label="Поиск по вопросам"
          className="h-12 w-full rounded-control border border-transparent bg-fill-soft pl-11 pr-4 text-[15px] outline-none transition-colors placeholder:text-ink-4 focus:border-tint focus:bg-transparent"
        />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="lg:sticky lg:top-4 lg:w-[260px] lg:shrink-0">
          <nav
            aria-label="Категории"
            className="panel flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible"
          >
            {filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => goToCategory(c.id)}
                className={clsx(
                  'flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-[12px] px-3.5 py-2.5 text-left text-sm font-medium transition-colors',
                  activeCat === c.id ? 'bg-tint-soft text-tint' : 'text-ink-2 hover:bg-fill-soft hover:text-ink',
                )}
              >
                <span>{c.title}</span>
                <span className="tabular text-xs text-ink-3">{c.items.length}</span>
              </button>
            ))}
            {filtered.length === 0 && <span className="px-3.5 py-2.5 text-sm text-ink-3">Нет категорий</span>}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          {total === 0 ? (
            <div className="panel px-6 py-12 text-center">
              <h2 className="text-lg font-bold">Ничего не найдено</h2>
              <p className="mt-1 text-sm text-ink-2">
                Попробуйте другие слова или{' '}
                <Link to="/support" className="text-tint hover:underline">
                  напишите в поддержку
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {filtered.map((c) => (
                <section key={c.id} id={`section-${c.id}`} className="scroll-mt-6">
                  <h2 className="mb-2 px-1 text-xl font-bold tracking-tight">{c.title}</h2>
                  <div className="panel px-5 sm:px-6">
                    {c.items.map((item) => (
                      <FaqEntry
                        key={item.id}
                        item={item}
                        open={openIds.has(item.id)}
                        onToggle={(o) => setItemOpen(item.id, o)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <footer className="mt-8 flex flex-col gap-1 rounded-control bg-fill-soft px-5 py-4 text-sm text-ink-2">
            <span className="font-semibold text-ink">Не нашли ответ?</span>
            <span>
              Напишите на{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex items-center gap-1 font-medium text-tint hover:underline">
                <Mail size={14} />
                {SUPPORT_EMAIL}
              </a>{' '}
              или в{' '}
              <Link to="/support" className="font-medium text-tint hover:underline">
                чат поддержки
              </Link>
              .
            </span>
          </footer>
        </div>
      </div>
    </>
  )
}
