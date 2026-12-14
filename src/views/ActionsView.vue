<script setup>
import { computed, ref } from 'vue'
import ActionDialog from '@/components/ActionDialog.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useToast } from '@/composables/useToast.js'
import { fmtDate } from '@/lib/format.js'
import { getKpi } from '@/lib/kpis.js'
import { PRIORITIES, STATUSES, useActionsStore } from '@/stores/actions.js'
import { useFiltersStore } from '@/stores/filters.js'

const actions = useActionsStore()
const filters = useFiltersStore()
const toast = useToast()
const dialogOpen = ref(false)
const query = ref('')
const priority = ref('all')

const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return actions.items.filter(
    (a) => (priority.value === 'all' || a.priority === priority.value) && (!q || `${a.title} ${a.owner} ${a.note}`.toLowerCase().includes(q)),
  )
})
const columns = computed(() =>
  STATUSES.map((s) => ({
    ...s,
    items: visible.value.filter((a) => a.status === s.id).sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : 1),
  })),
)
const PRIORITY_TONE = { high: 'bg-bad-soft text-bad', medium: 'bg-warn-soft text-warn', low: 'bg-sunken text-muted' }

function remove(a) {
  const removed = actions.remove(a.id)
  toast.push(`Deleted “${a.title.slice(0, 40)}”`, { undo: () => actions.restore(removed) })
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Corrective actions</h1>
        <p class="mt-1 text-sm text-muted">What the lab is doing about KPIs that need attention. Stored in this browser.</p>
      </div>
      <button class="btn btn-primary" @click="dialogOpen = true"><AppIcon name="plus" :size="16" /> New action</button>
    </header>

    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
      <div v-for="s in STATUSES" :key="s.id" class="card px-4 py-3">
        <p class="num text-3xl font-medium">{{ actions.counts[s.id] }}</p>
        <p class="mt-0.5 text-xs text-muted">{{ s.label }}</p>
      </div>
      <div class="card px-4 py-3">
        <p class="num text-3xl font-medium" :class="actions.counts.overdue ? 'text-bad' : ''">{{ actions.counts.overdue }}</p>
        <p class="mt-0.5 text-xs text-muted">Overdue</p>
      </div>
    </section>

    <div class="flex flex-wrap gap-3">
      <label class="min-w-[14rem] flex-1">
        <span class="sr-only">Search actions</span>
        <input v-model="query" type="search" class="field" placeholder="Search title, owner or notes" />
      </label>
      <label>
        <span class="sr-only">Priority</span>
        <select v-model="priority" class="field">
          <option value="all">All priorities</option>
          <option v-for="p in PRIORITIES" :key="p.id" :value="p.id">{{ p.label }} priority</option>
        </select>
      </label>
    </div>

    <section v-if="!actions.items.length" class="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <AppIcon name="actions" :size="28" class="text-muted" />
      <h2 class="text-lg font-semibold">No corrective actions yet</h2>
      <p class="max-w-md text-sm text-muted">Create one from a KPI that needs attention, or start a blank one here.</p>
      <button class="btn btn-primary" @click="dialogOpen = true">New action</button>
    </section>

    <div v-else class="grid gap-4 lg:grid-cols-3">
      <section v-for="col in columns" :key="col.id" :aria-labelledby="`col-${col.id}`" class="rounded-xl bg-sunken/60 p-3">
        <h2 :id="`col-${col.id}`" class="mb-3 flex items-center justify-between px-1 text-sm font-semibold">
          {{ col.label }} <span class="num rounded-full bg-surface px-2 text-xs text-muted">{{ col.items.length }}</span>
        </h2>
        <ul class="space-y-3">
          <li v-for="a in col.items" :key="a.id" class="card p-3.5 text-sm">
            <div class="flex items-start justify-between gap-2">
              <p class="font-medium leading-snug" :class="a.status === 'done' ? 'text-muted line-through' : ''">{{ a.title }}</p>
              <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize" :class="PRIORITY_TONE[a.priority]">{{ a.priority }}</span>
            </div>
            <p v-if="a.note" class="mt-1.5 text-xs text-muted">{{ a.note }}</p>
            <p class="mt-2 text-xs text-muted">
              {{ a.owner || 'Unassigned' }} · due {{ fmtDate(a.due) }}
              <span v-if="actions.isOverdue(a)" class="font-medium text-bad"> · overdue</span>
            </p>
            <RouterLink v-if="a.kpiId" :to="{ name: 'kpi', params: { id: a.kpiId }, query: filters.query }" class="chip mt-2 hover:text-ink">{{ getKpi(a.kpiId)?.short }}</RouterLink>
            <div class="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <label class="flex items-center gap-2 text-xs text-muted">
                Status
                <select :value="a.status" class="field !min-h-[2rem] !w-auto !py-1 text-xs" :aria-label="`Status of ${a.title}`" @change="actions.update(a.id, { status: $event.target.value })">
                  <option v-for="s in STATUSES" :key="s.id" :value="s.id">{{ s.label }}</option>
                </select>
              </label>
              <button class="btn btn-ghost !px-2 text-muted hover:text-bad" :aria-label="`Delete ${a.title}`" @click="remove(a)"><AppIcon name="trash" :size="16" /></button>
            </div>
          </li>
          <li v-if="!col.items.length" class="px-1 py-4 text-center text-xs text-muted">Nothing here{{ query || priority !== 'all' ? ' for these filters' : '' }}.</li>
        </ul>
      </section>
    </div>

    <ActionDialog :open="dialogOpen" @close="dialogOpen = false" />
  </div>
</template>
