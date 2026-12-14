<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import BaseDialog from '@/components/BaseDialog.vue'
import { PERIODS } from '@/lib/filters.js'
import { KPIS, limitText } from '@/lib/kpis.js'
import { clearAll } from '@/lib/storage.js'
import { useSettingsStore } from '@/stores/settings.js'

const settings = useSettingsStore()
const confirmOpen = ref(false)
const THEMES = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
  { id: 'system', label: 'System', icon: 'monitor' },
]

function resetAll() {
  clearAll()
  location.assign('/')
}
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <header>
      <h1 class="text-2xl font-semibold tracking-tight">Settings</h1>
      <p class="mt-1 text-sm text-muted">Preferences are saved in this browser only.</p>
    </header>

    <section class="card divide-y divide-line" aria-labelledby="appearance">
      <div class="p-5">
        <h2 id="appearance" class="text-base font-semibold">Appearance</h2>
        <fieldset class="mt-3">
          <legend class="label">Theme</legend>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="t in THEMES"
              :key="t.id"
              class="flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"
              :class="settings.theme === t.id ? 'border-brand bg-brand-soft text-ink' : 'border-line text-muted hover:text-ink'"
            >
              <input v-model="settings.theme" type="radio" name="theme" :value="t.id" class="sr-only" />
              <AppIcon :name="t.icon" :size="16" /> {{ t.label }}
            </label>
          </div>
        </fieldset>
        <label class="mt-4 flex cursor-pointer items-start gap-3 text-sm">
          <input v-model="settings.reduceMotion" type="checkbox" class="mt-0.5 h-4 w-4 accent-[rgb(var(--brand))]" />
          <span><span class="font-medium">Reduce motion</span><br /><span class="text-muted">Turn off transitions and chart animation. Your OS setting is respected automatically.</span></span>
        </label>
      </div>

      <div class="p-5">
        <h2 class="text-base font-semibold">Defaults</h2>
        <div class="mt-3 grid gap-4 sm:grid-cols-2">
          <label>
            <span class="label">Default period</span>
            <select v-model="settings.defaultPeriod" class="field">
              <option v-for="p in PERIODS.filter((p) => p.id !== 'custom')" :key="p.id" :value="p.id">{{ p.label }}</option>
            </select>
            <span class="mt-1 block text-xs text-muted">Used when you reset filters on a fresh visit.</span>
          </label>
          <label class="flex cursor-pointer items-start gap-3 text-sm sm:pt-5">
            <input v-model="settings.controlLimits" type="checkbox" class="mt-0.5 h-4 w-4 accent-[rgb(var(--brand))]" />
            <span><span class="font-medium">Show control limits on trend charts</span><br /><span class="text-muted">±3σ limits that flag statistically unusual periods.</span></span>
          </label>
        </div>
      </div>
    </section>

    <section class="card p-5" aria-labelledby="targets">
      <h2 id="targets" class="text-base font-semibold">KPI targets</h2>
      <p class="mt-1 text-sm text-muted">Illustrative values modelled on the Vienna Consensus laboratory indicators. A real lab would set its own validated targets.</p>
      <div class="mt-3 overflow-x-auto">
        <table class="w-full min-w-[28rem] text-left text-sm">
          <thead class="text-xs uppercase tracking-wider text-muted">
            <tr><th scope="col" class="py-2 pr-3 font-medium">Indicator</th><th scope="col" class="px-3 py-2 text-right font-medium">Competency</th><th scope="col" class="py-2 pl-3 text-right font-medium">Benchmark</th></tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="k in KPIS" :key="k.id">
              <th scope="row" class="py-2 pr-3 font-normal">{{ k.title }}</th>
              <td class="num px-3 py-2 text-right">{{ limitText(k, k.competency) }}</td>
              <td class="num py-2 pl-3 text-right">{{ limitText(k, k.benchmark) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="card p-5" aria-labelledby="data">
      <h2 id="data" class="text-base font-semibold">Data</h2>
      <p class="mt-1 text-sm text-muted">
        This demo has no backend and no patient data. About 2,300 synthetic cycles covering the last 18 months are generated in your browser, with a fixed seed so everyone sees the same story.
        Saved views, filters, settings and corrective actions are stored in localStorage.
      </p>
      <button class="btn btn-danger mt-4" @click="confirmOpen = true"><AppIcon name="trash" :size="16" /> Reset all local data</button>
    </section>

    <BaseDialog :open="confirmOpen" title="Reset all local data?" description="This clears your settings, saved views, filters and corrective actions, then reloads the app." @close="confirmOpen = false">
      <div class="flex justify-end gap-2">
        <button class="btn" @click="confirmOpen = false">Cancel</button>
        <button class="btn btn-primary" @click="resetAll">Reset and reload</button>
      </div>
    </BaseDialog>
  </div>
</template>
