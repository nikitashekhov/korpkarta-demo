/** Catalog: Pro / Max 5× new accounts and 1-month renewals only. */

export type ClaudePlan = 'pro' | 'max5'
export type ClaudeSkuKind = 'new' | 'renew'
export type ClaudeMonths = 1

export interface ClaudeCatalogItem {
  sku: string
  kind: ClaudeSkuKind
  plan: ClaudePlan
  months: ClaudeMonths
  title: string
  description: string
  price_usdt: number
}

export const CLAUDE_CATALOG_VERSION = '94d580b6cb56ed26'
export const CLAUDE_CATALOG_CURRENCY = 'USDT'
export const CLAUDE_MAX_QUANTITY = 50

const NEW_DESC =
  'Готовый верифицированный аккаунт Claude с оплаченной подпиской и резидентским прокси под аккаунт. Выдаём логин, пароль и инструкцию по входу. Одна бесплатная замена, если аккаунт заблокируют.'

const RENEW_DESC =
  'Продление подписки и прокси на аккаунте, который уже куплен у нас. В заказе укажите код аккаунта (поле account), он есть в файле с доступами и в accounts[].code заказа.'

function item(
  sku: string,
  kind: ClaudeSkuKind,
  plan: ClaudePlan,
  months: ClaudeMonths,
  title: string,
  price_usdt: number,
): ClaudeCatalogItem {
  return {
    sku,
    kind,
    plan,
    months,
    title,
    description: kind === 'new' ? NEW_DESC : RENEW_DESC,
    price_usdt,
  }
}

export const CLAUDE_CATALOG: ClaudeCatalogItem[] = [
  item('pro-1m', 'new', 'pro', 1, 'Claude Pro', 299),
  item('max5-1m', 'new', 'max5', 1, 'Claude Max 5×', 399),
  item('renew-pro-1m', 'renew', 'pro', 1, 'Продление Claude Pro, 1 мес.', 49),
  item('renew-max5-1m', 'renew', 'max5', 1, 'Продление Claude Max 5×, 1 мес.', 149),
]

export function findClaudeSku(sku: string): ClaudeCatalogItem | undefined {
  return CLAUDE_CATALOG.find((i) => i.sku === sku)
}

export function renewSkuFor(plan: ClaudePlan, months: ClaudeMonths = 1): string {
  return `renew-${plan}-${months}m`
}

export const PLAN_LABEL: Record<ClaudePlan, string> = {
  pro: 'Claude Pro',
  max5: 'Claude Max 5×',
}
