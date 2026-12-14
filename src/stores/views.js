import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { load, save } from '@/lib/storage.js'
import { sanitizeFilters } from './filters.js'

const SEED = [
  { id: 'seed-1', name: 'Clinic 2 · last 90 days', filters: { period: '90d', clinic: 'Clinic 2' } },
  { id: 'seed-2', name: 'ICSI only · 12 months', filters: { period: '365d', method: 'ICSI' } },
]

/** Named filter presets ("saved views"), kept in localStorage. */
export const useViewsStore = defineStore('views', () => {
  const views = ref(load('views', SEED))

  function add(name, filters) {
    const clean = name.trim().slice(0, 40)
    if (!clean) return null
    const view = { id: `v-${Date.now().toString(36)}`, name: clean, filters: sanitizeFilters(filters) }
    views.value.push(view)
    return view
  }
  function remove(id) {
    views.value = views.value.filter((v) => v.id !== id)
  }

  watch(views, () => save('views', views.value), { deep: true })
  return { views, add, remove }
})
