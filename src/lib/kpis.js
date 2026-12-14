import { addDays, DIMENSIONS } from './dataset.js'
import { fmtDate, fmtMonth } from './format.js'

/**
 * KPI definitions. `competency` is the minimum acceptable level and `benchmark`
 * the aspirational one, in the spirit of the Vienna Consensus indicators.
 * The numbers are illustrative defaults for this demo – a real lab would load
 * its own validated targets.
 *
 * `direction`: 'higher' = bigger is better, 'lower' = smaller is better.
 * `scope`: 'icsi' KPIs only make sense for ICSI cycles.
 * `num`/`den` read the counts off one cycle row; rate = Σnum / Σden.
 */
export const KPIS = [
  {
    id: 'icsi-fertilization',
    title: 'ICSI normal fertilization rate',
    short: 'ICSI fertilization',
    group: 'Fertilization',
    direction: 'higher',
    competency: 65,
    benchmark: 80,
    scope: 'icsi',
    definition: '2PN zygotes ÷ oocytes injected (MII)',
    numLabel: '2PN zygotes',
    denLabel: 'injected oocytes',
    num: (c) => c.pn2,
    den: (c) => c.oocytes,
  },
  {
    id: 'icsi-1pn',
    title: '1PN rate (ICSI)',
    short: '1PN rate',
    group: 'Fertilization',
    direction: 'lower',
    competency: 5,
    benchmark: 1,
    scope: 'icsi',
    definition: '1PN zygotes ÷ oocytes injected (MII)',
    numLabel: '1PN zygotes',
    denLabel: 'injected oocytes',
    num: (c) => c.pn1,
    den: (c) => c.oocytes,
  },
  {
    id: 'icsi-degeneration',
    title: 'ICSI degeneration rate',
    short: 'Degeneration',
    group: 'Fertilization',
    direction: 'lower',
    competency: 10,
    benchmark: 5,
    scope: 'icsi',
    definition: 'Oocytes degenerated after injection ÷ oocytes injected',
    numLabel: 'degenerated oocytes',
    denLabel: 'injected oocytes',
    num: (c) => c.degenerated,
    den: (c) => c.oocytes,
  },
  {
    id: 'icsi-failed-fertilization',
    title: 'Total fertilization failure (ICSI)',
    short: 'Failed fertilization',
    group: 'Fertilization',
    direction: 'lower',
    competency: 5,
    benchmark: 1,
    scope: 'icsi',
    definition: 'ICSI cycles with no 2PN zygote ÷ ICSI cycles',
    numLabel: 'failed cycles',
    denLabel: 'ICSI cycles',
    num: (c) => (c.pn2 === 0 ? 1 : 0),
    den: () => 1,
  },
  {
    id: 'cleavage',
    title: 'Cleavage rate',
    short: 'Cleavage',
    group: 'Embryo development',
    direction: 'higher',
    competency: 95,
    benchmark: 99,
    scope: 'all',
    definition: 'Zygotes that cleaved ÷ 2PN zygotes',
    numLabel: 'cleaved embryos',
    denLabel: '2PN zygotes',
    num: (c) => c.cleaved,
    den: (c) => c.pn2,
  },
  {
    id: 'day2-development',
    title: 'Day 2 embryo development rate',
    short: 'Day 2 development',
    group: 'Embryo development',
    direction: 'higher',
    competency: 50,
    benchmark: 80,
    scope: 'all',
    definition: 'Good-quality day 2 embryos ÷ 2PN zygotes',
    numLabel: 'day 2 embryos',
    denLabel: '2PN zygotes',
    num: (c) => c.d2,
    den: (c) => c.pn2,
  },
  {
    id: 'day3-development',
    title: 'Day 3 embryo development rate',
    short: 'Day 3 development',
    group: 'Embryo development',
    direction: 'higher',
    competency: 45,
    benchmark: 70,
    scope: 'all',
    definition: 'Good-quality day 3 embryos ÷ 2PN zygotes',
    numLabel: 'day 3 embryos',
    denLabel: '2PN zygotes',
    num: (c) => c.d3,
    den: (c) => c.pn2,
  },
  {
    id: 'day5-blastulation',
    title: 'Day 5 blastulation rate',
    short: 'Day 5 blastulation',
    group: 'Blastocyst',
    direction: 'higher',
    competency: 40,
    benchmark: 60,
    scope: 'all',
    definition: 'Blastocysts on day 5 ÷ 2PN zygotes',
    numLabel: 'day 5 blastocysts',
    denLabel: '2PN zygotes',
    num: (c) => c.blast5,
    den: (c) => c.pn2,
  },
  {
    id: 'overall-blastocyst',
    title: 'Overall blastocyst rate',
    short: 'Overall blastocyst',
    group: 'Blastocyst',
    direction: 'higher',
    competency: 50,
    benchmark: 70,
    scope: 'all',
    definition: 'Blastocysts on day 5 or 6 ÷ 2PN zygotes',
    numLabel: 'blastocysts',
    denLabel: '2PN zygotes',
    num: (c) => c.blastTotal,
    den: (c) => c.pn2,
  },
]

export const KPI_GROUPS = ['Fertilization', 'Embryo development', 'Blastocyst']
export const getKpi = (id) => KPIS.find((k) => k.id === id)

/** Below this many observations a rate is shown with a small-sample warning. */
export const MIN_N = 30

export const STATUS = {
  benchmark: { label: 'Meets benchmark', short: 'Benchmark' },
  competent: { label: 'Meets competency', short: 'Competent' },
  below: { label: 'Below competency', short: 'Below' },
  nodata: { label: 'No data', short: 'No data' },
}

