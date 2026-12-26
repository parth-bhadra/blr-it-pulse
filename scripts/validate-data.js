#!/usr/bin/env node
/**
 * validate-data.js
 * Validates all JSON data files in /data against expected schemas.
 * Run: node scripts/validate-data.js
 */

import { readFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { calculateScore } from '../src/score.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(__dirname, '..', 'data')

let errors = 0

function error(file, msg) {
  console.error(`  ✗ [${file}] ${msg}`)
  errors++
}

const isLink = value => /^https:\/\//.test(value)

function check(file, obj, key, type) {
  if (!(key in obj)) {
    error(file, `Missing required key: "${key}"`)
    return false
  }
  if (typeof obj[key] !== type) {
    error(file, `"${key}" should be ${type}, got ${typeof obj[key]}`)
    return false
  }
  return true
}

// ── market.json ──────────────────────────────────────────────────────────────
function validateMarket(data, file) {
  console.log('  Checking market.json...')
  check(file, data, 'bse_it_index', 'object')
  check(file, data.bse_it_index, 'current', 'number')
  check(file, data.bse_it_index, 'signal', 'string')

  if (!Array.isArray(data.bse_it_index?.history)) error(file, 'bse_it_index.history must be an array')
  if (!Array.isArray(data.us_layoffs?.history)) error(file, 'us_layoffs.history must be an array')

  const validSignals = ['bearish', 'bullish', 'neutral', 'warning']
  if (data.bse_it_index?.signal && !validSignals.includes(data.bse_it_index.signal)) {
    error(file, `bse_it_index.signal must be one of: ${validSignals.join(', ')}`)
  }
}

// ── hiring.json ──────────────────────────────────────────────────────────────
function validateHiring(data, file) {
  console.log('  Checking hiring.json...')
  if (!Array.isArray(data.job_postings)) { error(file, 'job_postings must be an array'); return }

  data.job_postings.forEach((jp, i) => {
    const ctx = `job_postings[${i}]`
    if (!jp.id) error(file, `${ctx} missing id`)
    if (!jp.label) error(file, `${ctx} missing label`)
    if (typeof jp.current_postings !== 'number') error(file, `${ctx}.current_postings must be number`)
    if ('yoy_change_pct' in jp && typeof jp.yoy_change_pct !== 'number') error(file, `${ctx}.yoy_change_pct must be number`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jp.date)) error(file, `${ctx}.date must be YYYY-MM-DD`)
  })

  const companies = data.campus_hiring?.companies
  if (!Array.isArray(companies)) { error(file, 'campus_hiring.companies must be an array'); return }

  companies.forEach((co, i) => {
    if (!co.name) error(file, `campus_hiring.companies[${i}] missing name`)
    for (const key of ['fy25_actual', 'fy26_actual']) {
      if (typeof co[key] !== 'number') error(file, `campus_hiring.companies[${i}].${key} must be number`)
    }
    for (const key of ['source_url', 'fy25_source_url']) {
      if (!isLink(co[key])) error(file, `campus_hiring.companies[${i}].${key} must be a link`)
    }
  })
}

// ── blr-ground.json ───────────────────────────────────────────────────────────
function validateBLR(data, file) {
  console.log('  Checking blr-ground.json...')
  check(file, data, 'commercial_realestate', 'object')

  const re = data.commercial_realestate
  if (re) {
    if (typeof re.vacancy_rate_pct !== 'number') error(file, 'commercial_realestate.vacancy_rate_pct must be number')
    if (!Array.isArray(re.corridors)) error(file, 'commercial_realestate.corridors must be an array')
    if (!Array.isArray(re.history)) error(file, 'commercial_realestate.history must be an array')
  }
}

// ── india-layoffs.json ────────────────────────────────────────────────────────
function validateIndiaLayoffs(data, file) {
  console.log('  Checking india-layoffs.json...')
  if (!Array.isArray(data.layoffs)) { error(file, 'layoffs must be an array'); return }

  data.layoffs.forEach((item, i) => {
    const ctx = `layoffs[${i}]`
    for (const key of ['company', 'jobs', 'note', 'source']) {
      if (!item[key]) error(file, `${ctx} missing ${key}`)
    }
    if (!/^\d{4}-\d{2}$/.test(item.date)) error(file, `${ctx}.date must be YYYY-MM`)
    if (!['confirmed', 'reported'].includes(item.status)) error(file, `${ctx}.status must be confirmed or reported`)
    if (!isLink(item.source_url)) error(file, `${ctx}.source_url must be a link`)
  })
}

