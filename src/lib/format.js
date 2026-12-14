export const fmtInt = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en-US'))

export function fmtPct(rate, digits = 1) {
  return rate == null || Number.isNaN(rate) ? '–' : `${rate.toFixed(digits)}%`
}

/** Signed percentage-point difference, e.g. "+2.4 pts". */
export function fmtPts(delta, digits = 1) {
  if (delta == null) return '–'
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : ''
  return `${sign}${Math.abs(delta).toFixed(digits)} pts`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-03-09" -> "9 Mar 2026". Pure string work, so no timezone surprises. */
export function fmtDate(iso, { year = true } = {}) {
  if (!iso) return '–'
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`
}

export function fmtMonth(key) {
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS[m - 1]} ’${String(y).slice(2)}`
}
