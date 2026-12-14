import { describe, expect, it } from 'vitest'
import { generateCycles } from '../src/lib/dataset.js'
import { DEFAULT_FILTERS } from '../src/lib/filters.js'
import { buildInsights } from '../src/lib/insights.js'
import { SERIES_CSV_HEADERS, buildBreakdown, buildSeries, compareRates, computeKpi, getKpi, seriesCsvRows, statusFor, wilson } from '../src/lib/kpis.js'
import { toCsv } from '../src/lib/csv.js'

const END = '2026-06-30'
const cycles = generateCycles({ endDate: END })
const all = { from: null, to: END }

describe('status', () => {
  it('handles higher-is-better and lower-is-better', () => {
    const fert = getKpi('icsi-fertilization') // competency 65, benchmark 80
    expect(statusFor(fert, 80)).toBe('benchmark')
    expect(statusFor(fert, 79.9)).toBe('competent')
    expect(statusFor(fert, 64.9)).toBe('below')
    const pn1 = getKpi('icsi-1pn') // competency <5, benchmark <1
    expect(statusFor(pn1, 0.5)).toBe('benchmark')
    expect(statusFor(pn1, 1)).toBe('competent') // "<1" is exclusive
    expect(statusFor(pn1, 5)).toBe('below')
    expect(statusFor(pn1, null)).toBe('nodata')
  })
})

describe('computeKpi', () => {
  it('sums numerators and denominators and ignores IVF for ICSI-only KPIs', () => {
    const rows = [
      { method: 'ICSI', oocytes: 10, pn2: 8, pn1: 0, degenerated: 1 },
      { method: 'ICSI', oocytes: 10, pn2: 0, pn1: 1, degenerated: 0 },
      { method: 'IVF', oocytes: 10, pn2: 7, pn1: 0, degenerated: 0 },
    ]
    const fert = computeKpi(getKpi('icsi-fertilization'), rows)
    expect([fert.num, fert.den, fert.cycles]).toEqual([8, 20, 2])
    expect(fert.rate).toBe(40)
    expect(fert.status).toBe('below')
    expect(fert.lowN).toBe(true)
    const failed = computeKpi(getKpi('icsi-failed-fertilization'), rows)
    expect([failed.num, failed.den]).toEqual([1, 2])
  })

  it('returns no-data for an empty selection', () => {
    const r = computeKpi(getKpi('icsi-fertilization'), [])
    expect(r.rate).toBeNull()
    expect(r.status).toBe('nodata')
  })

  it('shows nothing for ICSI KPIs when only IVF cycles are selected', () => {
    const ivf = cycles.filter((c) => c.method === 'IVF')
    expect(computeKpi(getKpi('icsi-degeneration'), ivf).status).toBe('nodata')
    expect(computeKpi(getKpi('cleavage'), ivf).rate).toBeGreaterThan(90)
  })
})

describe('wilson interval', () => {
  it('brackets the point estimate and stays within 0–100', () => {
    const [lo, hi] = wilson(80, 100)
    expect(lo).toBeLessThan(80)
    expect(hi).toBeGreaterThan(80)
    expect(lo).toBeCloseTo(71.1, 0)
    expect(hi).toBeCloseTo(86.7, 0)
    const [l0, h0] = wilson(0, 20)
    expect(l0).toBe(0)
    expect(h0).toBeGreaterThan(0)
    expect(wilson(0, 0)).toBeNull()
  })
})

describe('compareRates', () => {
  it('reads direction correctly', () => {
    const higher = getKpi('cleavage')
    const lower = getKpi('icsi-degeneration')
    expect(compareRates(higher, { rate: 96 }, { rate: 99 })).toMatchObject({ tone: 'worse' })
    expect(compareRates(lower, { rate: 3 }, { rate: 6 })).toMatchObject({ tone: 'better' })
    expect(compareRates(higher, { rate: 90 }, { rate: 90.01 })).toMatchObject({ tone: 'flat' })
    expect(compareRates(higher, { rate: 90 }, null)).toBeNull()
  })
})

