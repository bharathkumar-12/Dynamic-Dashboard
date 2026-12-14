<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 18 },
})

// 24×24 stroke icons. "|" separates sub-paths.
const ICONS = {
  overview: 'M4 4h6.5v6.5H4z|M13.5 4H20v6.5h-6.5z|M4 13.5h6.5V20H4z|M13.5 13.5H20V20h-6.5z',
  actions: 'M9 4h6v3H9z|M7 5.5H5.5V20h13V5.5H17|M9 14l2 2 4-4',
  settings: 'M4 7h9|M17 7h3|M4 17h3|M11 17h9|M15 4.5v5|M9 14.5v5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M12 2.5v2|M12 19.5v2|M2.5 12h2|M19.5 12h2|M5.2 5.2l1.4 1.4|M17.4 17.4l1.4 1.4|M5.2 18.8l1.4-1.4|M17.4 6.6l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  monitor: 'M3 5h18v11.5H3z|M8 20.5h8|M12 16.5v4',
  filter: 'M3.5 5h17l-6.5 7.8V19l-4-2v-4.2z',
  x: 'M6 6l12 12|M18 6L6 18',
  plus: 'M12 5v14|M5 12h14',
  download: 'M12 4v11|M7.5 10.5L12 15l4.5-4.5|M5 20h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  'chevron-left': 'M15 5l-7 7 7 7',
  'chevron-right': 'M9 5l7 7-7 7',
  'chevron-down': 'M5 9l7 7 7-7',
  alert: 'M12 4l9 16H3z|M12 10v4|M12 17.3v.2',
  trash: 'M5 7h14|M9 7V4.5h6V7|M7 7l1 13h8l1-13|M10 11v6|M14 11v6',
  bookmark: 'M7 4h10v17l-5-4-5 4z',
  'arrow-up': 'M12 19V5|M6 11l6-6 6 6',
  'arrow-down': 'M12 5v14|M6 13l6 6 6-6',
  minus: 'M5 12h14',
  calendar: 'M5 6h14v14H5z|M5 10.5h14|M9 4v4|M15 4v4',
  info: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z|M12 11v5|M12 7.8v.2',
  reset: 'M4.5 12a7.5 7.5 0 1 1 2.3 5.4|M4.5 18.5v-5h5',
  menu: 'M4 7h16|M4 12h16|M4 17h16',
  logo: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z|M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
}

const paths = computed(() => (ICONS[props.name] || '').split('|'))
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    class="shrink-0"
  >
    <path v-for="d in paths" :key="d" :d="d" />
  </svg>
</template>
