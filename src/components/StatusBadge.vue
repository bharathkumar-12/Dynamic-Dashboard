<script setup>
import { computed } from 'vue'
import { STATUS } from '@/lib/kpis.js'

const props = defineProps({
  status: { type: String, required: true },
  compact: { type: Boolean, default: false },
})

const TONE = {
  benchmark: 'bg-ok-soft text-ok',
  competent: 'bg-warn-soft text-warn',
  below: 'bg-bad-soft text-bad',
  nodata: 'bg-sunken text-muted',
}
const label = computed(() => (props.compact ? STATUS[props.status].short : STATUS[props.status].label))
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium" :class="TONE[status]">
    <!-- Distinct shapes, so status never depends on colour alone -->
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <template v-if="status === 'benchmark'">
        <circle cx="6" cy="6" r="6" fill="currentColor" />
        <path d="M3.4 6.2l1.8 1.8 3.4-3.6" fill="none" stroke="rgb(var(--surface))" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </template>
      <template v-else-if="status === 'competent'">
        <circle cx="6" cy="6" r="5.1" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M6 0.9a5.1 5.1 0 0 1 0 10.2z" fill="currentColor" />
      </template>
      <path v-else-if="status === 'below'" d="M6 1l5.5 10h-11z" fill="currentColor" />
      <circle v-else cx="6" cy="6" r="5.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2" />
    </svg>
    {{ label }}
  </span>
</template>
