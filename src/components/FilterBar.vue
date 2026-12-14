<script setup>
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import BaseDialog from './BaseDialog.vue'
import { DIMENSIONS } from '@/lib/dataset.js'
import { PERIODS, SLICE_KEYS } from '@/lib/filters.js'
import { fmtDate } from '@/lib/format.js'
import { useToast } from '@/composables/useToast.js'
import { useFiltersStore } from '@/stores/filters.js'
import { useViewsStore } from '@/stores/views.js'

const props = defineProps({
  window: { type: Object, required: true },
  prevWindow: { type: Object, default: null },
})

const store = useFiltersStore()
const views = useViewsStore()
const toast = useToast()
const expanded = ref(false)
const saveOpen = ref(false)
const viewName = ref('')

const periodHint = computed(() => {
  const w = props.window
  const range = w.from ? `${fmtDate(w.from)} – ${fmtDate(w.to)}` : `Up to ${fmtDate(w.to)}`
  return props.prevWindow ? `${range}. Compared with ${fmtDate(props.prevWindow.from)} – ${fmtDate(props.prevWindow.to)}.` : `${range}. No earlier period to compare with.`
})

function applyView(e) {
  const v = views.views.find((x) => x.id === e.target.value)
  e.target.value = ''
  if (v) {
    store.apply(v.filters)
    toast.push(`Applied “${v.name}”`)
  }
}

function saveView() {
  const v = views.add(viewName.value, store.filters)
  if (!v) return
  saveOpen.value = false
  viewName.value = ''
  toast.push(`Saved view “${v.name}”`)
}
</script>

<template>
  <section class="card p-4" aria-label="Filters">
    <div class="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Time period" class="flex flex-wrap gap-1 rounded-lg bg-sunken p-1">
        <button
          v-for="p in PERIODS"
          :key="p.id"
          type="button"
          class="rounded-md px-3 py-1 text-sm font-medium transition-colors"
          :class="store.filters.period === p.id ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'"
          :aria-pressed="store.filters.period === p.id"
          @click="store.setPeriod(p.id)"
        >
          {{ p.label }}
        </button>
      </div>

      <button type="button" class="btn lg:hidden" :aria-expanded="expanded" aria-controls="slice-filters" @click="expanded = !expanded">
        <AppIcon name="filter" :size="16" />
        Filters
        <span v-if="store.activeCount" class="num rounded-full bg-brand px-1.5 text-xs text-brand-ink">{{ store.activeCount }}</span>
      </button>

      <label v-if="views.views.length" class="lg:hidden">
        <span class="sr-only">Saved views</span>
        <select class="field !w-auto" @change="applyView($event)">
          <option value="">Saved views…</option>
          <option v-for="v in views.views" :key="v.id" :value="v.id">{{ v.name }}</option>
        </select>
      </label>

      <div class="ml-auto flex items-center gap-2">
        <button type="button" class="btn btn-ghost" :disabled="store.isDefault" @click="store.reset()">
          <AppIcon name="reset" :size="16" /> Reset
        </button>
        <button type="button" class="btn" @click="saveOpen = true">
          <AppIcon name="bookmark" :size="16" /> Save view
        </button>
      </div>
    </div>

    <div v-if="store.filters.period === 'custom'" class="mt-3 grid max-w-md grid-cols-2 gap-3">
      <label>
        <span class="label">From</span>
        <input v-model="store.filters.from" type="date" class="field" :max="store.filters.to || undefined" />
      </label>
      <label>
        <span class="label">To</span>
        <input v-model="store.filters.to" type="date" class="field" :min="store.filters.from || undefined" />
      </label>
    </div>

    <div id="slice-filters" class="mt-4 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid lg:grid-cols-6" :class="expanded ? 'grid' : 'hidden'">
      <div v-for="key in SLICE_KEYS" :key="key">
        <label :for="`filter-${key}`" class="label">{{ DIMENSIONS[key].label }}</label>
        <select :id="`filter-${key}`" v-model="store.filters[key]" class="field">
          <option>All</option>
          <option v-for="v in DIMENSIONS[key].values" :key="v">{{ v }}</option>
        </select>
      </div>
    </div>

    <p class="mt-3 text-xs text-muted">{{ periodHint }}</p>

    <BaseDialog :open="saveOpen" title="Save this view" description="Saved views appear in the sidebar and restore the period and all filters." @close="saveOpen = false">
      <form class="space-y-4" @submit.prevent="saveView">
        <label class="block">
          <span class="label">Name</span>
          <input v-model="viewName" class="field" maxlength="40" required placeholder="e.g. Clinic 2 · ICSI · 90 days" autofocus />
        </label>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn" @click="saveOpen = false">Cancel</button>
          <button type="submit" class="btn btn-primary">Save view</button>
        </div>
      </form>
    </BaseDialog>
  </section>
</template>
