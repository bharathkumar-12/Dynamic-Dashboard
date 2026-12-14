import { defineStore } from 'pinia'
import { computed, reactive, watch } from 'vue'
import { DIMENSIONS } from '@/lib/dataset.js'
import { DEFAULT_FILTERS, PERIODS, SLICE_KEYS, activeFilterCount } from '@/lib/filters.js'
import { load, save } from '@/lib/storage.js'

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Keep only values the app understands; anything else falls back to the default. */
export function sanitizeFilters(input = {}) {
  const out = { ...DEFAULT_FILTERS }
  if (PERIODS.some((p) => p.id === input.period)) out.period = input.period
  for (const key of ['from', 'to']) if (DATE.test(input[key] || '')) out[key] = input[key]
  for (const key of SLICE_KEYS) if (DIMENSIONS[key].values.includes(input[key])) out[key] = input[key]
  if (out.period !== 'custom') {
    out.from = ''
    out.to = ''
  }
  return out
}

export const FILTER_QUERY_KEYS = ['period', 'from', 'to', ...SLICE_KEYS]

export const useFiltersStore = defineStore('filters', () => {
  const defaultPeriod = load('settings', {}).defaultPeriod
  const filters = reactive(
    sanitizeFilters(load('filters', { period: PERIODS.some((p) => p.id === defaultPeriod) ? defaultPeriod : '90d' })),
  )

  /** Only the non-default values, for tidy shareable URLs. */
  const query = computed(() => {
    const q = {}
    for (const key of FILTER_QUERY_KEYS) if (filters[key] !== DEFAULT_FILTERS[key] && filters[key] !== '') q[key] = filters[key]
    return q
  })
  const activeCount = computed(() => activeFilterCount(filters))
  const isDefault = computed(() => Object.keys(query.value).length === 0)

  function apply(next) {
    Object.assign(filters, sanitizeFilters(next))
  }
  function reset() {
    apply({})
  }
  function setPeriod(id) {
    filters.period = id
    if (id !== 'custom') {
      filters.from = ''
      filters.to = ''
    }
  }

  watch(filters, () => save('filters', { ...filters }), { deep: true })

  return { filters, query, activeCount, isDefault, apply, reset, setPeriod }
})
