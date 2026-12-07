import { formatDate, formatRub, formatUsd } from '@/lib/format'
import type { CompanyInfo, Invoice } from '@/types'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Builds a printable HTML invoice (demo only). */
export function buildInvoiceHtml(invoice: Invoice, company: CompanyInfo): string {
  const status =
    invoice.status === 'paid'
      ? 'Зачислен'
      : invoice.status === 'cancelled'
        ? 'Отменен'
        : 'Ожидает оплаты'
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Счет №${esc(invoice.number)}</title>
<style>
  *{box-sizing:border-box}
  body{font-family:Inter,-apple-system,"Segoe UI",Arial,sans-serif;color:#101012;margin:0;background:#f4f5f8}
  .demo{background:#fff3e0;color:#9a4a0c;border-bottom:1px solid #f5c28a;padding:10px 24px;font-size:14px;font-weight:600;text-align:center}
  .page{max-width:760px;margin:24px auto;background:#fff;padding:48px;border-radius:12px;box-shadow:0 8px 32px rgba(16,24,40,.08)}
  h1{font-size:26px;margin:0 0 4px}
  .muted{color:#6b6b73;font-size:14px}
  table{width:100%;border-collapse:collapse;margin-top:28px;font-size:14px}
  th,td{text-align:left;padding:12px 10px;border-bottom:1px solid #e6e6ea}
  th{color:#6b6b73;font-weight:500}
  td.r,th.r{text-align:right}
  .total{margin-top:20px;text-align:right;font-size:18px;font-weight:700}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px;font-size:14px}
  .grid b{display:block;margin-bottom:4px}
  .stamp{display:inline-block;margin-top:24px;padding:4px 12px;border:2px solid #9a4a0c;color:#9a4a0c;border-radius:8px;font-weight:700;letter-spacing:.08em;font-size:13px}
  @media print{.demo{display:none}body{background:#fff}.page{box-shadow:none;margin:0}}
</style>
</head>
<body>
<div class="demo">ДЕМО: это учебный документ, он не является платежным и не требует оплаты</div>
<div class="page">
  <h1>Счет на оплату №${esc(invoice.number)}</h1>
  <div class="muted">от ${esc(formatDate(invoice.createdAt, 'long'))}</div>
  <div class="grid">
    <div><b>Получатель</b>Корпкарта (демо)<br>support@virtualcards.store</div>
    <div><b>Плательщик</b>${esc(company.name)}<br>ИНН ${esc(company.inn)}</div>
  </div>
  <table>
    <thead><tr><th>Наименование</th><th class="r">Курс</th><th class="r">К зачислению</th><th class="r">Сумма</th></tr></thead>
    <tbody><tr>
      <td>Пополнение баланса компании</td>
      <td class="r">${esc(formatRub(invoice.fx))}</td>
      <td class="r">${esc(formatUsd(invoice.amountUsd))}</td>
      <td class="r">${esc(formatRub(invoice.amountRub))}</td>
    </tr></tbody>
  </table>
  <div class="total">Итого к оплате: ${esc(formatRub(invoice.amountRub))}</div>
  <div class="stamp">${esc(status.toUpperCase())}</div>
</div>
</body>
</html>`
}

/** Opens the invoice document in a new tab via a blob URL. Returns false if blocked. */
export function openInvoiceDocument(invoice: Invoice, company: CompanyInfo): boolean {
  const blob = new Blob([buildInvoiceHtml(invoice, company)], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const win = window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return !!win
}
