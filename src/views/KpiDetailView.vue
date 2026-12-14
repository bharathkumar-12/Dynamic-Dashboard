<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ActionDialog from '@/components/ActionDialog.vue'
import AppIcon from '@/components/AppIcon.vue'
import BreakdownChart from '@/components/BreakdownChart.vue'
import FilterBar from '@/components/FilterBar.vue'
import SeriesTable from '@/components/SeriesTable.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useDashboard } from '@/composables/useDashboard.js'
import { downloadCsv, toCsv } from '@/lib/csv.js'
import { DIMENSIONS } from '@/lib/dataset.js'
import { applyFilters } from '@/lib/filters.js'
import { fmtDate, fmtInt, fmtPct, fmtPts } from '@/lib/format.js'
import { SERIES_CSV_HEADERS, buildBreakdown, getKpi, limitText, seriesCsvRows } from '@/lib/kpis.js'
import { useActionsStore } from '@/stores/actions.js'
import { useSettingsStore } from '@/stores/settings.js'

const TrendChart = defineAsyncComponent(() => import('@/components/TrendChart.vue'))

const route = useRoute()
const router = useRouter()
const settings = useSettingsStore()
const actions = useActionsStore()
const { cycles, store, window, prevWindow, cards } = useDashboard()

const def = computed(() => getKpi(route.params.id))
watch(def, (d) => { if (!d) router.replace({ name: 'not-found', params: { pathMatch: 'kpi' } }) }, { immediate: true })

const card = computed(() => cards.value.find((c) => c.def.id === route.params.id))
const hasData = computed(() => card.value?.cur.status !== 'nodata')

const showLimits = ref(settings.controlLimits)
const dim = ref('clinic')
const breakdown = computed(() =>
  def.value ? buildBreakdown(def.value, applyFilters(cycles, store.filters, { window: window.value, except: [dim.value] }), dim.value) : [],
)
const flagged = computed(() => card.value.series.points.filter((p) => p.outOfControl))
const linked = computed(() => actions.forKpi(route.params.id))
const dialogOpen = ref(false)

const changeText = computed(() => {
  const c = card.value?.change
  if (!c) return 'No earlier period to compare'
  return c.tone === 'flat' ? 'No change vs previous period' : `${fmtPts(c.delta)} vs previous period`
})
const suggestion = computed(() => (card.value && def.value ? `Investigate ${def.value.short.toLowerCase()} (${fmtPct(card.value.cur.rate)})` : ''))

function exportCsv() {
  downloadCsv(`${def.value.id}.csv`, toCsv(SERIES_CSV_HEADERS, seriesCsvRows(card.value.series.points)))
}
</script>

