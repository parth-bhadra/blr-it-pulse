import { useState } from 'react'
import Header from './components/Header.jsx'
import RiskMeter from './components/RiskMeter.jsx'
import MarketLayer from './components/MarketLayer.jsx'
import HiringLayer from './components/HiringLayer.jsx'
import PublicDataLayer from './components/PublicDataLayer.jsx'
import BLRGroundLayer from './components/BLRGroundLayer.jsx'
import EducationLayer from './components/EducationLayer.jsx'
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
import educationData from '../data/education.json'

const score = calculateScore({ scores: scoresData, market: marketData, hiring: hiringData, blr: blrData })
const latestDate = score.layers.flatMap(layer => layer.indicators.map(i => i.date)).sort().at(-1)

export default function App() {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header lastUpdated={latestDate} />

      <main style={{ flex: 1, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1200px', width: '100%', margin: '0 auto' }}>

        <RiskMeter score={score} description={scoresData.score.description} />

        <SectionLabel updated={marketData._meta.last_updated}>Layer 1 — Market signals (auto-updated weekly)</SectionLabel>
        <MarketLayer market={marketData} />

        <SectionLabel updated={hiringData._meta.last_updated}>Layer 2 — Hiring signals (community tracked · monthly)</SectionLabel>
        <HiringLayer hiring={hiringData} />

        <SectionLabel>Layer 3 — Bangalore ground truth (community tracked · quarterly)</SectionLabel>
        <BLRGroundLayer blr={blrData} />

        <SectionLabel updated={educationData._meta.last_updated}>Layer 4 — Education &amp; placement signals (bi-annual)</SectionLabel>
        <EducationLayer education={educationData} />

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
