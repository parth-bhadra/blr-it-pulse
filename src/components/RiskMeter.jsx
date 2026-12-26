import { MiniBar } from './ui.jsx'
import { formatDate } from '../dates.js'

const CIRCUMFERENCE = 2 * Math.PI * 48

function scoreColor(score) {
  if (score <= 40) return 'var(--green)'
  if (score <= 55) return 'var(--blue)'
  if (score <= 70) return 'var(--yellow)'
  if (score <= 85) return 'var(--accent)'
  return 'var(--red)'
}

function layerColor(score) {
  if (score >= 70) return 'var(--red)'
  if (score >= 55) return 'var(--yellow)'
  return 'var(--green)'
}

const formatChange = change => `${change > 0 ? '+' : ''}${change.toFixed(Math.abs(change) < 10 ? 1 : 0)}%`

export default function RiskMeter({ score, description, ruleChange }) {
  const { composite, label, layers } = score
  const color = scoreColor(composite)
  const dashoffset = CIRCUMFERENCE * (1 - composite / 100)

  return (
    <div className="risk-meter">
      <div className="risk-meter-gauge">
        <div style={{ position: 'relative', width: '120px', height: '120px' }}>
          <svg width="120" height="120" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
            <circle
              cx="60" cy="60" r="48"
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashoffset}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dashoffset 1.5s ease' }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '28px', fontWeight: 600, color, lineHeight: 1 }}>
              {composite}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              / 100
            </div>
          </div>
        </div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '13px', color, fontWeight: 600 }}>
          {label}
        </div>
      </div>

      <div className="risk-meter-detail">
        <div>
          <div className="risk-meter-title">Composite Disruption Risk Score</div>
          <div className="risk-meter-description">{description}</div>
          <div className="risk-meter-description" style={{ marginTop: '6px' }}>
            <strong style={{ color: 'var(--text)' }}>Rule changed {formatDate(ruleChange.date)}.</strong> {ruleChange.text}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {layers.map(({ key, score: layerScore, indicators }) => (
            <div key={key}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="risk-meter-layer-label">
                  {key.replace('_', ' ')}
                </div>
                <div style={{ flex: 1 }}>
                  <MiniBar value={layerScore} max={100} color={layerColor(layerScore)} />
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: layerColor(layerScore), width: '30px', textAlign: 'right' }}>
                  {Math.round(layerScore)}
                </div>
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '3px', lineHeight: 1.5 }}>
                {indicators.map(i => `${i.label} ${formatChange(i.change)} (${formatDate(i.date)})`).join(' · ')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
