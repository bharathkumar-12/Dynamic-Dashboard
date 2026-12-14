<script setup>
import { computed } from 'vue'

const props = defineProps({
  values: { type: Array, required: true },
  benchmark: { type: Number, default: null },
  competency: { type: Number, default: null },
  width: { type: Number, default: 240 },
  height: { type: Number, default: 44 },
})

const geometry = computed(() => {
  const vals = props.values
  if (vals.length < 2) return null
  const refs = [props.benchmark, props.competency].filter((v) => v != null)
  const lo = Math.min(...vals, ...refs)
  const hi = Math.max(...vals, ...refs)
  const pad = (hi - lo || 1) * 0.12
  const y = (v) => props.height - 3 - ((v - lo + pad) / (hi - lo + pad * 2)) * (props.height - 6)
  const x = (i) => 2 + (i / (vals.length - 1)) * (props.width - 4)
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  return {
    line,
    area: `${line} L${x(vals.length - 1).toFixed(1)} ${props.height} L${x(0).toFixed(1)} ${props.height} Z`,
    bench: props.benchmark != null ? y(props.benchmark) : null,
    comp: props.competency != null ? y(props.competency) : null,
    last: [x(vals.length - 1), y(vals[vals.length - 1])],
  }
})
</script>

<template>
  <svg v-if="geometry" :viewBox="`0 0 ${width} ${height}`" class="h-11 w-full text-brand" preserveAspectRatio="none" aria-hidden="true">
    <line v-if="geometry.bench != null" x1="0" :x2="width" :y1="geometry.bench" :y2="geometry.bench" stroke="rgb(var(--ok))" stroke-width="1" stroke-dasharray="4 3" opacity="0.7" vector-effect="non-scaling-stroke" />
    <line v-if="geometry.comp != null" x1="0" :x2="width" :y1="geometry.comp" :y2="geometry.comp" stroke="rgb(var(--warn))" stroke-width="1" stroke-dasharray="1 3" opacity="0.8" vector-effect="non-scaling-stroke" />
    <path :d="geometry.area" fill="currentColor" opacity="0.1" />
    <path :d="geometry.line" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
  </svg>
  <div v-else class="flex h-11 items-center text-xs text-muted">Not enough data for a trend</div>
</template>
