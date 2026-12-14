<script setup>
import { computed } from 'vue'
import StatusBadge from './StatusBadge.vue'
import { fmtInt, fmtPct } from '@/lib/format.js'

const props = defineProps({
  def: { type: Object, required: true },
  rows: { type: Array, required: true },
})

const max = computed(() => {
  if (props.def.direction === 'higher') return 100
  return Math.max(props.def.competency * 1.4, ...props.rows.map((r) => r.rate ?? 0)) * 1.1
})
const pos = (v) => `${Math.min(100, (v / max.value) * 100)}%`
const BAR = { benchmark: 'bg-ok', competent: 'bg-warn', below: 'bg-bad', nodata: 'bg-line' }
</script>

<template>
  <ul class="space-y-3">
    <li v-for="r in rows" :key="r.value" class="grid grid-cols-[6.5rem_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[9rem_1fr_auto]">
      <span class="text-sm font-medium">{{ r.value }}</span>
      <div class="relative h-5 rounded bg-sunken sm:col-start-2">
        <div class="h-full rounded transition-[width] duration-500" :class="BAR[r.status]" :style="{ width: pos(r.rate) }" />
        <span class="absolute inset-y-[-3px] w-0.5 bg-ok" :style="{ left: pos(def.benchmark) }" aria-hidden="true" />
        <span class="absolute inset-y-[-3px] w-0.5 bg-warn/80" :style="{ left: pos(def.competency) }" aria-hidden="true" />
      </div>
      <div class="col-span-2 flex items-center justify-between gap-3 text-sm sm:col-span-1 sm:col-start-3 sm:justify-end">
        <span class="num w-14 text-right font-medium">{{ fmtPct(r.rate) }}</span>
        <StatusBadge :status="r.status" compact class="w-[5.5rem] justify-center" />
        <span class="num w-16 text-right text-xs text-muted">n={{ fmtInt(r.den) }}</span>
      </div>
    </li>
    <li class="flex gap-4 pt-1 text-xs text-muted">
      <span class="flex items-center gap-1.5"><span class="h-3 w-0.5 bg-ok" aria-hidden="true" />Benchmark</span>
      <span class="flex items-center gap-1.5"><span class="h-3 w-0.5 bg-warn/80" aria-hidden="true" />Competency</span>
    </li>
  </ul>
</template>
