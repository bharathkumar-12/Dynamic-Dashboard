# Embryology KPI Dashboard

A quality-monitoring dashboard for an IVF laboratory. It turns cycle-level lab counts into the indicators embryology teams actually track (fertilization, cleavage, blastocyst development), shows where each one sits against its competency and benchmark targets, and helps the team decide what to do about the ones that slip.

> **All data is synthetic.** About 2,300 cycles covering the last 18 months are generated in the browser from a fixed seed. There is no backend and no patient data.

![Overview](docs/screenshots/overview.png)

| KPI detail with control chart | Dark theme | Mobile |
| --- | --- | --- |
| ![KPI detail](docs/screenshots/kpi-detail.png) | ![Dark overview](docs/screenshots/overview-dark.png) | ![Mobile](docs/screenshots/mobile-overview.png) |

## What it does

- **Nine lab KPIs computed from case-level data**, not hard-coded. Each rate is `Σ numerator ÷ Σ denominator` over the filtered cycles, shown with counts, a 95% Wilson confidence interval, and change versus the previous period of equal length.
- **Status that never relies on colour alone.** Every KPI is *Meets benchmark*, *Meets competency* or *Below competency*, with a different icon shape and text for each. Targets know whether higher or lower is better.
- **Filters that actually filter.** Period (30 days to all time, or a custom range), clinic, embryologist, patient age, insemination method, oocyte source and oocyte state. They sync to the URL (shareable links), persist in `localStorage`, and invalid URL values fall back to defaults. ICSI-only indicators say so when the filters exclude ICSI cycles.
- **Needs attention.** A rule-based, explainable list: indicators below competency, indicators getting worse versus the previous period, and a clinic or embryologist pulling a number down. Each item shows the numbers behind it and can apply the matching filter in one click.
- **KPI detail pages** (`/kpi/:id`): weekly or monthly trend with benchmark and competency lines, optional **±3σ p-chart control limits** that flag unusual periods, partial first and last periods kept off the control chart, a "compare by" breakdown for any dimension, a data table alternative for the chart, and CSV export.
- **Corrective actions.** Create an action from any KPI, track it Open → In progress → Done with owner, due date and priority, search and filter, delete with undo. Overdue items are highlighted.
- **Saved views**, light/dark/system theme (no flash on load), reduced-motion setting, and a settings page that lists the targets in use.

The demo data contains two deliberate incidents so there is something to find: a Clinic 2 blastocyst-development drop in the last ~75 days, and an Embryologist 3 ICSI fertilization dip a few months ago. Open *Needs attention* on the Overview, or switch the 12-month ICSI fertilization chart to monthly and look for the red triangle.

### About the targets

Competency and benchmark values are illustrative defaults modelled on the Vienna Consensus laboratory indicators. A real lab would load its own validated targets. They live in one place, `src/lib/kpis.js`.

## Stack

Vue 3 (`<script setup>`), Pinia, Vue Router, Chart.js via vue-chartjs, Tailwind CSS 3, Vite 7, Vitest. Fonts (IBM Plex Sans) are self-hosted through Fontsource, so there are no third-party requests at runtime.

Charts are only used on the KPI detail page and live in their own lazy chunk. The overview uses lightweight SVG sparklines.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run lint
npm run build    # static output in dist/
npm run preview
```

Requires Node 20.19+ or 22.12+ (a Vite 7 requirement). The build is fully static, so it can be hosted anywhere (Netlify, GitHub Pages, S3). Deep links such as `/kpi/cleavage` need the usual single-page-app fallback to `index.html`.

## How it is organised

```
src/
  lib/            pure, framework-free logic (the tested core)
    dataset.js      seeded synthetic cycle generator
    kpis.js         KPI definitions, rates, status, Wilson CI, series + control limits, breakdowns
    filters.js      period windows, previous-period window, slice filtering
    insights.js     rule-based "needs attention" engine
    csv.js, format.js, storage.js, prng.js
  stores/         Pinia: filters (URL/localStorage), settings, actions, saved views
  composables/    useDashboard (derived KPI state), useToast
  components/     KpiCard, FilterBar, TrendChart, BreakdownChart, StatusBadge, dialogs…
  views/          Overview, KpiDetail, Actions, Settings
tests/            Vitest
```

### Plugging in a real backend

All numbers come from `getDataset()` in `src/lib/dataset.js`, which returns an array of cycle records. Replace it with a fetch that returns the same shape (see `generateCycles`) and everything downstream (KPIs, filters, insights, charts) keeps working. Corrective actions and saved views go through their Pinia stores, which are the only place that touches `localStorage`.

## Testing

`npm test` runs 22 unit tests over the logic that matters most:

- dataset determinism, plausible lab rates, and funnel consistency (every stage ≤ the previous one)
- filter windows, previous-period maths, reversed custom ranges, slice exclusion for breakdowns
- status rules for higher-is-better and lower-is-better KPIs, including the exclusive "<" boundary
- Wilson confidence interval, period-over-period direction, control-limit ordering and partial-period handling
- that the injected incidents are detected and surfaced by the insights engine
- CSV escaping and formula-injection protection

The UI was also exercised in a real browser during the rewrite (Playwright): filters and URL sync, empty states, drill-down, exports, corrective-action create/move/delete/undo, saved views, theme persistence, legacy redirects and 404s, plus axe-core audits in light and dark with no violations, and no horizontal overflow at 390 px.

## Accessibility

Landmarks and a skip link, labelled form controls, native `<dialog>` for modals (focus trap, Escape to close), status conveyed by icon shape plus text, charts with a text summary and a table alternative, visible focus rings, and `prefers-reduced-motion` support.

## Limitations

- Synthetic data only; the numbers are not clinical evidence.
- State is stored in the browser, so there is no multi-user sync.
- Control limits assume a simple p-chart. Over-dispersed real data would call for a Laney p′ chart.
- The "attention" rules are deliberately simple and transparent, not statistical alarms.

## What changed from the original

The first version was a generic dashboard template with one KPI page whose filters did nothing, trend arrows that were hard-coded, one chart reused for every KPI, and placeholder Planner/Profile/Task pages. This version replaces it with a single coherent product:

- Real data model and KPI maths, with tests.
- Working filters, drill-down, exports and an actions workflow. The old Task, Planner, Profile and About demo pages were removed; `/task` now redirects to `/actions` and `/profile` to `/settings`.
- Entry bundle cut from 1.29 MB (427 kB gzip) to about 72 kB (28 kB gzip), because the app no longer registers every FontAwesome icon. Icons are a small inline set.
- Vite 5 → 7, with the repo cleaned of committed `.DS_Store`, a 17 MB unused image, and an unrelated PDF.