// ── scores.json ───────────────────────────────────────────────────────────────
function validateScores(data, file) {
  console.log('  Checking scores.json...')
  check(file, data, 'score', 'object')
  check(file, data.score ?? {}, 'weights', 'object')
  check(file, data.score ?? {}, 'thresholds', 'object')
  check(file, data.score?.rule_change ?? {}, 'date', 'string')
  check(file, data.score?.rule_change ?? {}, 'text', 'string')
  if (!Array.isArray(data.signal_feed)) error(file, 'signal_feed must be an array')

  data.signal_feed?.forEach((s, i) => {
    if (!s.id) error(file, `signal_feed[${i}] missing id`)
    if (!s.text) error(file, `signal_feed[${i}] missing text`)
    if (!s.date) error(file, `signal_feed[${i}] missing date`)
    if (!isLink(s.url)) error(file, `signal_feed[${i}].url must be a link`)
    // Validate date format YYYY-MM-DD
    if (s.date && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) {
      error(file, `signal_feed[${i}].date "${s.date}" must be YYYY-MM-DD format`)
    }
  })
}

// ── public-data.json ──────────────────────────────────────────────────────────
function validatePublicData(data, file) {
  console.log('  Checking public-data.json...')
  const companies = data.it_staff?.companies
  if (!Array.isArray(companies)) error(file, 'it_staff.companies must be an array')
  companies?.forEach((co, i) => {
    for (const key of ['headcount', 'prev_quarter_headcount', 'year_ago_headcount', 'attrition_pct']) {
      if (typeof co[key] !== 'number') error(file, `it_staff.companies[${i}].${key} must be number`)
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(co.quarter_end)) error(file, `it_staff.companies[${i}].quarter_end must be YYYY-MM-DD`)
    if (!co.source_url) error(file, `it_staff.companies[${i}] missing source_url`)
  })

  const exports = data.software_exports ?? {}
  for (const key of ['usd_bn', 'prev_year_usd_bn', 'yoy_change_pct']) check(file, exports, key, 'number')
  if (!isLink(exports.source_url)) error(file, 'software_exports.source_url must be a link')

  if (typeof data.us_software_postings?.yoy_change_pct !== 'number') error(file, 'us_software_postings.yoy_change_pct must be number')

  const history = data.labour_survey?.history
  if (!Array.isArray(history) || history.length < 2) { error(file, 'labour_survey.history needs at least two years'); return }
  history.forEach((h, i) => {
    for (const key of ['year', 'karnataka_urban_pct', 'india_urban_pct']) {
      if (typeof h[key] !== 'number') error(file, `labour_survey.history[${i}].${key} must be number`)
    }
  })
}

// ── meta check ────────────────────────────────────────────────────────────────
function validateMeta(data, file) {
  if (!data._meta) {
    console.warn(`  ⚠  [${file}] Missing _meta block (recommended)`)
    return
  }
  if (!data._meta.last_updated) console.warn(`  ⚠  [${file}] _meta.last_updated not set`)
}

// ── runner ────────────────────────────────────────────────────────────────────
const validators = {
  'market.json': validateMarket,
  'hiring.json': validateHiring,
  'blr-ground.json': validateBLR,
  'india-layoffs.json': validateIndiaLayoffs,
  'public-data.json': validatePublicData,
  'scores.json': validateScores,
}

console.log('\n🔍 Validating data files...\n')

const files = readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))

for (const file of files) {
  const path = join(DATA_DIR, file)
  let data
  try {
    data = JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    error(file, `Invalid JSON: ${e.message}`)
    continue
  }

  validateMeta(data, file)
  if (validators[file]) validators[file](data, file)
  else console.log(`  ℹ  [${file}] No specific validator — JSON parse OK`)
}

// ── risk score ────────────────────────────────────────────────────────────────
// The dashboard calculates its score from these files, so check that it can.
if (errors === 0) {
  const load = name => JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8'))
  try {
    const { composite, label } = calculateScore({
      scores: load('scores.json'),
      market: load('market.json'),
      blr: load('blr-ground.json'),
      publicData: load('public-data.json'),
    })
    if (Number.isFinite(composite)) console.log(`  Risk score: ${composite} (${label})`)
    else error('score', 'A value needed for the risk score is missing')
  } catch (e) {
    error('score', `Could not calculate the risk score: ${e.message}`)
  }
}

console.log()
if (errors === 0) {
  console.log('✅ All data files valid!\n')
  process.exit(0)
} else {
  console.error(`❌ ${errors} error(s) found. Fix before merging.\n`)
  process.exit(1)
}
