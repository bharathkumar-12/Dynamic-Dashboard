import { describe, expect, it } from 'vitest'
import { generateCycles } from '../src/lib/dataset.js'
import { applyFilters, DEFAULT_FILTERS, previousWindow, resolveWindow } from '../src/lib/filters.js'
import { KPIS, computeKpi } from '../src/lib/kpis.js'

const END = '2026-06-30'
const cycles = generateCycles({ endDate: END })
const all = { from: null, to: END }

describe('synthetic dataset', () => {
  it('is deterministic for a seed', () => {
    expect(generateCycles({ endDate: END }).slice(0, 50)).toEqual(cycles.slice(0, 50))
    expect(generateCycles({ endDate: END, seed: 7 })[0]).not.toEqual(cycles[0])
  })

  it('has weekday-only dates and a realistic size', () => {
    expect(cycles.length).toBeGreaterThan(1800)
    expect(cycles.length).toBeLessThan(3200)
    for (const c of cycles) {
      const dow = new Date(`${c.date}T00:00:00Z`).getUTCDay()
      expect(dow === 0 || dow === 6).toBe(false)
    }
  })

  it('keeps every cycle internally consistent (funnel never grows)', () => {
    for (const c of cycles) {
      expect(c.pn2).toBeLessThanOrEqual(c.oocytes)
      expect(c.cleaved).toBeLessThanOrEqual(c.pn2)
      expect(c.d2).toBeLessThanOrEqual(c.cleaved)
      expect(c.d3).toBeLessThanOrEqual(c.d2)
      expect(c.blast5).toBeLessThanOrEqual(c.d3)
      expect(c.blastTotal).toBeGreaterThanOrEqual(c.blast5)
      expect(c.blastTotal).toBeLessThanOrEqual(c.d3)
      if (c.method === 'ICSI') expect(c.degenerated + c.pn2 + c.pn1).toBeLessThanOrEqual(c.oocytes)
    }
  })

  it('produces plausible lab rates overall', () => {
    const result = Object.fromEntries(KPIS.map((k) => [k.id, computeKpi(k, cycles)]))
    expect(result['icsi-fertilization'].rate).toBeGreaterThan(70)
    expect(result['icsi-fertilization'].rate).toBeLessThan(92)
    expect(result.cleavage.rate).toBeGreaterThan(97)
    expect(result['icsi-degeneration'].rate).toBeLessThan(10)
    expect(result['icsi-failed-fertilization'].rate).toBeLessThan(5)
  })
})

describe('filters', () => {
  it('filters by slice and by window (inclusive)', () => {
    const f = { ...DEFAULT_FILTERS, period: '30d', clinic: 'Clinic 2' }
    const win = resolveWindow(f, END)
    expect(win).toEqual({ from: '2026-06-01', to: END })
    const rows = applyFilters(cycles, f, { window: win })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((c) => c.clinic === 'Clinic 2' && c.date >= win.from && c.date <= win.to)).toBe(true)
  })

  it('ignores the excepted dimension (used by breakdowns)', () => {
    const f = { ...DEFAULT_FILTERS, clinic: 'Clinic 1' }
    const rows = applyFilters(cycles, f, { window: all, except: ['clinic'] })
    expect(new Set(rows.map((c) => c.clinic)).size).toBe(3)
  })

  it('builds an equally long previous window', () => {
    const win = resolveWindow({ ...DEFAULT_FILTERS, period: '90d' }, END)
    const prev = previousWindow(win)
    expect(win.from).toBe('2026-04-02')
    expect(prev).toEqual({ from: '2026-01-02', to: '2026-04-01' })
    expect(previousWindow({ from: null, to: END })).toBeNull()
  })

  it('swaps a reversed custom range instead of returning nothing', () => {
    const win = resolveWindow({ ...DEFAULT_FILTERS, period: 'custom', from: '2026-05-10', to: '2026-04-01' }, END)
    expect(win).toEqual({ from: '2026-04-01', to: '2026-05-10' })
  })
})
