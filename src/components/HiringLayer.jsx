import { Card, CardHeader, CardBody, Credit, IndRow, SourceLink, TwoColGrid } from './ui.jsx'
import { formatDate } from '../dates.js'

export default function HiringLayer({ hiring }) {
  const { job_postings, campus_hiring } = hiring
  const { attribution } = hiring._meta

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
          <Credit>
            Ads on Adzuna only, not all openings. A yearly change appears once there is a year of counts. Source:{' '}
            <SourceLink href={attribution.url}>The Adzuna API</SourceLink>
          </Credit>
        </CardBody>
      </Card>

      {/* Campus hiring */}
      <Card>
        <CardHeader title="Campus Hiring · Big 4 IT" source="Year to March 2026 · manual" />
        <CardBody>
          {campus_hiring.companies.map(co => {
            const change = (co.fy26_actual / co.fy25_actual - 1) * 100
            return (
              <IndRow
                key={co.name}
                name={co.name}
                meta={`2026-27: ${co.fy27_note}`}
                value={co.fy26_actual.toLocaleString('en-IN')}
                change={`${change < 0 ? '▼' : '▲'} from ${co.fy25_actual.toLocaleString('en-IN')} a year earlier`}
                changeDir={change < 0 ? 'bad' : 'good'}
              />
            )
          })}
          <Credit>
            Freshers the companies say they hired, not targets. Mostly rounded, and TCS counts trainees. Not in the risk score. Sources:{' '}
            {campus_hiring.companies.map((co, i) => (
              <span key={co.name}>
                {i > 0 && ', '}{co.name} (<SourceLink href={co.source_url}>2025-26</SourceLink>, <SourceLink href={co.fy25_source_url}>2024-25</SourceLink>)
              </span>
            ))}
          </Credit>
        </CardBody>
      </Card>
    </TwoColGrid>
  )
}
