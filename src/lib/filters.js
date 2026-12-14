import { addDays } from './dataset.js'

export const PERIODS = [
  { id: '30d', label: '30 days', days: 30 },
  { id: '90d', label: '90 days', days: 90 },
  { id: '180d', label: '6 months', days: 180 },
  { id: '365d', label: '12 months', days: 365 },
  { id: 'all', label: 'All time', days: null },
  { id: 'custom', label: 'Custom', days: null },
]

export const DEFAULT_FILTERS = Object.freeze({
  period: '90d',
  from: '',
  to: '',
  clinic: 'All',
  embryologist: 'All',
  ageGroup: 'All',
  method: 'All',
  source: 'All',
  cryo: 'All',
})

export const SLICE_KEYS = ['clinic', 'embryologist', 'ageGroup', 'method', 'source', 'cryo']

/** Inclusive date window for the current period. `from: null` means unbounded. */
export function resolveWindow(filters, today) {
  if (filters.period === 'custom') {
    const to = filters.to || today
    const from = filters.from || null
    return from && from > to ? { from: to, to: from } : { from, to }
  }
  const p = PERIODS.find((x) => x.id === filters.period)
  if (!p || !p.days) return { from: null, to: today }
  return { from: addDays(today, -(p.days - 1)), to: today }
}

/** The equally long window directly before `win`, or null when unbounded. */
export function previousWindow(win) {
  if (!win.from) return null
  const len = (Date.parse(win.to) - Date.parse(win.from)) / 86_400_000 + 1
  return { from: addDays(win.from, -len), to: addDays(win.from, -1) }
}

/**
 * Apply every filter. `except` skips slice filters (used by breakdowns, which
 * compare the values of one dimension and so must ignore that dimension's filter).
 */
export function applyFilters(cycles, filters, { window, except = [] } = {}) {
  const active = SLICE_KEYS.filter((k) => !except.includes(k) && filters[k] && filters[k] !== 'All')
  const { from, to } = window
  return cycles.filter((c) => {
    if (from && c.date < from) return false
    if (c.date > to) return false
    for (const k of active) if (c[k] !== filters[k]) return false
    return true
  })
}

export function activeFilterCount(filters) {
  return SLICE_KEYS.filter((k) => filters[k] !== 'All').length
}

/** Plain-language summary, e.g. "Clinic 2 · ICSI · last 90 days". */
export function describeFilters(filters) {
  const parts = SLICE_KEYS.filter((k) => filters[k] !== 'All').map((k) => filters[k])
  const p = PERIODS.find((x) => x.id === filters.period)
  parts.push(
    filters.period === 'custom'
      ? `${filters.from || 'start'} → ${filters.to || 'today'}`
      : filters.period === 'all'
        ? 'all time'
        : `last ${p.label.toLowerCase()}`,
  )
  return parts.join(' · ')
}
