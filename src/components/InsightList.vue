<script setup>
import AppIcon from './AppIcon.vue'
import { getKpi } from '@/lib/kpis.js'

defineProps({
  items: { type: Array, required: true },
  query: { type: Object, default: () => ({}) },
})
defineEmits(['filter'])
</script>

<template>
  <ul class="divide-y divide-line">
    <li v-for="item in items" :key="item.id" class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div class="flex gap-3">
        <span
          class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
          :class="item.severity === 'high' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn'"
        >
          <AppIcon name="alert" :size="14" />
        </span>
        <div>
          <p class="text-sm font-medium">
            <span class="sr-only">{{ item.severity === 'high' ? 'Urgent: ' : 'Review: ' }}</span>{{ item.title }}
          </p>
          <p class="mt-0.5 text-sm text-muted">{{ item.detail }}</p>
        </div>
      </div>
      <div class="flex shrink-0 gap-2 pl-9 sm:pl-0">
        <button v-if="item.slice" type="button" class="btn !min-h-[2rem] !py-1 text-xs" @click="$emit('filter', item.slice)">
          Filter to {{ Object.values(item.slice)[0] }}
        </button>
        <RouterLink :to="{ name: 'kpi', params: { id: item.kpiId }, query }" class="btn !min-h-[2rem] !py-1 text-xs">
          Open <span class="sr-only">{{ getKpi(item.kpiId).short }}</span>
        </RouterLink>
      </div>
    </li>
  </ul>
</template>
