import { Card, CardHeader, CardBody, IndRow, TwoColGrid } from './ui.jsx'
import { formatDate, formatMonth } from '../dates.js'

const signed = (n) => `${n > 0 ? '+' : ''}${n.toLocaleString('en-IN')}`
const arrow = (n) => (n < 0 ? '▼' : '▲')
const direction = (n) => (n < 0 ? 'bad' : n > 0 ? 'good' : 'neutral')

function Credit({ children }) {
  return (
    <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '10px' }}>
      {children}
    </div>
  )
}

function SourceLink({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

export default function PublicDataLayer({ data }) {
  const { it_staff, us_software_postings: us, labour_survey } = data
  const [previous, latest] = labour_survey.history.slice(-2)
  const shareChange = latest.karnataka_urban_pct - previous.karnataka_urban_pct

  return (
    <TwoColGrid>
      <Card>
        <CardHeader title="Staff at Big IT Firms" source="Company results · quarterly" />
        <CardBody>
          {it_staff.companies.map(co => {
            const quarterChange = co.headcount - co.prev_quarter_headcount
            const yearChange = (co.headcount / co.year_ago_headcount - 1) * 100
            return (
              <IndRow
                key={co.name}
                name={co.name}
                meta={`${co.headcount.toLocaleString('en-IN')} staff, ${signed(Number(yearChange.toFixed(1)))}% in a year · ${co.attrition_pct}% attrition · ${formatMonth(co.quarter_end)}`}
                value={signed(quarterChange)}
                change={`${arrow(quarterChange)} in the quarter`}
                changeDir={direction(quarterChange)}
              />
            )
          })}
          <Credit>
            Worldwide staff. Companies define attrition slightly differently. Source:{' '}
            {it_staff.companies.map((co, i) => (
              <span key={co.name}>{i > 0 && ', '}<SourceLink href={co.source_url}>{co.name}</SourceLink></span>
            ))}
          </Credit>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="IT Job Demand" source="Government + Indeed · auto" />
        <CardBody>
          <IndRow
            name="IT share of Karnataka's urban workers"
            meta={`IT and communications, ${latest.year} · all India ${latest.india_urban_pct}%`}
            value={`${latest.karnataka_urban_pct}%`}
            change={`${arrow(shareChange)} from ${previous.karnataka_urban_pct}% in ${previous.year}`}
            changeDir={direction(shareChange)}
          />
          <IndRow
            name="US software job ads"
            meta={`A hint of client demand · ${formatDate(us.date)}`}
            value={`${signed(us.yoy_change_pct)}%`}
            change={`${arrow(us.yoy_change_pct)} YoY`}
            changeDir={direction(us.yoy_change_pct)}
          />
          <Credit>
            The IT share is a yearly survey estimate, so small changes may be noise. Sources:{' '}
            <SourceLink href={labour_survey.source_url}>{labour_survey.source}</SourceLink>;{' '}
            <SourceLink href={us.source_url}>{us.source}</SourceLink>{' '}
            (<SourceLink href="https://creativecommons.org/licenses/by/4.0/">{us.licence}</SourceLink>)
          </Credit>
        </CardBody>
      </Card>
    </TwoColGrid>
  )
}
