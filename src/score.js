// Risk score, calculated from the data files. The rule is described in README.md.
//
// Every indicator is a year-over-year change. No change scores 50, a change of
// FULL_SCALE_PCT or more for the worse scores 100, and one for the better scores 0.
const FULL_SCALE_PCT = 50

const DAY_MS = 24 * 60 * 60 * 1000

const pctChange = (now, before) => ((now - before) / before) * 100
const sum = (items, key) => items.reduce((total, item) => total + item[key], 0)
const mean = values => values.reduce((a, b) => a + b, 0) / values.length

function indicatorScore({ change, worseWhen }) {
  const worse = worseWhen === 'up' ? change : -change
  return Math.min(100, Math.max(0, 50 + (worse / FULL_SCALE_PCT) * 50))
}

// Scales a year-to-date count up to a full year.
function annualise(count, asOf) {
  const date = new Date(asOf)
  const start = Date.UTC(date.getUTCFullYear(), 0, 1)
  const end = Date.UTC(date.getUTCFullYear() + 1, 0, 1)
  return (count * (end - start)) / (date.getTime() + DAY_MS - start)
}

function indicatorsByLayer({ market, hiring, blr, publicData }) {
  const { bse_it_index: index, us_layoffs: layoffs } = market
  const { campus_hiring: campus } = hiring
  const { companies: employers } = publicData.it_staff
  const { commercial_realestate: office, consumer_economy: consumer } = blr

  return {
    hiring: [
      {
        label: 'Big IT staff',
        change: pctChange(sum(employers, 'headcount'), sum(employers, 'year_ago_headcount')),
        worseWhen: 'down',
        date: employers.map(co => co.quarter_end).sort()[0],
      },
      {
        label: 'Campus hiring',
        change: pctChange(sum(campus.companies, 'fy26_target'), sum(campus.companies, 'fy25_actual')),
        worseWhen: 'down',
        date: campus.last_updated,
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
        label: 'Office vacancy',
        change: pctChange(office.vacancy_rate_pct, office.vacancy_rate_prev_year_pct),
        worseWhen: 'up',
        date: office.last_updated,
      },
      {
        label: 'Office absorption',
        change: pctChange(office.grade_a_absorption_msqft, office.grade_a_absorption_prev_year),
        worseWhen: 'down',
        date: office.last_updated,
      },
      {
        label: 'Vehicle registrations',
        change: consumer.vehicle_registrations.yoy_change_pct,
        worseWhen: 'down',
        date: consumer.last_updated,
      },
    ],
  }
}

export function calculateScore({ scores, market, hiring, blr, publicData }) {
  const { weights, thresholds } = scores.score
  const indicators = indicatorsByLayer({ market, hiring, blr, publicData })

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
