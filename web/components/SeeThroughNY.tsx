import { SEETHROUGHNY as S, partTimeStaff } from '../lib/seethroughny'

const cell = { padding: '8px 10px', verticalAlign: 'top', border: 0 } as const
const h3 = { fontSize: 15.5, color: 'var(--rbl-title)', margin: '18px 0 6px' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 700 } as const

// A second place to look up public pay, and why it doesn't match this page
// (lib/seethroughny.ts). The id is inside the disclosure so that a link to it
// opens the disclosure in browsers that support that.
export default function SeeThroughNY({ rows }: { rows: { y: number; c: string; g: number }[] }) {
  const t = partTimeStaff(rows)
  const table: [string, string, string][] = [
    ['Where the figures come from', 'The Town’s own gross-earnings reports.', 'The State retirement system, through the State Comptroller’s office.'],
    ['Who is listed', `Everyone in the Town’s reports: ${t.people} people in ${t.year}, part-time and seasonal staff included.`, 'People reported to the retirement system. It leaves out anyone who retired during the year, and retirees who came back to work.'],
    ['What counts as pay', 'All of it: base pay, overtime, longevity, stipends and payouts for unused time.', `Pay that counts toward a State pension: “${S.pay}.”`],
    ['The year', 'January through December.', `April through March. Its ${S.years[1]} is the year that ended March 31, ${S.years[1]}.`],
    ['Years covered', `${t.first} to ${t.year}.`, `${S.years[0]} to ${S.years[1]}, going by its notes on towns.`],
    ['Other governments', 'None.', 'Other towns, villages, cities, counties, school districts, the State and New York City.'],
  ]
  return (
    <details data-seethroughny style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 0, margin: '18px 0', overflow: 'hidden' }}>
      <summary style={{ cursor: 'pointer', padding: '15px 18px', fontWeight: 800, color: 'var(--rbl-title)', fontSize: 15.5 }}>
        SeeThroughNY: another place to look up public pay, and who it leaves out
      </summary>
      <div id="seethroughny" style={{ padding: '0 18px 18px', color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, scrollMarginTop: 70 }}>
        <p style={{ marginTop: 0 }}>
          SeeThroughNY is a public search of government pay across New York. It is run by the Empire Center, an Albany think tank that
          promotes “{S.mission}.” By its own notes, it has part of a town’s payroll, not all of it. The records you can search on this page
          come from the Town itself and are more complete.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th scope="col" style={cell}>What to compare</th>
                <th scope="col" style={cell}>This page</th>
                <th scope="col" style={cell}>SeeThroughNY</th>
              </tr>
            </thead>
            <tbody>
              {table.map(([what, here, there]) => (
                <tr key={what} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <th scope="row" style={{ ...cell, fontWeight: 700, textAlign: 'left', color: 'var(--rbl-title)' }}>{what}</th>
                  <td data-label="This page" className="rbl-stack-prose" style={cell}><span>{here}</span></td>
                  <td data-label="SeeThroughNY" className="rbl-stack-prose" style={cell}><span>{there}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={h3}>How many people could be missing</h3>
        <p style={{ margin: 0 }}>
          Permanent full-time employees and police officers must join the State retirement system. For most part-time, temporary and seasonal
          jobs, joining is a choice. In {t.year} the Town paid {t.partTime} people in pay classes it marks part-time, seasonal or NON-TIME, such
          as lifeguards, recreation aides and appointed board members. That is {t.shareOfPeople}% of the people it paid and {t.shareOfPay}% of
          the pay. Some of them may not be on SeeThroughNY. This site hasn’t counted how many.
        </p>
        <h3 style={h3}>When it helps</h3>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>You want a year before {t.first}, when the Town’s records on this page begin.</li>
          <li>You want to see what another town, a village or Suffolk County pays. Their figures come from the same State system as Riverhead’s.</li>
          <li>You are looking for someone at a school district, who isn’t on the Town’s payroll.</li>
        </ul>
        <p>
          The same person can show a different figure in each place. The two years start three months apart, and SeeThroughNY counts only pay
          that goes toward a State pension. A difference doesn’t mean that either figure is wrong.
        </p>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', margin: 0 }}>
          <a href={S.search} target="_blank" rel="noreferrer" style={link}>Search town pay on SeeThroughNY</a>
          <a href={S.notes} target="_blank" rel="noreferrer" style={link}>Its notes on town pay</a>
          <a href={S.whoMustJoin} target="_blank" rel="noreferrer" style={link}>Who must join the State retirement system</a>
        </p>
        <p style={{ margin: '12px 0 0', color: 'var(--rbl-text-muted)', fontSize: 13 }}>
          No figure on this page comes from SeeThroughNY. It takes its information from official sources but says it “{S.noGuarantee}.” Its
          notes were read on {S.read}.
        </p>
      </div>
    </details>
  )
}
