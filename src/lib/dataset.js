import { binomial, clamp, mulberry32, pick } from './prng.js'

/**
 * Synthetic cycle-level data for an IVF laboratory.
 * Every record is one oocyte-retrieval cycle with the counts a lab would log
 * (inseminated MII oocytes, 2PN/1PN, cleavage, day-2/3 quality, blastocysts).
 * KPIs are *derived* from these rows, so filters, trends and breakdowns are real.
 *
 * Nothing here is patient data. It is generated, deterministic per seed, and
 * contains two deliberate "incidents" so the dashboard has something to find:
 *   - Clinic 2: blastocyst development drops ~75 days before the end date.
 *   - Embryologist 3: ICSI fertilization dips for a few weeks (~120–75 days ago).
 */
export const DIMENSIONS = {
  clinic: { label: 'Clinic', values: ['Clinic 1', 'Clinic 2', 'Clinic 3'] },
  embryologist: {
    label: 'Embryologist',
    values: ['Embryologist 1', 'Embryologist 2', 'Embryologist 3', 'Embryologist 4', 'Embryologist 5'],
  },
  ageGroup: { label: 'Patient age', values: ['<30', '30-34', '35-39', '40+'] },
  method: { label: 'Insemination', values: ['ICSI', 'IVF'] },
  source: { label: 'Oocyte source', values: ['Own', 'Donor'] },
  cryo: { label: 'Oocyte state', values: ['Fresh', 'Thawed'] },
}

const DAY = 86_400_000
const CLINIC_STAFF = {
  'Clinic 1': ['Embryologist 1', 'Embryologist 2'],
  'Clinic 2': ['Embryologist 3', 'Embryologist 4'],
  'Clinic 3': ['Embryologist 5'],
}
const BASE_OOCYTES = { '<30': 13, '30-34': 11, '35-39': 8.5, '40+': 5.5 }
const AGE_FERT = { '<30': 0.01, '30-34': 0, '35-39': -0.02, '40+': -0.05 }
const AGE_DEV = { '<30': 0.04, '30-34': 0.01, '35-39': -0.03, '40+': -0.09 }

export const isoOf = (t) => new Date(t).toISOString().slice(0, 10)
export const timeOf = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const addDays = (iso, n) => isoOf(timeOf(iso) + n * DAY)

/** Today's date in UTC as YYYY-MM-DD. */
export const todayISO = () => isoOf(Date.now())

export function generateCycles({ endDate = todayISO(), days = 540, seed = 2026 } = {}) {
  const rng = mulberry32(seed)
  const end = timeOf(endDate)
  const cycles = []
  let n = 0

  for (let d = days; d >= 0; d--) {
    const t = end - d * DAY
    const dow = new Date(t).getUTCDay()
    if (dow === 0 || dow === 6) continue // retrievals are weekday work

    const perDay = 4 + Math.floor(rng() * 5)
    for (let i = 0; i < perDay; i++) {
      const clinic = pick(rng, DIMENSIONS.clinic.values, [0.45, 0.35, 0.2])
      const staff = CLINIC_STAFF[clinic]
      const embryologist = staff[Math.floor(rng() * staff.length)]
      const ageGroup = pick(rng, DIMENSIONS.ageGroup.values, [0.14, 0.3, 0.34, 0.22])
      const method = pick(rng, DIMENSIONS.method.values, [0.72, 0.28])
      const source = pick(rng, DIMENSIONS.source.values, [0.86, 0.14])
      const cryo = pick(rng, DIMENSIONS.cryo.values, [0.82, 0.18])

      // Donor oocytes behave like the young age band, whatever the recipient's age.
      const biologicalAge = source === 'Donor' ? '<30' : ageGroup
      const base = source === 'Donor' ? 14 : BASE_OOCYTES[ageGroup]
      const oocytes = Math.max(1, Math.round(base + (rng() + rng() + rng() - 1.5) * base * 0.7))

      const daysAgo = d
      const inDrift = embryologist === 'Embryologist 3' && daysAgo <= 120 && daysAgo >= 75
      const inIncubatorIssue = clinic === 'Clinic 2' && daysAgo <= 75

      // --- fertilization ---
      let degenerated = 0
      let pn2
      let pn1
      if (method === 'ICSI') {
        const pDeg = 0.04 + (ageGroup === '40+' ? 0.01 : 0) + (cryo === 'Thawed' ? 0.02 : 0)
        degenerated = binomial(rng, oocytes, pDeg)
        const survivors = oocytes - degenerated
        const pFert =
          0.84 +
          AGE_FERT[biologicalAge] +
          (clinic === 'Clinic 3' ? -0.015 : 0) +
          (embryologist === 'Embryologist 4' ? 0.01 : 0) +
          (cryo === 'Thawed' ? -0.03 : 0) -
          (inDrift ? 0.2 : 0)
        pn2 = binomial(rng, survivors, clamp(pFert, 0.2, 0.99))
        // occasional total failure (more likely with few oocytes / older patients)
        if (rng() < 0.008 + (ageGroup === '40+' ? 0.015 : 0)) pn2 = 0
        pn1 = binomial(rng, survivors - pn2, 0.14)
      } else {
        pn2 = binomial(rng, oocytes, clamp(0.72 + AGE_FERT[biologicalAge], 0.2, 0.95))
        pn1 = 0
      }

      // --- development (all denominators are 2PN zygotes) ---
      const pCleave = clinic === 'Clinic 3' ? 0.985 : 0.993
      const cleaved = binomial(rng, pn2, pCleave)
      const q2 = clamp(0.88 + AGE_DEV[biologicalAge] * 0.8 - (clinic === 'Clinic 3' ? 0.04 : 0), 0.3, 0.99)
      const d2 = binomial(rng, cleaved, q2)
      const q3 = clamp(0.82 + AGE_DEV[biologicalAge] * 0.5, 0.3, 0.99)
      const d3 = binomial(rng, d2, q3)
      const q5 = clamp(0.8 + AGE_DEV[biologicalAge] * 1.4 - (inIncubatorIssue ? 0.28 : 0), 0.1, 0.97)
      const blast5 = binomial(rng, d3, q5)
      const blastLate = binomial(rng, d3 - blast5, 0.3)

      cycles.push({
        id: `C-${String(++n).padStart(5, '0')}`,
        date: isoOf(t),
        clinic,
        embryologist,
        ageGroup,
        method,
        source,
        cryo,
        oocytes,
        degenerated,
        pn2,
        pn1,
        cleaved,
        d2,
        d3,
        blast5,
        blastTotal: blast5 + blastLate,
      })
    }
  }
  return cycles
}

let cache
/** The dataset the app uses: ends today, so "last 90 days" always has data. */
export function getDataset() {
  if (!cache) {
    const endDate = todayISO()
    cache = { endDate, cycles: generateCycles({ endDate }) }
  }
  return cache
}
