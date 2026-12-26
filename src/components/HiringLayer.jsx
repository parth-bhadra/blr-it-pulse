import { Card, CardHeader, CardBody, IndRow, TwoColGrid, RiskTag } from './ui.jsx'
import { formatDate } from '../dates.js'
import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const chartOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: { x: { display: false }, y: { display: false } },
  animation: { duration: 1200 },
}

export default function HiringLayer({ hiring }) {
  const { job_postings, campus_hiring } = hiring
  const { attribution } = hiring._meta

  const campusData = {
    labels: ['FY22', 'FY23', 'FY24', 'FY25', 'FY26e'],
    datasets: [{
      data: [180000, 220000, 129000, 92000, 87000],
      backgroundColor: [
        'rgba(34,211,160,0.5)', 'rgba(34,211,160,0.5)',
        'rgba(251,191,36,0.5)', 'rgba(244,63,94,0.4)', 'rgba(244,63,94,0.6)'
      ],
      borderRadius: 3,
    }]
  }

  return (
    <TwoColGrid>
      {/* Job ads */}
      <Card>
        <CardHeader title="IT Job Ads · BLR" source="Adzuna · weekly" />
        <CardBody>
          {job_postings.map(jp => {
            const change = jp.yoy_change_pct
            return (
              <IndRow
                key={jp.id}
                name={jp.label}
                meta={`Search: ${jp.query} · ${formatDate(jp.date)}`}
                value={jp.current_postings.toLocaleString('en-IN')}
                change={change === undefined ? 'open ads' : `${change < 0 ? '▼' : '▲'} ${Math.abs(change)}% YoY`}
                changeDir={change === undefined ? 'neutral' : change < 0 ? 'bad' : 'good'}
              />
            )
          })}
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '10px', lineHeight: 1.6 }}>
            Ads on Adzuna only, not all openings. A yearly change appears once there is a year of counts. Source:{' '}
            <a href={attribution.url} target="_blank" rel="noopener noreferrer">The Adzuna API</a>
          </div>
        </CardBody>
      </Card>

      {/* Campus Hiring */}
      <Card>
        <CardHeader title="Campus Hiring · Big 4 IT" source={`Company reports · manual · ${formatDate(campus_hiring.last_updated)}`} />
        <CardBody>
          {campus_hiring.companies.map(co => (
            <IndRow
              key={co.name}
              name={co.name}
              meta={co.note}
              value={`~${(co.fy26_target / 1000).toFixed(0)}K`}
              change={`FY24: ${(co.fy24_actual / 1000).toFixed(0)}K → FY26: ${(co.fy26_target / 1000).toFixed(0)}K`}
              changeDir="bad"
            />
          ))}
          <div style={{ marginTop: '8px', padding: '8px 10px', background: 'var(--bg3)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>Big 4 combined FY26 vs FY24</div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '14px', color: 'var(--red)', fontWeight: 600 }}>
                ↓ {campus_hiring.decline_pct.toFixed(1)}% fewer hires
              </div>
            </div>
            <RiskTag level="critical" />
          </div>
          <div style={{ height: '72px', marginTop: '12px' }}>
            <Bar data={campusData} options={chartOpts} />
          </div>
        </CardBody>
      </Card>
    </TwoColGrid>
  )
}
