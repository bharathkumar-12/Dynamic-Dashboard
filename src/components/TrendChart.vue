<script setup>
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import { Chart, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler } from 'chart.js'
import { fmtInt, fmtPct } from '@/lib/format.js'
import { limitText } from '@/lib/kpis.js'
import { useSettingsStore } from '@/stores/settings.js'

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const props = defineProps({
  def: { type: Object, required: true },
  series: { type: Object, required: true },
  showLimits: { type: Boolean, default: true },
})
const settings = useSettingsStore()

/** Read a colour token from CSS so charts follow the active theme. */
function token(name, alpha = 1) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim().split(/\s+/)
  return `rgba(${raw.join(', ')}, ${alpha})`
}

const chartData = computed(() => {
  void settings.resolvedTheme // recompute colours when the theme flips
  const pts = props.series.points
  const brand = token('brand')
  const flat = (value) => pts.map(() => value)
  const datasets = [
    {
      label: 'Rate',
      data: pts.map((p) => p.rate),
      borderColor: brand,
      backgroundColor: token('brand', 0.1),
      fill: true,
      tension: 0.25,
      borderWidth: 2,
      pointRadius: pts.map((p) => (p.outOfControl ? 6 : 3)),
      pointStyle: pts.map((p) => (p.outOfControl ? 'triangle' : 'circle')),
      pointBackgroundColor: pts.map((p) => (p.outOfControl ? token('bad') : brand)),
      pointBorderColor: token('surface'),
      pointBorderWidth: 1.5,
      pointHoverRadius: 7,
      order: 1,
    },
    {
      label: `Benchmark ${limitText(props.def, props.def.benchmark)}`,
      data: flat(props.def.benchmark),
      borderColor: token('ok'),
      borderDash: [6, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      order: 3,
    },
    {
      label: `Competency ${limitText(props.def, props.def.competency)}`,
      data: flat(props.def.competency),
      borderColor: token('warn'),
      borderDash: [2, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      order: 3,
    },
  ]
  if (props.showLimits) {
    const limitStyle = { borderColor: token('muted', 0.7), borderWidth: 1, pointRadius: 0, pointHoverRadius: 0, stepped: 'middle', order: 4 }
    datasets.push(
      { ...limitStyle, label: 'Upper control limit (3σ)', data: pts.map((p) => p.ucl), borderDash: [] },
      { ...limitStyle, label: 'Lower control limit (3σ)', data: pts.map((p) => p.lcl), borderDash: [] },
    )
  }
  return { labels: pts.map((p) => p.label), datasets }
})

const options = computed(() => {
  void settings.resolvedTheme
  const text = token('muted')
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: settings.reduceMotion ? false : { duration: 350 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'bottom', labels: { color: text, usePointStyle: false, boxWidth: 26, boxHeight: 2, padding: 16, font: { family: 'IBM Plex Sans Variable', size: 12 } } },
      tooltip: {
        backgroundColor: token('ink'),
        titleColor: token('canvas'),
        bodyColor: token('canvas'),
        padding: 10,
        cornerRadius: 8,
        filter: (item) => item.datasetIndex < 3,
        callbacks: {
          label: (c) => `${c.dataset.label.split(' ')[0]}: ${fmtPct(c.parsed.y)}`,
          afterBody: (items) => {
            const p = props.series.points[items[0].dataIndex]
            return [`${fmtInt(p.num)} of ${fmtInt(p.den)}`, p.partial ? 'Partial period (not on control chart)' : p.outOfControl ? 'Outside control limits' : '']
          },
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: text, maxRotation: 0, autoSkip: true, maxTicksLimit: 10, font: { size: 11 } } },
      y: {
        grace: '8%',
        max: 100,
        grid: { color: token('line', 0.7) },
        border: { display: false },
        ticks: { color: text, callback: (v) => `${v}%`, font: { family: 'IBM Plex Sans Variable', size: 11 } },
      },
    },
  }
})

const summary = computed(() => {
  const pts = props.series.points
  if (!pts.length) return 'No data to chart.'
  const out = pts.filter((p) => p.outOfControl).length
  return `${props.def.title} by ${props.series.granularity}, from ${fmtPct(pts[0].rate)} to ${fmtPct(pts[pts.length - 1].rate)}. ${out} ${out === 1 ? 'period is' : 'periods are'} outside control limits.`
})
</script>

<template>
  <div class="h-72 sm:h-80">
    <Line :key="settings.resolvedTheme" :data="chartData" :options="options" role="img" :aria-label="summary" />
  </div>
</template>
