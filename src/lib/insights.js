import { applyFilters, previousWindow } from './filters.js'
import { buildBreakdown, compareRates, computeKpi, KPIS, limitText, MIN_N } from './kpis.js'
import { fmtPct, fmtPts } from './format.js'

const MIN_SLICE_DEN = 80
const OUTLIER_PTS = 6
const WORSE_PTS = 3

/**
 * Rule-based "needs attention" list. Deterministic and explainable: each item
 * says which rule fired, with the numbers, so nobody has to trust a black box.
 */
export function buildInsights({ cycles, filters, window }) {
  const current = applyFilters(cycles, filters, { window })
  const prevWin = previousWindow(window)
  const previous = prevWin ? applyFilters(cycles, filters, { window: prevWin }) : null
  const items = []

  for (const def of KPIS) {
    const cur = computeKpi(def, current)
    if (cur.rate == null || cur.den < MIN_N) continue

    if (cur.status === 'below') {
      items.push({
        id: `${def.id}:below`,
        key: `below:${def.id}`,
        kpiId: def.id,
        severity: 'high',
        score: 100,
        title: `${def.short} is below competency`,
        detail: `${fmtPct(cur.rate)} against a minimum of ${limitText(def, def.competency)} (${cur.num.toLocaleString('en-US')} of ${cur.den.toLocaleString('en-US')}).`,
      })
    }

    if (previous) {
      const cmp = compareRates(def, cur, computeKpi(def, previous))
      if (cmp && cmp.tone === 'worse' && Math.abs(cmp.delta) >= WORSE_PTS && cur.status !== 'below') {
        items.push({
          id: `${def.id}:trend`,
          key: `trend:${def.group}`,
          kpiId: def.id,
          severity: 'medium',
          score: 50 + Math.abs(cmp.delta),
          title: `${def.short} is getting worse`,
          detail: `${fmtPts(cmp.delta)} versus the previous period, now ${fmtPct(cur.rate)}.`,
        })
      }
    }

    // Look for one clinic or embryologist pulling the overall number down.
    for (const dim of ['clinic', 'embryologist']) {
      if (filters[dim] !== 'All') continue
      const slices = buildBreakdown(def, current, dim).filter((s) => s.den >= MIN_SLICE_DEN)
      const worst = slices
        .map((s) => ({ ...s, gap: def.direction === 'higher' ? cur.rate - s.rate : s.rate - cur.rate }))
        .sort((a, b) => b.gap - a.gap)[0]
      if (worst && worst.gap >= OUTLIER_PTS) {
        items.push({
          id: `${def.id}:${dim}:${worst.value}`,
          key: `${dim}:${worst.value}`,
          kpiId: def.id,
          severity: worst.status === 'below' ? 'high' : 'medium',
          score: (worst.status === 'below' ? 80 : 40) + worst.gap,
          title: `${worst.value}: ${def.short.toLowerCase()} stands out`,
          detail: `${fmtPct(worst.rate)} vs ${fmtPct(cur.rate)} overall (${fmtPts(-worst.gap)}), n = ${worst.den.toLocaleString('en-US')}.`,
          slice: { [dim]: worst.value },
        })
      }
    }
  }

  // Related KPIs move together (day 5 and overall blastocyst, say): keep the strongest per topic.
  const best = new Map()
  for (const item of items) if (!best.has(item.key) || best.get(item.key).score < item.score) best.set(item.key, item)
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 6)
}