describe('series & control limits', () => {
  it('buckets weekly for short windows, monthly for long ones', () => {
    const def = getKpi('cleavage')
    const recent = cycles.filter((c) => c.date >= '2026-04-01')
    expect(buildSeries(def, recent, { from: '2026-04-01', to: END }).granularity).toBe('week')
    expect(buildSeries(def, cycles, all).granularity).toBe('month')
  })

  it('puts the centre line at the pooled rate with ordered limits', () => {
    const def = getKpi('icsi-fertilization')
    const s = buildSeries(def, cycles, all)
    const pooled = computeKpi(def, cycles).rate
    expect(s.centre).toBeCloseTo(pooled, 6)
    for (const p of s.points.filter((x) => !x.partial)) {
      expect(p.lcl).toBeLessThanOrEqual(s.centre)
      expect(p.ucl).toBeGreaterThanOrEqual(s.centre)
      expect(p.ucl).toBeLessThanOrEqual(100)
      expect(p.lcl).toBeGreaterThanOrEqual(0)
    }
  })

  it('keeps partial first/last buckets off the control chart', () => {
    const def = getKpi('cleavage')
    // a window starting on a Thursday leaves the first week mostly empty
    const rows = cycles.filter((c) => c.date >= '2026-04-02')
    const s = buildSeries(def, rows, { from: '2026-04-02', to: END })
    const first = s.points[0]
    expect(first.partial).toBe(true)
    expect(first.ucl).toBeNull()
    expect(first.outOfControl).toBe(false)
    expect(s.points.slice(1, -1).every((p) => !p.partial)).toBe(true)
  })

  it('flags the injected Embryologist 3 drift as out of control', () => {
    const def = getKpi('icsi-fertilization')
    const e3 = cycles.filter((c) => c.embryologist === 'Embryologist 3')
    const s = buildSeries(def, e3, { from: '2026-01-01', to: END })
    expect(s.points.some((p) => p.outOfControl && p.rate < s.centre)).toBe(true)
  })
})

describe('breakdown & insights', () => {
  it('shows the Clinic 2 blastocyst incident', () => {
    const def = getKpi('day5-blastulation')
    const recent = cycles.filter((c) => c.date >= '2026-04-15')
    const rows = Object.fromEntries(buildBreakdown(def, recent, 'clinic').map((r) => [r.value, r.rate]))
    expect(rows['Clinic 2']).toBeLessThan(rows['Clinic 1'] - 8)
  })

  it('surfaces that incident in the attention list', () => {
    const items = buildInsights({ cycles, filters: { ...DEFAULT_FILTERS, period: '90d' }, window: { from: '2026-04-02', to: END } })
    expect(items.length).toBeGreaterThan(0)
    expect(items.some((i) => i.slice?.clinic === 'Clinic 2')).toBe(true)
    expect(items.length).toBeLessThanOrEqual(6)
    for (let i = 1; i < items.length; i++) expect(items[i - 1].score).toBeGreaterThanOrEqual(items[i].score)
  })
})

describe('series export', () => {
  it('exports every point, leaving limits empty for partial periods', () => {
    const def = getKpi('cleavage')
    const s = buildSeries(def, cycles.filter((c) => c.date >= '2026-04-02'), { from: '2026-04-02', to: END })
    const rows = seriesCsvRows(s.points)
    expect(rows).toHaveLength(s.points.length)
    expect(rows.every((r) => r.length === SERIES_CSV_HEADERS.length)).toBe(true)
    expect(rows[0][4]).toBe('')
    expect(rows[0][6]).toBe('partial period')
    expect(rows[2][4]).toMatch(/^\d+\.\d{2}$/)
  })
})

describe('csv', () => {
  it('quotes cells and neutralises formula injection', () => {
    expect(toCsv(['a', 'b'], [['x,y', 'say "hi"'], ['=SUM(A1)', '+1']])).toBe('a,b\n"x,y","say ""hi"""\n\'=SUM(A1),\'+1')
  })
})
