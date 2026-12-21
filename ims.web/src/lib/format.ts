const moneyFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const qtyFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })

/** 155005 → "155,005.00" */
export function formatMoney(value: number): string {
  return moneyFormat.format(value)
}

/** 2.5 → "2.5", 3 → "3" */
export function formatQty(value: number): string {
  return qtyFormat.format(value)
}

/** "2026-12-21" (DateOnly from the API) → "21 Dec 2026". Parsed as a local date, not UTC. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—"
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

/**
 * UTC timestamp from the API → local date and time.
 * SQL Server DATETIME2 comes back without a time zone ("2026-12-21T16:29:22"), so mark it as UTC.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—"
  const hasZone = /Z|[+-]\d{2}:\d{2}$/.test(value)
  return new Date(hasZone ? value : `${value}Z`).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** Today's date as "yyyy-MM-dd" in local time (for <input type="date">). */
export function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
