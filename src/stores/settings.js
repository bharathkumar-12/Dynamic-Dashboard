import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { load, save } from '@/lib/storage.js'

export const useSettingsStore = defineStore('settings', () => {
  const saved = load('settings', {})
  const theme = ref(['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : 'system')
  const defaultPeriod = ref(saved.defaultPeriod || '90d')
  const controlLimits = ref(saved.controlLimits ?? true)
  const reduceMotion = ref(saved.reduceMotion ?? false)

  const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
  const systemDark = ref(!!media?.matches)
  const onChange = (e) => (systemDark.value = e.matches)
  media?.addEventListener?.('change', onChange)
  onScopeDispose(() => media?.removeEventListener?.('change', onChange))

  const resolvedTheme = computed(() => (theme.value === 'system' ? (systemDark.value ? 'dark' : 'light') : theme.value))

  watch(resolvedTheme, (v) => document.documentElement.classList.toggle('dark', v === 'dark'), { immediate: true })
  watch(reduceMotion, (v) => document.documentElement.classList.toggle('reduce-motion', v), { immediate: true })
  watch([theme, defaultPeriod, controlLimits, reduceMotion], () =>
    save('settings', {
      theme: theme.value,
      defaultPeriod: defaultPeriod.value,
      controlLimits: controlLimits.value,
      reduceMotion: reduceMotion.value,
    }),
  )

  return { theme, defaultPeriod, controlLimits, reduceMotion, resolvedTheme }
})
