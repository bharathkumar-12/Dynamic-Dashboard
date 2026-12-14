<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FilterBar from '@/components/FilterBar.vue'
import InsightList from '@/components/InsightList.vue'
import KpiCard from '@/components/KpiCard.vue'
import { useDashboard } from '@/composables/useDashboard.js'
import { downloadCsv, toCsv } from '@/lib/csv.js'
import { fmtInt } from '@/lib/format.js'
import { KPI_GROUPS, limitText } from '@/lib/kpis.js'

const { store, window, prevWindow, description, cards, summary, insights } = useDashboard()

const groups = computed(() => KPI_GROUPS.map((name) => ({ name, cards: cards.value.filter((c) => c.def.group === name) })))
const stats = computed(() => [
  { label: 'Meeting benchmark', value: summary.value.benchmark, tone: 'text-ok' },
  { label: 'Between competency and benchmark', value: summary.value.competent, tone: 'text-warn' },
  { label: 'Below competency', value: summary.value.below, tone: 'text-bad' },
])

function applySlice(slice) {
  store.apply({ ...store.filters, ...slice })
}

function exportCsv() {
  const rows = cards.value.map(({ def, cur }) => [
    def.group, def.title, cur.rate == null ? '' : cur.rate.toFixed(2), cur.num, cur.den,
    limitText(def, def.benchmark), limitText(def, def.competency), cur.status,
  ])
  downloadCsv('kpi-summary.csv', toCsv(['Group', 'KPI', 'Rate %', 'Numerator', 'Denominator', 'Benchmark', 'Competency', 'Status'], rows))
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Overview</h1>
        <p class="mt-1 text-sm text-muted first-letter:uppercase">{{ description }}</p>
      </div>
      <button class="btn" :disabled="!summary.cycles" @click="exportCsv"><AppIcon name="download" :size="16" /> Export CSV</button>
    </header>

    <FilterBar :window="window" :prev-window="prevWindow" />

    <section v-if="summary.cycles === 0" class="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <AppIcon name="filter" :size="28" class="text-muted" />
      <h2 class="text-lg font-semibold">No cycles match these filters</h2>
      <p class="max-w-md text-sm text-muted">Try a longer period or remove a filter. Some combinations are empty by design, for example Clinic 3 has a single embryologist.</p>
      <button class="btn btn-primary" @click="store.reset()">Reset filters</button>
    </section>

    <template v-else>
      <section aria-label="Summary" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="s in stats" :key="s.label" class="card px-4 py-3">
          <p class="num text-3xl font-medium" :class="s.tone">{{ s.value }}<span class="text-base text-muted"> / {{ summary.tracked }}</span></p>
          <p class="mt-0.5 text-xs text-muted">{{ s.label }}</p>
        </div>
        <div class="card px-4 py-3">
          <p class="num text-3xl font-medium">{{ fmtInt(summary.cycles) }}</p>
          <p class="mt-0.5 text-xs text-muted">Cycles · {{ fmtInt(summary.oocytes) }} oocytes</p>
        </div>
      </section>

      <section class="card p-4 sm:p-5" aria-labelledby="attention">
        <h2 id="attention" class="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted">Needs attention</h2>
        <InsightList v-if="insights.length" :items="insights" :query="store.query" @filter="applySlice" />
        <p v-else class="flex items-center gap-2 text-sm text-ok"><AppIcon name="check" :size="16" /> Nothing stands out. No indicator is below competency, trending down or driven by one clinic or embryologist.</p>
      </section>

      <section v-for="g in groups" :key="g.name" :aria-labelledby="`g-${g.name}`">
        <h2 :id="`g-${g.name}`" class="mb-3 text-lg font-semibold tracking-tight">{{ g.name }}</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <KpiCard v-for="c in g.cards" :key="c.def.id" :card="c" :query="store.query" class="rise" />
        </div>
      </section>

      <p class="text-xs text-muted">
        Rates are pooled across the selected cycles (Σ numerator ÷ Σ denominator). Targets are illustrative, modelled on the Vienna Consensus indicators, and the data is synthetic.
      </p>
    </template>
  </div>
</template>
