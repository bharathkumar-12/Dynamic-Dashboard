import { computed } from 'vue'
import { getDataset } from '@/lib/dataset.js'
import { applyFilters, describeFilters, previousWindow, resolveWindow } from '@/lib/filters.js'
import { buildInsights } from '@/lib/insights.js'
import { KPIS, buildSeries, compareRates, computeKpi } from '@/lib/kpis.js'
import { useFiltersStore } from '@/stores/filters.js'

/** Everything the KPI screens derive from the dataset + current filters. */
export function useDashboard() {
  const store = useFiltersStore()
  const { cycles, endDate } = getDataset()

  const window = computed(() => resolveWindow(store.filters, endDate))
  const prevWindow = computed(() => previousWindow(window.value))
  const current = computed(() => applyFilters(cycles, store.filters, { window: window.value }))
  const previous = computed(() => (prevWindow.value ? applyFilters(cycles, store.filters, { window: prevWindow.value }) : null))
  const description = computed(() => describeFilters(store.filters))

  const cards = computed(() =>
    KPIS.map((def) => {
      const cur = computeKpi(def, current.value)
      const prev = previous.value ? computeKpi(def, previous.value) : null
      return { def, cur, prev, change: compareRates(def, cur, prev), series: buildSeries(def, current.value, window.value) }
    }),
  )

  const summary = computed(() => {
    const withData = cards.value.filter((c) => c.cur.status !== 'nodata')
    const count = (s) => withData.filter((c) => c.cur.status === s).length
    return {
      cycles: current.value.length,
      oocytes: current.value.reduce((s, c) => s + c.oocytes, 0),
      tracked: withData.length,
      benchmark: count('benchmark'),
      competent: count('competent'),
      below: count('below'),
    }
  })

  const insights = computed(() =>
    buildInsights({ cycles, filters: store.filters, window: window.value }),
  )

  return { cycles, endDate, store, window, prevWindow, current, previous, description, cards, summary, insights }
}
