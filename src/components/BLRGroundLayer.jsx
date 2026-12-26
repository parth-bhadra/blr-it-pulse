import { Card, CardHeader, CardBody, Credit, IndRow, SourceLink, TwoColGrid } from './ui.jsx'

export default function BLRGroundLayer({ blr }) {
  const { commercial_realestate: re } = blr
  const absorptionChange = ((re.grade_a_absorption_msqft - re.grade_a_absorption_prev_year) / re.grade_a_absorption_prev_year) * 100
  const vacancyRose = re.vacancy_rate_pct > re.vacancy_rate_prev_year_pct
  const source = `Cushman & Wakefield · ${re.period}`

  return (
    <TwoColGrid>
      <Card>
        <CardHeader title="Office Space · BLR" source={source} />
        <CardBody>
          <IndRow
            name="Office space taken up"
            meta={re.absorption_note}
            value={`${re.grade_a_absorption_msqft}M sq.ft`}
            change={`${absorptionChange < 0 ? '▼' : '▲'} ${Math.abs(absorptionChange).toFixed(0)}% YoY`}
            changeDir={absorptionChange < 0 ? 'bad' : 'good'}
          />
          <IndRow
            name="Overall vacancy rate"
            meta="Not in the risk score, because new buildings raise it too"
            value={`${re.vacancy_rate_pct}%`}
            change={`${vacancyRose ? 'Up' : 'Down'} from ${re.vacancy_rate_prev_year_pct}% a year earlier`}
            changeDir="neutral"
          />
          <Credit>
            Grade A offices, all of Bangalore. Source:{' '}
            <SourceLink href={re.source_url}>Cushman & Wakefield MarketBeat</SourceLink>
          </Credit>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Vacancy by Area" source={source} />
        <CardBody>
          {re.corridors.map(c => (
            <IndRow key={c.name} name={c.name} meta={c.note} value={`${c.vacancy_pct}%`} changeDir="neutral" />
          ))}
        </CardBody>
      </Card>
    </TwoColGrid>
  )
}
