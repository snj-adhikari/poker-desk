export interface LedgerRow {
  at: Date
  blind: number
  winnings: number
}

export interface EstimateRow {
  value: string
  finalValue: string
}

export interface NetPoint {
  label: string
  value: number
}

export interface MonthResult {
  label: string
  played: number
  won: number
  rate: number
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

const dayKey = (d: Date) =>
  `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`

const monthKey = (d: Date) =>
  `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`

export function winRate(played: number, won: number) {
  return played > 0 ? Math.round((won / played) * 100) : 0
}

export function cumulativeNet(rows: LedgerRow[]): NetPoint[] {
  const byDay = new Map<string, number>()
  let running = 0
  for (const row of [...rows].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    running += row.winnings - row.blind
    byDay.set(dayKey(row.at), running)
  }
  return [...byDay].map(([label, value]) => ({ label, value }))
}

export function monthlyResults(rows: LedgerRow[]): MonthResult[] {
  const byMonth = new Map<string, { played: number; won: number }>()
  for (const row of [...rows].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    const key = monthKey(row.at)
    const entry = byMonth.get(key) ?? { played: 0, won: 0 }
    entry.played += 1
    if (row.winnings > row.blind) entry.won += 1
    byMonth.set(key, entry)
  }
  return [...byMonth].map(([label, { played, won }]) => ({
    label,
    played,
    won,
    rate: winRate(played, won),
  }))
}

export function summariseEstimates(rows: EstimateRow[]) {
  let exact = 0
  let deviationTotal = 0
  let measured = 0
  for (const { value, finalValue } of rows) {
    if (value === finalValue) exact += 1
    const a = Number(value)
    const b = Number(finalValue)
    if (Number.isFinite(a) && Number.isFinite(b)) {
      deviationTotal += Math.abs(a - b)
      measured += 1
    }
  }
  return {
    exactMatches: exact,
    averageDeviation: measured
      ? Math.round((deviationTotal / measured) * 10) / 10
      : null,
  }
}

export function sortDistribution(rows: { value: string; count: number }[]) {
  return [...rows].sort((a, b) => {
    const an = Number(a.value)
    const bn = Number(b.value)
    const aNum = Number.isFinite(an)
    const bNum = Number.isFinite(bn)
    if (aNum && bNum) return an - bn
    if (aNum) return -1
    if (bNum) return 1
    return a.value.localeCompare(b.value)
  })
}
