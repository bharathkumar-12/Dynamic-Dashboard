<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import TrendSparkline from './TrendSparkline.vue'
import StatusBadge from './StatusBadge.vue'
import { limitText } from '@/lib/kpis.js'
import { fmtInt, fmtPct, fmtPts } from '@/lib/format.js'

const props = defineProps({
  card: { type: Object, required: true },
  query: { type: Object, default: () => ({}) },
})

const def = computed(() => props.card.def)
const cur = computed(() => props.card.cur)
const change = computed(() => props.card.change)
const hasData = computed(() => cur.value.status !== 'nodata')

const changeText = computed(() => {
  const c = change.value
  if (!c) return null
  if (c.tone === 'flat') return 'No change'
  return `${fmtPts(c.delta)} · ${c.tone === 'better' ? 'improving' : 'worsening'}`
})
const changeTone = computed(() => ({ better: 'text-ok', worse: 'text-bad', flat: 'text-muted' })[change.value?.tone])
</script>

<template>
  <RouterLink
    :to="{ name: 'kpi', params: { id: def.id }, query }"
    class="card group flex flex-col gap-3 p-4 transition-colors hover:border-brand/60"
    :aria-label="`${def.title}: ${hasData ? fmtPct(cur.rate) : 'no data'}. Open details`"
  >
    <div class="flex items-start justify-between gap-3">
      <h3 class="text-sm font-medium leading-snug text-ink">{{ def.title }}</h3>
      <StatusBadge :status="cur.status" compact class="shrink-0" />
    </div>

    <template v-if="hasData">
      <div class="flex items-baseline gap-3">
        <span class="num text-3xl font-medium tracking-tight">{{ fmtPct(cur.rate) }}</span>
        <span v-if="changeText" class="flex items-center gap-1 text-xs font-medium" :class="changeTone">
          <AppIcon v-if="change.tone !== 'flat'" :name="change.delta > 0 ? 'arrow-up' : 'arrow-down'" :size="13" />
          {{ changeText }}
        </span>
      </div>

      <TrendSparkline :values="card.series.points.map((p) => p.rate)" :benchmark="def.benchmark" :competency="def.competency" />

      <dl class="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-3 text-xs text-muted">
        <div>
          <dt class="sr-only">Benchmark</dt>
          <dd>Benchmark <span class="num text-ink">{{ limitText(def, def.benchmark) }}</span></dd>
        </div>
        <div class="text-right">
          <dt class="sr-only">Count</dt>
          <dd><span class="num text-ink">{{ fmtInt(cur.num) }}</span> / {{ fmtInt(cur.den) }}</dd>
        </div>
        <div>
          <dt class="sr-only">Competency</dt>
          <dd>Competency <span class="num text-ink">{{ limitText(def, def.competency) }}</span></dd>
        </div>
        <div v-if="cur.lowN" class="text-right text-warn">Small sample</div>
      </dl>
    </template>

    <div v-else class="flex flex-1 flex-col justify-center gap-1 py-4 text-sm text-muted">
      <p>No data for this selection.</p>
      <p v-if="def.scope === 'icsi'" class="text-xs">This is an ICSI-only indicator and the filters exclude ICSI cycles.</p>
    </div>
  </RouterLink>
</template>