<template>
  <div v-if="def && card" class="space-y-6">
    <header class="space-y-3">
      <RouterLink :to="{ name: 'overview', query: store.query }" class="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <AppIcon name="chevron-left" :size="16" /> Overview
      </RouterLink>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">{{ def.title }}</h1>
          <p class="mt-1 text-sm text-muted">{{ def.definition }}</p>
        </div>
        <div class="flex gap-2">
          <button class="btn" :disabled="!hasData" @click="exportCsv"><AppIcon name="download" :size="16" /> Export CSV</button>
          <button class="btn btn-primary" @click="dialogOpen = true"><AppIcon name="plus" :size="16" /> Corrective action</button>
        </div>
      </div>
    </header>

    <FilterBar :window="window" :prev-window="prevWindow" />

    <section v-if="!hasData" class="card px-6 py-12 text-center">
      <h2 class="text-lg font-semibold">No data for this selection</h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-muted">
        <template v-if="def.scope === 'icsi'">This indicator only applies to ICSI cycles, and the current filters exclude them.</template>
        <template v-else>No cycles match the current filters.</template>
      </p>
      <button class="btn btn-primary mt-4" @click="store.reset()">Reset filters</button>
    </section>

    <template v-else>
      <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Current value">
        <div class="card p-4 lg:col-span-2">
          <div class="flex items-start justify-between gap-3">
            <p class="num text-5xl font-medium tracking-tight">{{ fmtPct(card.cur.rate) }}</p>
            <StatusBadge :status="card.cur.status" />
          </div>
          <p class="mt-3 text-sm text-muted">{{ changeText }}</p>
          <p v-if="card.cur.ci" class="mt-1 text-xs text-muted">
            95% confidence interval <span class="num text-ink">{{ fmtPct(card.cur.ci[0]) }} – {{ fmtPct(card.cur.ci[1]) }}</span>
            <span v-if="card.cur.lowN" class="text-warn"> · small sample</span>
          </p>
        </div>
        <div class="card p-4">
          <p class="label">Observed</p>
          <p class="num text-2xl font-medium">{{ fmtInt(card.cur.num) }}</p>
          <p class="text-xs text-muted">of {{ fmtInt(card.cur.den) }} {{ def.denLabel }}</p>
        </div>
        <div class="card p-4">
          <p class="label">Targets</p>
          <p class="text-sm"><span class="text-muted">Benchmark</span> <span class="num font-medium">{{ limitText(def, def.benchmark) }}</span></p>
          <p class="text-sm"><span class="text-muted">Competency</span> <span class="num font-medium">{{ limitText(def, def.competency) }}</span></p>
        </div>
      </section>

      <section class="card p-4 sm:p-5" aria-labelledby="trend">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="trend" class="text-base font-semibold">Trend by {{ card.series.granularity }}</h2>
            <p class="text-xs text-muted">Control limits are ±3σ around the pooled rate ({{ fmtPct(card.series.centre) }}) and flag unusual periods.</p>
          </div>
          <label class="flex cursor-pointer items-center gap-2 text-sm">
            <input v-model="showLimits" type="checkbox" class="h-4 w-4 accent-[rgb(var(--brand))]" />
            Control limits
          </label>
        </div>
        <Suspense>
          <TrendChart :def="def" :series="card.series" :show-limits="showLimits" />
          <template #fallback><div class="h-72 animate-pulse rounded-lg bg-sunken sm:h-80" role="status" aria-label="Loading chart" /></template>
        </Suspense>
        <p v-if="flagged.length" class="mt-3 flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">
          <AppIcon name="alert" :size="16" class="mt-0.5" />
          <span>{{ flagged.length }} {{ flagged.length === 1 ? 'period is' : 'periods are' }} outside the control limits: {{ flagged.slice(0, 4).map((p) => p.label).join(', ') }}{{ flagged.length > 4 ? '…' : '' }}.</span>
        </p>
        <details class="mt-3">
          <summary class="cursor-pointer text-sm text-muted hover:text-ink">View as table</summary>
          <div class="mt-2"><SeriesTable :points="card.series.points" :granularity="card.series.granularity" /></div>
        </details>
      </section>

      <div class="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section class="card p-4 sm:p-5" aria-labelledby="by">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="by" class="text-base font-semibold">Compare by</h2>
            <div role="group" aria-label="Dimension" class="flex flex-wrap gap-1 rounded-lg bg-sunken p-1">
              <button
                v-for="(d, key) in DIMENSIONS"
                :key="key"
                class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
                :class="dim === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'"
                :aria-pressed="dim === key"
                @click="dim = key"
              >{{ d.label }}</button>
            </div>
          </div>
          <BreakdownChart v-if="breakdown.length" :def="def" :rows="breakdown" />
          <p v-else class="text-sm text-muted">Nothing to compare for this dimension with the current filters.</p>
        </section>

        <section class="card p-4 sm:p-5" aria-labelledby="acts">
          <h2 id="acts" class="mb-3 text-base font-semibold">Open corrective actions</h2>
          <ul v-if="linked.length" class="space-y-3">
            <li v-for="a in linked" :key="a.id" class="rounded-lg border border-line p-3 text-sm">
              <p class="font-medium">{{ a.title }}</p>
              <p class="mt-1 text-xs text-muted">{{ a.owner || 'Unassigned' }} · due {{ fmtDate(a.due) }}<span v-if="actions.isOverdue(a)" class="font-medium text-bad"> · overdue</span></p>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">None yet. If this indicator needs attention, record what will be done and who owns it.</p>
          <div class="mt-4 flex gap-2">
            <button class="btn" @click="dialogOpen = true"><AppIcon name="plus" :size="16" /> New action</button>
            <RouterLink :to="{ name: 'actions' }" class="btn btn-ghost">All actions</RouterLink>
          </div>
        </section>
      </div>
    </template>

    <ActionDialog :open="dialogOpen" :kpi-id="def.id" :suggestion="suggestion" @close="dialogOpen = false" />
  </div>
</template>
