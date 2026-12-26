// Risk score, calculated from the data files. The rule is described in README.md.
//
// Every indicator is a year-over-year change. No change scores 50, a change of
// fullScalePct or more for the worse scores 100, and one for the better scores 0.
const DEFAULT_FULL_SCALE_PCT = 50
// Staff numbers move far less in a year than share prices or layoffs do.
const STAFF_FULL_SCALE_PCT = 10

const DAY_MS = 24 * 60 * 60 * 1000

const pctChange = (now, before) => ((now - before) / before) * 100
const sum = (items, key) => items.reduce((total, item) => total + item[key], 0)
const mean = values => values.reduce((a, b) => a + b, 0) / values.length

function indicatorScore({ change, worseWhen, fullScalePct = DEFAULT_FULL_SCALE_PCT }) {
  const worse = worseWhen === 'up' ? change : -change
  return Math.min(100, Math.max(0, 50 + (worse / fullScalePct) * 50))
}

// Scales a year-to-date count up to a full year.
function annualise(count, asOf) {
  const date = new Date(asOf)
  const start = Date.UTC(date.getUTCFullYear(), 0, 1)
  const end = Date.UTC(date.getUTCFullYear() + 1, 0, 1)
  return (count * (end - start)) / (date.getTime() + DAY_MS - start)
}

function indicatorsByLayer({ market, blr, publicData }) {
  const { bse_it_index: index, us_layoffs: layoffs } = market
  const { companies: employers } = publicData.it_staff
  const { commercial_realestate: office } = blr

  return {
    hiring: [
      {
        label: 'Big IT staff',
        change: pctChange(sum(employers, 'headcount'), sum(employers, 'year_ago_headcount')),
        worseWhen: 'down',
        fullScalePct: STAFF_FULL_SCALE_PCT,
        date: employers.map(co => co.quarter_end).sort()[0],
      },
    ],
    market: [
      {
        label: 'Nifty IT',
        change: pctChange(index.current, index.year_ago.value),
        worseWhen: 'down',
        date: market._meta.last_updated,
      },
      {
        label: 'Tech layoffs, annual pace',
        change: pctChange(annualise(layoffs.ytd_2026, layoffs.last_updated), layoffs.full_year_2025),
        worseWhen: 'up',
        date: layoffs.last_updated,
      },
    ],
    blr_ground: [
      {
        label: 'Office absorption',
        change: pctChange(office.grade_a_absorption_msqft, office.grade_a_absorption_prev_year),
        worseWhen: 'down',
        date: office.last_updated,
      },
    ],
  }
}

export function calculateScore({ scores, market, blr, publicData }) {
  const { weights, thresholds } = scores.score
  const indicators = indicatorsByLayer({ market, blr, publicData })

  const layers = Object.entries(weights).map(([key, weight]) => {
    const items = indicators[key].map(item => ({ ...item, score: indicatorScore(item) }))
    return { key, weight, indicators: items, score: mean(items.map(item => item.score)) }
  })

  const totalWeight = sum(layers, 'weight')
  const composite = Math.round(
    layers.reduce((total, layer) => total + layer.score * layer.weight, 0) / totalWeight
  )
  const { label } = Object.values(thresholds).find(({ max }) => composite <= max)

  return { composite, label, layers }
}
