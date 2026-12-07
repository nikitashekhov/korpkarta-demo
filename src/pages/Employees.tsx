import clsx from 'clsx'
import {
  CreditCard,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Search,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Avatar, Button, Chip, Field, Select, Switch, useToast } from '@/components/ui'
import { maskCard } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'
import type { Card, Member, MemberStatus } from '@/types'
import {
  ConfirmDialog,
  CreateDialog,
  EditDialog,
  InviteDialog,
  IssueCardDialog,
  LimitsDialog,
  TopupDialog,
} from './employees/dialogs'
import type { ConfirmKind } from './employees/dialogs'
import {
  ROLE_LABEL,
  ROLE_TONE,
  RowMenu,
  STATUS_LABEL,
  STATUS_TONE,
  pluralPeople,
} from './employees/shared'
import type { MenuEntry } from './employees/shared'

type StatusFilter = 'all' | MemberStatus

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Все статусы' },
  { value: 'invited', label: 'Приглашен' },
  { value: 'provisioned', label: 'Создан без входа в приложение' },
  { value: 'active', label: 'Активен' },
  { value: 'disabled', label: 'Отключен' },
]

type DialogState =
  | { kind: 'invite' }
  | { kind: 'create' }
  | { kind: 'edit'; memberId: string }
  | { kind: 'limits'; memberIds: string[] }
  | { kind: 'topup'; memberId: string }
  | { kind: 'issue'; memberId: string }
  | { kind: 'confirm'; action: ConfirmKind; memberIds: string[] }
  | null

