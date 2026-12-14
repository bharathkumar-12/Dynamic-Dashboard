<script setup>
import { computed, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import ToastHost from '@/components/ToastHost.vue'
import { useToast } from '@/composables/useToast.js'
import { FILTER_QUERY_KEYS, useFiltersStore } from '@/stores/filters.js'
import { useActionsStore } from '@/stores/actions.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useViewsStore } from '@/stores/views.js'

const route = useRoute()
const router = useRouter()
const filters = useFiltersStore()
const actions = useActionsStore()
const settings = useSettingsStore()
const views = useViewsStore()
const toast = useToast()

const NAV = [
  { name: 'overview', label: 'Overview', icon: 'overview' },
  { name: 'actions', label: 'Actions', icon: 'actions' },
  { name: 'settings', label: 'Settings', icon: 'settings' },
]
const openActions = computed(() => actions.counts.open + actions.counts.progress)
const isFilterRoute = computed(() => ['overview', 'kpi'].includes(route.name))
const isCurrent = (name) => route.name === name || (name === 'overview' && route.name === 'kpi')

// ---- keep the URL and the filter store in step (shareable links) ----
const serialize = (q) => JSON.stringify(Object.keys(q).sort().map((k) => [k, q[k]]))
const routeFilterQuery = () => Object.fromEntries(Object.entries(route.query).filter(([k, v]) => FILTER_QUERY_KEYS.includes(k) && typeof v === 'string'))

watch(
  () => [route.name, serialize(route.query)],
  () => {
    if (!isFilterRoute.value) return
    const fromUrl = routeFilterQuery()
    if (Object.keys(fromUrl).length) {
      if (serialize(fromUrl) !== serialize(filters.query)) filters.apply(fromUrl)
    } else if (!filters.isDefault) {
      router.replace({ query: { ...route.query, ...filters.query } })
    }
  },
  { immediate: true, flush: 'post' },
)
watch(
  () => serialize(filters.query),
  () => {
    if (!isFilterRoute.value) return
    if (serialize(routeFilterQuery()) !== serialize(filters.query)) router.replace({ query: filters.query })
  },
)

function openView(view) {
  filters.apply(view.filters)
  if (!isFilterRoute.value) router.push({ name: 'overview', query: filters.query })
  toast.push(`Applied “${view.name}”`)
}

const THEME_ICON = { light: 'sun', dark: 'moon', system: 'monitor' }
const THEME_NEXT = { light: 'dark', dark: 'system', system: 'light' }
</script>

<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
    <a href="#main" class="sr-only z-[70] rounded-lg bg-brand px-4 py-2 text-brand-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>

    <!-- Desktop sidebar -->
    <aside class="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface lg:flex">
      <div class="flex items-center gap-2.5 px-5 py-5">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-ink"><AppIcon name="logo" :size="20" /></span>
        <div class="leading-tight">
          <p class="text-sm font-semibold">Embryology KPIs</p>
          <p class="text-xs text-muted">IVF lab quality</p>
        </div>
      </div>

      <nav aria-label="Main" class="space-y-1 px-3">
        <RouterLink
          v-for="item in NAV"
          :key="item.name"
          :to="{ name: item.name, query: item.name === 'overview' ? filters.query : {} }"
          class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
          :class="isCurrent(item.name) ? 'bg-brand-soft text-ink' : 'text-muted hover:bg-sunken hover:text-ink'"
          :aria-current="isCurrent(item.name) ? 'page' : undefined"
        >
          <AppIcon :name="item.icon" />
          {{ item.label }}
          <span v-if="item.name === 'actions' && openActions" class="num ml-auto rounded-full bg-brand px-1.5 text-xs text-brand-ink" :aria-label="`${openActions} open`">{{ openActions }}</span>
        </RouterLink>
      </nav>

      <section class="mt-6 min-h-0 flex-1 overflow-y-auto px-3" aria-labelledby="saved-views">
        <h2 id="saved-views" class="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted">Saved views</h2>
        <ul v-if="views.views.length" class="space-y-0.5">
          <li v-for="v in views.views" :key="v.id" class="group flex items-center rounded-lg hover:bg-sunken">
            <button class="min-w-0 flex-1 truncate px-3 py-1.5 text-left text-sm text-muted group-hover:text-ink" @click="openView(v)">{{ v.name }}</button>
            <button class="mr-1 rounded p-1.5 text-muted opacity-0 hover:text-bad focus-visible:opacity-100 group-hover:opacity-100" :aria-label="`Delete saved view ${v.name}`" @click="views.remove(v.id)"><AppIcon name="x" :size="14" /></button>
          </li>
        </ul>
        <p v-else class="px-3 text-xs text-muted">Use “Save view” on the Overview to keep a filter combination.</p>
      </section>

      <div class="space-y-3 border-t border-line p-4">
        <p class="chip"><span class="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" /> Synthetic demo data</p>
        <button class="btn btn-ghost w-full !justify-start text-muted" @click="settings.theme = THEME_NEXT[settings.theme]">
          <AppIcon :name="THEME_ICON[settings.theme]" :size="16" /> Theme: <span class="capitalize">{{ settings.theme }}</span>
        </button>
      </div>
    </aside>

    <div class="min-w-0">
      <!-- Mobile top bar -->
      <header class="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div class="flex items-center gap-2.5">
          <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-brand-ink"><AppIcon name="logo" :size="18" /></span>
          <span class="text-sm font-semibold">Embryology KPIs</span>
        </div>
        <button class="btn btn-ghost !px-2" :aria-label="`Theme: ${settings.theme}. Switch theme`" @click="settings.theme = THEME_NEXT[settings.theme]">
          <AppIcon :name="THEME_ICON[settings.theme]" />
        </button>
      </header>

      <main id="main" tabindex="-1" class="mx-auto max-w-[88rem] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
        <RouterView v-slot="{ Component }">
          <component :is="Component" />
        </RouterView>
      </main>
    </div>

    <!-- Mobile tab bar -->
    <nav aria-label="Main" class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <RouterLink
        v-for="item in NAV"
        :key="item.name"
        :to="{ name: item.name, query: item.name === 'overview' ? filters.query : {} }"
        class="relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium"
        :class="isCurrent(item.name) ? 'text-brand' : 'text-muted'"
        :aria-current="isCurrent(item.name) ? 'page' : undefined"
      >
        <AppIcon :name="item.icon" :size="22" />
        {{ item.label }}
        <span v-if="item.name === 'actions' && openActions" class="num absolute right-[calc(50%-1.75rem)] top-1.5 rounded-full bg-brand px-1.5 text-[10px] leading-4 text-brand-ink" aria-hidden="true">{{ openActions }}</span>
      </RouterLink>
    </nav>

    <ToastHost />
  </div>
</template>
