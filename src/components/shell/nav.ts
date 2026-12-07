import {
  ArrowLeftRight,
  Bot,
  CircleHelp,
  CreditCard,
  KeyRound,
  LayoutGrid,
  LifeBuoy,
  Users,
  Wallet,
} from 'lucide-react'
import type { ComponentType } from 'react'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Обзор', icon: LayoutGrid, end: true },
  { to: '/employees', label: 'Сотрудники', icon: Users },
  { to: '/cards', label: 'Карты', icon: CreditCard },
  { to: '/claude', label: 'Claude', icon: Bot },
  { to: '/transactions', label: 'Транзакции', icon: ArrowLeftRight },
  { to: '/account', label: 'Счет', icon: Wallet },
  { to: '/codes', label: 'Коды', icon: KeyRound },
]

export const NAV_FOOTER: NavItem[] = [
  { to: '/faq', label: 'Вопросы и ответы', icon: CircleHelp },
  { to: '/support', label: 'Поддержка', icon: LifeBuoy },
]
