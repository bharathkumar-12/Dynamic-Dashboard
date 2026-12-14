<script setup>
import { reactive, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import { KPIS } from '@/lib/kpis.js'
import { addDays, todayISO } from '@/lib/dataset.js'
import { PRIORITIES, useActionsStore } from '@/stores/actions.js'
import { useToast } from '@/composables/useToast.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  kpiId: { type: String, default: '' },
  suggestion: { type: String, default: '' },
})
const emit = defineEmits(['close', 'saved'])
const actions = useActionsStore()
const toast = useToast()

const blank = () => ({ title: '', kpiId: props.kpiId, owner: '', due: addDays(todayISO(), 7), priority: 'medium', note: '' })
const form = reactive(blank())

watch(
  () => props.open,
  (o) => {
    if (o) Object.assign(form, blank(), { title: props.suggestion })
  },
)

function submit() {
  if (!form.title.trim()) return
  const item = actions.add(form)
  toast.push('Corrective action created')
  emit('saved', item)
  emit('close')
}
</script>

<template>
  <BaseDialog :open="open" title="New corrective action" description="Track what will be done about a KPI that needs attention." @close="emit('close')">
    <form class="space-y-4" @submit.prevent="submit">
      <label class="block">
        <span class="label">What needs to happen</span>
        <input v-model="form.title" class="field" required maxlength="120" placeholder="e.g. Recalibrate incubator CO₂ sensor" autofocus />
      </label>
      <label class="block">
        <span class="label">Related KPI</span>
        <select v-model="form.kpiId" class="field">
          <option value="">None</option>
          <option v-for="k in KPIS" :key="k.id" :value="k.id">{{ k.title }}</option>
        </select>
      </label>
      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="label">Owner</span>
          <input v-model="form.owner" class="field" maxlength="40" placeholder="Name or role" />
        </label>
        <label class="block">
          <span class="label">Due</span>
          <input v-model="form.due" type="date" class="field" />
        </label>
      </div>
      <label class="block">
        <span class="label">Priority</span>
        <select v-model="form.priority" class="field">
          <option v-for="p in PRIORITIES" :key="p.id" :value="p.id">{{ p.label }}</option>
        </select>
      </label>
      <label class="block">
        <span class="label">Notes</span>
        <textarea v-model="form.note" class="field min-h-[4.5rem]" maxlength="400" rows="3" />
      </label>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" class="btn" @click="emit('close')">Cancel</button>
        <button type="submit" class="btn btn-primary">Create action</button>
      </div>
    </form>
  </BaseDialog>
</template>
