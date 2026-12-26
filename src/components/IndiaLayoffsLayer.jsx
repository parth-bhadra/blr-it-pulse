import { Card, CardHeader, CardBody, Credit, IndRow, SourceLink, TwoColGrid } from './ui.jsx'
import { formatMonth } from '../dates.js'

function LayoffsCard({ title, source, items, credit }) {
  return (
    <Card>
      <CardHeader title={title} source={source} />
      <CardBody>
        {items.map(item => (
          <IndRow
            key={`${item.company}-${item.date}`}
            name={item.company}
            meta={<>{item.note} · <SourceLink href={item.source_url}>{item.source}</SourceLink></>}
            value={item.jobs}
            change={formatMonth(item.date)}
            changeDir="bad"
          />
        ))}
        <Credit>{credit}</Credit>
      </CardBody>
    </Card>
  )
}

export default function IndiaLayoffsLayer({ layoffs }) {
  const byStatus = status => layoffs.filter(item => item.status === status)

  return (
    <TwoColGrid>
      <LayoffsCard
        title="Confirmed by the Company"
        source="Number given or confirmed"
        items={byStatus('confirmed')}
        credit="Jobs in India unless the note says otherwise. Not in the risk score."
      />
      <LayoffsCard
        title="Media Reports"
        source="Number not confirmed by the company"
        items={byStatus('reported')}
        credit="Estimates from unnamed sources or employees, so they may be wrong. Not a full list, and not in the risk score."
      />
    </TwoColGrid>
  )
}
