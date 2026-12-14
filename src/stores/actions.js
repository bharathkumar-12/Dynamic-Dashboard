import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { addDays, todayISO } from '@/lib/dataset.js'
import { load, save } from '@/lib/storage.js'

export const STATUSES = [
  { id: 'open', label: 'Open' },
  { id: 'progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
]
export const PRIORITIES = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]

function seed() {
  const today = todayISO()
  return [
    { id: 'a-1', title: 'Inspect Clinic 2 incubator gas mix and CO₂ calibration', kpiId: 'day5-blastulation', owner: 'Embryologist 4', due: addDays(today, 2), priority: 'high', status: 'progress', note: 'Blastulation has dropped since the last service. Check the gas log and run a 24 h MEA control.', created: addDays(today, -6) },
    { id: 'a-2', title: 'Retrain ICSI injection technique, peer observation', kpiId: 'icsi-fertilization', owner: 'Embryologist 3', due: addDays(today, 9), priority: 'medium', status: 'open', note: 'Fertilization dipped for several weeks and recovered. Confirm with side-by-side observation.', created: addDays(today, -3) },
    { id: 'a-3', title: 'Review culture-media lot change log', kpiId: 'day3-development', owner: 'Lab manager', due: addDays(today, -2), priority: 'medium', status: 'open', note: '', created: addDays(today, -12) },
    { id: 'a-4', title: 'Update competency targets after annual review', kpiId: 'cleavage', owner: 'Lab director', due: addDays(today, -10), priority: 'low', status: 'done', note: 'Targets confirmed for this year.', created: addDays(today, -30) },
  ]
}

export const useActionsStore = defineStore('actions', () => {
  const items = ref(load('actions', null) ?? seed())

  const counts = computed(() => ({
    open: items.value.filter((a) => a.status === 'open').length,
    progress: items.value.filter((a) => a.status === 'progress').length,
    done: items.value.filter((a) => a.status === 'done').length,
    overdue: items.value.filter((a) => isOverdue(a)).length,
  }))

  function isOverdue(a) {
    return a.status !== 'done' && !!a.due && a.due < todayISO()
  }
  function add(data) {
    const item = {
      id: `a-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      title: data.title.trim(),
      kpiId: data.kpiId || '',
      owner: (data.owner || '').trim(),
      due: data.due || '',
      priority: data.priority || 'medium',
      status: 'open',
      note: (data.note || '').trim(),
      created: todayISO(),
    }
    items.value.unshift(item)
    return item
  }
  function update(id, patch) {
    const i = items.value.findIndex((a) => a.id === id)
    if (i >= 0) items.value[i] = { ...items.value[i], ...patch }
  }
  function remove(id) {
    const i = items.value.findIndex((a) => a.id === id)
    if (i < 0) return null
    return { item: items.value.splice(i, 1)[0], index: i }
  }
  function restore({ item, index }) {
    items.value.splice(Math.min(index, items.value.length), 0, item)
  }
  const forKpi = (kpiId) => items.value.filter((a) => a.kpiId === kpiId && a.status !== 'done')

  watch(items, () => save('actions', items.value), { deep: true })
  return { items, counts, isOverdue, add, update, remove, restore, forKpi }
})