/** Is `rate` on the good side of `limit`? ("<" for lower-is-better, "≥" otherwise.) */
function meets(def, rate, limit) {
  return def.direction === 'higher' ? rate >= limit : rate < limit
}

export function statusFor(def, rate) {
  if (rate == null) return 'nodata'
  if (meets(def, rate, def.benchmark)) return 'benchmark'
  if (meets(def, rate, def.competency)) return 'competent'
  return 'below'
}

export function limitText(def, limit) {
  return `${def.direction === 'higher' ? '≥' : '<'} ${limit}%`
}

/** Wilson score interval, in percent. Behaves well for small n and extreme rates. */
export function wilson(num, den, z = 1.96) {
  if (!den) return null
  const p = num / den
  const z2 = z * z
  const centre = (p + z2 / (2 * den)) / (1 + z2 / den)
  const half = (z * Math.sqrt((p * (1 - p)) / den + z2 / (4 * den * den))) / (1 + z2 / den)
  return [Math.max(0, centre - half) * 100, Math.min(1, centre + half) * 100]
}

export function computeKpi(def, cycles) {
  let num = 0
  let den = 0
  let n = 0
  for (const c of cycles) {
    if (def.scope === 'icsi' && c.method !== 'ICSI') continue
    num += def.num(c)
    den += def.den(c)
    n++
  }
  const rate = den > 0 ? (num / den) * 100 : null
  return { id: def.id, num, den, cycles: n, rate, status: statusFor(def, rate), lowN: den > 0 && den < MIN_N, ci: wilson(num, den) }
}

/**
 * Change vs the previous period in percentage points, plus whether that is an
 * improvement given the KPI's direction. `null` if either period lacks data.
 */
export function compareRates(def, current, previous) {
  if (!previous || current.rate == null || previous.rate == null) return null
  const delta = current.rate - previous.rate
  const good = def.direction === 'higher' ? delta : -delta
  return { delta, tone: Math.abs(delta) < 0.05 ? 'flat' : good > 0 ? 'better' : 'worse' }
}

// ---------- time series ----------

function weekStart(iso) {
  const dow = (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7 // Monday = 0
  return addDays(iso, -dow)
}

/** Weekly buckets for windows up to ~4 months, monthly beyond that. */
export function granularityFor(cycles, win) {
  const first = win.from || (cycles.length ? cycles[0].date : win.to)
  const span = (Date.parse(win.to) - Date.parse(first)) / 86_400_000
  return span <= 125 ? 'week' : 'month'
}

/**
 * Bucketed rate series with p-chart control limits (±3σ around the pooled rate).
 * A point outside the limits is a statistically unusual period worth a look.
 */
export function buildSeries(def, cycles, win) {
  const gran = granularityFor(cycles, win)
  const buckets = new Map()
  for (const c of cycles) {
    if (def.scope === 'icsi' && c.method !== 'ICSI') continue
    const key = gran === 'week' ? weekStart(c.date) : c.date.slice(0, 7)
    const b = buckets.get(key) || { key, num: 0, den: 0 }
    b.num += def.num(c)
    b.den += def.den(c)
    buckets.set(key, b)
  }
  const points = [...buckets.values()].sort((a, b) => (a.key < b.key ? -1 : 1)).filter((b) => b.den > 0)
  // The first and last bucket are often only partly covered by the window. Their
  // small n would give huge control limits, so they are plotted but kept out of the
  // control chart (no limits, never flagged).
  const sorted = points.map((p) => p.den).sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0
  const isPartial = (p, i) => points.length >= 4 && (i === 0 || i === points.length - 1) && p.den < 0.6 * median
  const full = points.filter((p, i) => !isPartial(p, i))
  const totalNum = full.reduce((s, p) => s + p.num, 0)
  const totalDen = full.reduce((s, p) => s + p.den, 0)
  const pbar = totalDen ? totalNum / totalDen : 0
  return {
    granularity: gran,
    centre: pbar * 100,
    points: points.map((p, i) => {
      const rate = (p.num / p.den) * 100
      if (isPartial(p, i)) {
        return { key: p.key, label: gran === 'week' ? fmtDate(p.key, { year: false }) : fmtMonth(p.key), num: p.num, den: p.den, rate, ucl: null, lcl: null, partial: true, outOfControl: false }
      }
      const sigma = Math.sqrt((pbar * (1 - pbar)) / p.den) * 100
      const ucl = Math.min(100, pbar * 100 + 3 * sigma)
      const lcl = Math.max(0, pbar * 100 - 3 * sigma)
      return {
        key: p.key,
        label: gran === 'week' ? fmtDate(p.key, { year: false }) : fmtMonth(p.key),
        num: p.num,
        den: p.den,
        rate,
        ucl,
        lcl,
        partial: false,
        outOfControl: p.den >= MIN_N && (rate > ucl || rate < lcl),
      }
    }),
  }
}

// ---------- breakdowns ----------

export function buildBreakdown(def, cycles, dim) {
  const rows = DIMENSIONS[dim].values.map((value) => {
    const subset = cycles.filter((c) => c[dim] === value)
    return { value, ...computeKpi(def, subset) }
  })
  return rows.filter((r) => r.den > 0)
}

// ---------- export ----------

export const SERIES_CSV_HEADERS = ['Period', 'Rate %', 'Numerator', 'Denominator', 'Lower limit %', 'Upper limit %', 'Flag']

/** CSV rows for a series. Partial periods have no control limits, so those cells stay empty. */
export function seriesCsvRows(points) {
  const f = (v) => (v == null ? '' : v.toFixed(2))
  return points.map((p) => [p.key, f(p.rate), p.num, p.den, f(p.lcl), f(p.ucl), p.partial ? 'partial period' : p.outOfControl ? 'outside limits' : 'in control'])
}
