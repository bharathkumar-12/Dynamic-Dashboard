<script setup>
import { fmtInt, fmtPct } from '@/lib/format.js'
defineProps({ points: { type: Array, required: true }, granularity: { type: String, default: 'week' } })
</script>

<template>
  <div class="max-h-72 overflow-auto rounded-lg border border-line">
    <table class="w-full text-left text-sm">
      <caption class="sr-only">Rate by {{ granularity }} with control limits</caption>
      <thead class="sticky top-0 bg-sunken text-xs uppercase tracking-wider text-muted">
        <tr>
          <th scope="col" class="px-3 py-2 font-medium">{{ granularity === 'week' ? 'Week of' : 'Month' }}</th>
          <th scope="col" class="px-3 py-2 text-right font-medium">Rate</th>
          <th scope="col" class="px-3 py-2 text-right font-medium">Count</th>
          <th scope="col" class="hidden px-3 py-2 text-right font-medium sm:table-cell">Limits</th>
          <th scope="col" class="px-3 py-2 font-medium">Flag</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line">
        <tr v-for="p in points" :key="p.key">
          <th scope="row" class="px-3 py-2 font-normal">{{ p.label }}</th>
          <td class="num px-3 py-2 text-right">{{ fmtPct(p.rate) }}</td>
          <td class="num px-3 py-2 text-right text-muted">{{ fmtInt(p.num) }} / {{ fmtInt(p.den) }}</td>
          <td class="num hidden px-3 py-2 text-right text-muted sm:table-cell">{{ p.partial ? '–' : `${fmtPct(p.lcl)} – ${fmtPct(p.ucl)}` }}</td>
          <td class="px-3 py-2">
            <span v-if="p.partial" class="text-muted">Partial period</span>
            <span v-else-if="p.outOfControl" class="font-medium text-bad">Outside limits</span>
            <span v-else class="text-muted">In control</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
