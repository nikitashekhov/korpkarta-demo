const usdFmt = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const rubFmt = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatUsd(value: number, opts: { sign?: boolean } = {}): string {
  const abs = usdFmt.format(Math.abs(value))
  const sign = value < 0 ? '−' : opts.sign && value > 0 ? '+' : ''
  return `${sign}$${abs}`
}

export function formatRub(value: number, opts: { sign?: boolean } = {}): string {
  const abs = rubFmt.format(Math.abs(value))
  const sign = value < 0 ? '−' : opts.sign && value > 0 ? '+' : ''
  return `${sign}${abs} ₽`
}

export function formatDate(
  iso: string | Date,
  mode: 'short' | 'long' | 'datetime' | 'time' = 'short',
): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(d.getTime())) return ''
  switch (mode) {
    case 'long':
      return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    case 'datetime':
      return d.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    case 'time':
      return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    default:
      return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const RU_LAT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y',
  ь: '', э: 'e', ю: 'yu', я: 'ya',
}

export function transliterateRuToLat(input: string): string {
  let out = ''
  for (const ch of input) {
    const lower = ch.toLowerCase()
    const mapped = RU_LAT[lower]
    if (mapped === undefined) {
      out += ch
    } else if (ch !== lower && mapped) {
      out += mapped[0].toUpperCase() + mapped.slice(1)
    } else {
      out += mapped
    }
  }
  return out
}

export function maskCard(last4: string): string {
  return `****${last4}`
}

/** Russian plural form: plural(1, ['карта','карты','карт']) -> 'карта'. */
export function plural(n: number, forms: [one: string, few: string, many: string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last > 1 && last < 5) return forms[1]
  if (last === 1) return forms[0]
  return forms[2]
}

/** Exchange rate with two decimals and a comma: 92,40 */
export function formatFx(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}