export default function Employees() {
  const toast = useToast()
  const members = useDemoStore((s) => s.members)
  const cards = useDemoStore((s) => s.cards)
  const enableMember = useDemoStore((s) => s.enableMember)
  const updateMemberSettings = useDemoStore((s) => s.updateMemberSettings)

  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dialog, setDialog] = useState<DialogState>(null)

  // Open dialogs from ?invite=1 / ?create=1 and clear the query afterwards.
  useEffect(() => {
    const invite = searchParams.get('invite')
    const create = searchParams.get('create')
    if (!invite && !create) return
    if (invite) setDialog({ kind: 'invite' })
    else if (create) setDialog({ kind: 'create' })
    const next = new URLSearchParams(searchParams)
    next.delete('invite')
    next.delete('create')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  // Drop selection of members that no longer exist.
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(members.map((m) => m.id))
      const next = new Set([...prev].filter((id) => ids.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [members])

  const cardsByMember = useMemo(() => {
    const map = new Map<string, Card[]>()
    for (const c of cards) {
      if (c.status === 'closed') continue
      const list = map.get(c.memberId) ?? []
      list.push(c)
      map.set(c.memberId, list)
    }
    return map
  }, [cards])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members.filter((m) => {
      if (status !== 'all' && m.status !== status) return false
      if (!q) return true
      return [m.name, m.email, m.department, m.job].some((v) => v?.toLowerCase().includes(q))
    })
  }, [members, query, status])

  const selectable = filtered.filter((m) => m.role !== 'owner')
  const allSelected = selectable.length > 0 && selectable.every((m) => selected.has(m.id))
  const someSelected = selectable.some((m) => selected.has(m.id))
  const selectedIds = [...selected].filter((id) => members.some((m) => m.id === id && m.role !== 'owner'))

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelected) selectable.forEach((m) => next.delete(m.id))
      else selectable.forEach((m) => next.add(m.id))
      return next
    })

  const buildMenu = (m: Member): MenuEntry[] => {
    const memberCards = cardsByMember.get(m.id) ?? []
    const hasActiveCard = memberCards.some((c) => c.status === 'active')
    const entries: MenuEntry[] = [
      {
        key: 'edit',
        label: 'Редактировать сотрудника',
        icon: <Pencil size={16} />,
        onSelect: () => setDialog({ kind: 'edit', memberId: m.id }),
      },
      {
        key: 'limits',
        label: 'Настройки карт и лимиты',
        icon: <SlidersHorizontal size={16} />,
        onSelect: () => setDialog({ kind: 'limits', memberIds: [m.id] }),
      },
      hasActiveCard
        ? {
            key: 'topup',
            label: 'Пополнить карту',
            icon: <Wallet size={16} />,
            onSelect: () => setDialog({ kind: 'topup', memberId: m.id }),
          }
        : {
            key: 'issue',
            label: 'Выпустить карту',
            icon: <CreditCard size={16} />,
            onSelect: () => setDialog({ kind: 'issue', memberId: m.id }),
          },
    ]
    if (m.role === 'employee') {
      entries.push({
        key: 'link',
        label: 'Отправить ссылку в приложение',
        icon: <Link2 size={16} />,
        onSelect: () => toast.success(`Ссылка отправлена на ${m.email}`),
      })
    }
    if (m.status === 'disabled') {
      entries.push({
        key: 'enable',
        label: 'Включить',
        icon: <Power size={16} />,
        onSelect: () => {
          const res = enableMember(m.id)
          if (res.ok) toast.success(`Сотрудник ${m.name} включен`)
          else toast.error(res.error ?? 'Не удалось включить сотрудника')
        },
      })
    } else {
      entries.push({
        key: 'disable',
        label: 'Отключить',
        icon: <PowerOff size={16} />,
        onSelect: () => setDialog({ kind: 'confirm', action: 'disable', memberIds: [m.id] }),
      })
    }
    entries.push({
      key: 'delete',
      label: 'Удалить',
      icon: <Trash2 size={16} />,
      danger: true,
      onSelect: () => setDialog({ kind: 'confirm', action: 'delete', memberIds: [m.id] }),
    })
    return entries
  }

  const toggleSbp = (m: Member, value: boolean) => {
    const res = updateMemberSettings(m.id, { sbpEnabled: value })
    if (!res.ok) toast.error(res.error ?? 'Не удалось изменить СБП')
  }

  const editMember = dialog?.kind === 'edit' ? members.find((m) => m.id === dialog.memberId) : undefined
  const topupMember = dialog?.kind === 'topup' ? members.find((m) => m.id === dialog.memberId) : undefined
  const issueMember = dialog?.kind === 'issue' ? members.find((m) => m.id === dialog.memberId) : undefined
  const closeDialog = () => setDialog(null)

  return (
    <div>
      {/* Header */}
      <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          Сотрудники{' '}
          <span className="text-[20px] font-medium text-ink-3">
            {members.length} {pluralPeople(members.length)}
          </span>
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setDialog({ kind: 'create' })}>
            Создать пользователя
          </Button>
          <Button onClick={() => setDialog({ kind: 'invite' })}>
            <Plus size={18} />
            Пригласить
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Field
          className="flex-1"
          prefix={<Search size={18} />}
          placeholder="Поиск по имени, email, отделу, должности"
          aria-label="Поиск сотрудников"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          compact
          className="sm:w-[300px]"
          aria-label="Статус"
          value={status}
          options={STATUS_FILTER_OPTIONS}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
        />
      </div>

      {/* Bulk bar */}
      {selectedIds.length > 0 && (
        <div className="panel mb-4 flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="text-[15px] font-semibold">Выбрано: {selectedIds.length}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setDialog({ kind: 'limits', memberIds: selectedIds })}
            >
              <SlidersHorizontal size={14} />
              Настройки
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setDialog({ kind: 'confirm', action: 'disable', memberIds: selectedIds })}
            >
              <PowerOff size={14} />
              Отключить
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setDialog({ kind: 'confirm', action: 'delete', memberIds: selectedIds })}
            >
              <Trash2 size={14} />
              Удалить
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Сбросить
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--line-soft)] text-xs font-semibold text-ink-3">
                <th className="w-12 py-3 pl-5 pr-2">
                  <input
                    type="checkbox"
                    aria-label="Выбрать всех"
                    className="h-4 w-4 cursor-pointer accent-[var(--tint)]"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = !allSelected && someSelected
                    }}
                    disabled={selectable.length === 0}
                    onChange={toggleAll}
                  />
                </th>
                <th className="px-3 py-3 font-semibold">Сотрудник</th>
                <th className="px-3 py-3 font-semibold">Контакты</th>
                <th className="px-3 py-3 font-semibold">Статус</th>
                <th className="px-3 py-3 font-semibold">СБП</th>
                <th className="px-3 py-3 font-semibold">Карты</th>
                <th className="px-3 py-3 font-semibold">Расходы за месяц</th>
                <th className="py-3 pl-3 pr-5 text-right font-semibold">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center text-[15px] text-ink-3">
                    Сотрудники не найдены
                  </td>
                </tr>
              )}
              {filtered.map((m) => {
                const isOwner = m.role === 'owner'
                const memberCards = cardsByMember.get(m.id) ?? []
                const sub = [m.job, m.department].filter(Boolean).join(' · ')
                return (
                  <tr
                    key={m.id}
                    className={clsx(
                      'border-b border-[var(--line-soft)] last:border-b-0 align-middle transition-colors hover:bg-fill-soft',
                      selected.has(m.id) && 'bg-tint-soft hover:bg-tint-soft',
                    )}
                  >
                    <td className="py-3.5 pl-5 pr-2">
                      {!isOwner && (
                        <input
                          type="checkbox"
                          aria-label={`Выбрать ${m.name}`}
                          className="h-4 w-4 cursor-pointer accent-[var(--tint)]"
                          checked={selected.has(m.id)}
                          onChange={() => toggleOne(m.id)}
                        />
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} size={40} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[15px] font-semibold">{m.name}</span>
                            <Chip tone={ROLE_TONE[m.role]}>{ROLE_LABEL[m.role]}</Chip>
                          </div>
                          {sub && <div className="mt-0.5 truncate text-[13px] text-ink-3">{sub}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[14px]">
                      <div>{m.email}</div>
                      {(m.phone || m.telegram) && (
                        <div className="mt-0.5 text-[13px] text-ink-3">
                          {[m.phone, m.telegram].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <Chip tone={STATUS_TONE[m.status]}>{STATUS_LABEL[m.status]}</Chip>
                    </td>
                    <td className="px-3 py-3.5">
                      <Switch
                        checked={m.sbpEnabled ?? false}
                        onChange={(v) => toggleSbp(m, v)}
                        label={`СБП: ${m.name}`}
                      />
                    </td>
                    <td className="px-3 py-3.5">
                      {memberCards.length === 0 ? (
                        <span className="text-ink-3">—</span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {memberCards.map((c) => (
                            <div key={c.id} className="flex items-center gap-1.5 text-[13px]">
                              <CreditCard size={14} className="shrink-0 text-ink-3" />
                              <span className="font-medium">{c.name}</span>
                              <span className="tabular text-ink-3">{maskCard(c.last4)}</span>
                              {c.status === 'frozen' && <Chip tone="info">Заморожена</Chip>}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-ink-3">—</td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <RowMenu
                        disabled={isOwner}
                        title={isOwner ? 'Это ваш аккаунт' : 'Действия'}
                        trigger={<MoreHorizontal size={20} />}
                        entries={isOwner ? [] : buildMenu(m)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 px-1 text-[13px] text-ink-3">
        Расходы за месяц пока недоступны: данные о тратах по сотрудникам появятся после подключения
        реальных операций по картам.
      </p>

      {/* Dialogs */}
      {dialog?.kind === 'invite' && <InviteDialog onClose={closeDialog} />}
      {dialog?.kind === 'create' && <CreateDialog onClose={closeDialog} />}
      {editMember && <EditDialog member={editMember} onClose={closeDialog} />}
      {dialog?.kind === 'limits' && (
        <LimitsDialog
          memberIds={dialog.memberIds}
          onClose={() => {
            closeDialog()
          }}
        />
      )}
      {topupMember && <TopupDialog member={topupMember} onClose={closeDialog} />}
      {issueMember && <IssueCardDialog member={issueMember} onClose={closeDialog} />}
      {dialog?.kind === 'confirm' && (
        <ConfirmDialog
          kind={dialog.action}
          memberIds={dialog.memberIds}
          onClose={closeDialog}
          onDone={() => setSelected(new Set())}
        />
      )}
    </div>
  )
}
