import { useState } from 'react'
import Header from './components/Header.jsx'
import RiskMeter from './components/RiskMeter.jsx'
import MarketLayer from './components/MarketLayer.jsx'
import HiringLayer from './components/HiringLayer.jsx'
import PublicDataLayer from './components/PublicDataLayer.jsx'
import BLRGroundLayer from './components/BLRGroundLayer.jsx'
import IndiaLayoffsLayer from './components/IndiaLayoffsLayer.jsx'
import SignalFeed from './components/SignalFeed.jsx'
import ContributeBar from './components/ContributeBar.jsx'
import Footer from './components/Footer.jsx'
import ContributeModal from './components/ContributeModal.jsx'

import { formatDate } from './dates.js'

import { calculateScore } from './score.js'

import scoresData from '../data/scores.json'
import marketData from '../data/market.json'
import publicData from '../data/public-data.json'
import hiringData from '../data/hiring.json'
import blrData from '../data/blr-ground.json'
import layoffsData from '../data/india-layoffs.json'

const score = calculateScore({ scores: scoresData, market: marketData, blr: blrData, publicData })
const latestDate = score.layers.flatMap(layer => layer.indicators.map(i => i.date)).sort().at(-1)

export default function App() {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header lastUpdated={latestDate} />

      <main style={{ flex: 1, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1200px', width: '100%', margin: '0 auto' }}>

        <RiskMeter score={score} description={scoresData.score.description} ruleChange={scoresData.score.rule_change} />

        <SectionLabel updated={marketData._meta.last_updated}>Layer 1 — Market signals (auto-updated weekly)</SectionLabel>
        <MarketLayer market={marketData} />

        <SectionLabel>Layer 2 — Hiring signals</SectionLabel>
        <HiringLayer hiring={hiringData} />

        <SectionLabel>Layer 3 — Bangalore office space (quarterly)</SectionLabel>
        <BLRGroundLayer blr={blrData} />

        <SectionLabel updated={layoffsData._meta.last_updated}>IT layoffs in India (updated by hand)</SectionLabel>
        <IndiaLayoffsLayer layoffs={layoffsData.layoffs} />

        <SectionLabel updated={publicData._meta.last_updated}>Public IT jobs data (official &amp; open sources)</SectionLabel>
        <PublicDataLayer data={publicData} />

        <SignalFeed signals={scoresData.signal_feed} />

        <ContributeBar onContribute={() => setModalOpen(true)} />

      </main>

      <Footer />

      {modalOpen && <ContributeModal onClose={() => setModalOpen(false)} />}
    </div>
  )
}

function SectionLabel({ children, updated }) {
  return (
    <div style={{
      fontFamily: 'var(--mono)',
      fontSize: '10px',
      fontWeight: 600,
      color: 'var(--muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.12em',
      marginBottom: '-12px',
    }}>
      {children}{updated && ` · data as of ${formatDate(updated)}`}
    </div>
  )
}
