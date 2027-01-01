import BenefitCheck from '../../components/BenefitCheck'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import {
  BENEFITS, COMBINED, CUT, FUNDS, LOCAL, QUOTES, SENIOR_EXEMPTIONS, SOURCES, TAX, TOWN, average, employerRise, lost, share, townCost, townWideCost, workerCost,
} from '../../lib/social-security'

// The 2026 Trustees Report's conclusion, and what it would mean for Riverhead
// households and for the Town's own budget (lib/social-security.ts).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const name = { margin: '0 0 4px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 16 } as const
const table = { width: '100%', borderCollapse: 'collapse', fontSize: 15 } as const
const cell = { padding: '10px', borderBottom: '1px solid var(--rbl-border-subtle)', textAlign: 'left', verticalAlign: 'top', color: 'var(--rbl-text-body)' } as const
const head = { ...cell, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const whole = (n: number) => Math.round(n).toLocaleString('en-US')
const million = (n: number) => `$${(n / 1e6).toFixed(0)} million`
const pct = (n: number) => `${Math.round(n * 100)}%`
const S = ({ k, children }: { k: keyof typeof SOURCES; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].short}</a>

export const metadata = {
  title: 'Social Security and Riverhead',
  description: 'The 2026 Trustees Report says Social Security retirement checks would be cut about 22% in late 2032 if Congress does nothing. What that would mean for Riverhead households and the Town.',
}

export default function SocialSecurityPage() {
  return (
    <PageShell contents
      title="Social Security and Riverhead"
      subtitle={`Nearly half of Riverhead’s households get Social Security. The program’s trustees say retirement checks would be cut about ${CUT}% in late 2032 unless Congress acts. This page shows what that would mean here.`}
    >
      <PlainCallout
        tips={[
          { label: 'Trust fund', text: 'these are the savings Social Security draws on when payroll taxes don’t cover the checks.' },
          { label: 'Payroll tax', text: `it takes ${TAX.now}% of pay for Social Security. Workers pay half and employers pay half.` },
          { label: 'Not a forecast of Congress', text: 'the report shows what happens if the law stays as it is.' },
        ]}
      >
        Social Security isn’t about to vanish. If nothing changes, the retirement fund’s savings run out in late 2032, and
        incoming taxes would then cover {FUNDS[0].pays}% of each retirement and survivor check. In Riverhead that would take
        about <strong>{usd((average * CUT) / 100)} a year</strong> from the average household that gets Social Security, and up
        to {million(lost)} a year from the local economy. Congress can prevent it. The later it acts, the larger the tax
        increase or benefit cut would have to be.
      </PlainCallout>

      <section style={card} aria-labelledby="report">
        <h2 id="report" style={h2}>What the report concludes</h2>
        <table className="rbl-stack" style={table}>
          <thead><tr><th scope="col" style={head}>Program</th><th scope="col" style={head}>Pays in full until</th><th scope="col" style={head}>After that it could pay</th></tr></thead>
          <tbody>
            {FUNDS.map((f) => (
              <tr key={f.name}>
                <th scope="row" style={{ ...cell, color: 'var(--rbl-title)', fontWeight: 700 }}><span>{f.name}<span style={{ display: 'block', color: 'var(--rbl-text-muted)', fontSize: 14, fontWeight: 400 }}>{f.who}</span></span></th>
                <td data-label="Pays in full until" style={cell}><span>{f.until}</span></td>
                <td data-label="After that it could pay" style={{ ...cell, fontWeight: 600 }}><span>{f.after}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          “{QUOTES.action}” (OASI is the retirement and survivors fund.) If Congress also let the retirement and disability funds share their savings, both would last until{' '}
          {COMBINED.until} and could then pay {COMBINED.pays}%, falling to {COMBINED.by2100}% by 2100. The outlook is worse than
          a year ago for three main reasons: fewer births expected, less immigration, and a 2025 tax law that lowers the income
          tax retirees pay on their benefits. That tax helps fund the program. Sources: <S k="conclusion" />, <S k="message" />.
        </p>
      </section>

      <section style={card} aria-labelledby="yours">
        <h2 id="yours" style={h2}>What it would do to a check</h2>
        <p style={prose}>This applies to retirement and survivor benefits. Disability benefits would be paid in full.</p>
        <BenefitCheck />
      </section>

      <section style={card} aria-labelledby="here">
        <h2 id="here" style={h2}>What it would mean in Riverhead</h2>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))' }}>
          <li style={inner}><p style={name}>{whole(LOCAL.with)} households</p><p style={small}>That is {pct(share)} of the Town’s {whole(LOCAL.households)}. About {whole(LOCAL.over65)} residents are 65 or older, {pct(LOCAL.over65 / LOCAL.people)} of everyone in Town.</p></li>
          <li style={inner}><p style={name}>{million(LOCAL.income)} a year</p><p style={small}>What those households receive together, about {usd(average)} each. A {CUT}% cut would take up to {million(lost)}. For scale, that is {pct(lost / TOWN.levy)} of the townwide property tax levy.</p></li>
          <li style={inner}><p style={name}>Shops and landlords too</p><p style={small}>Local stores, landlords and doctors count on that income as well. A cut that size would reach past the people who get the checks.</p></li>
          <li style={inner}><p style={name}>Property taxes</p><p style={small}>{whole(SENIOR_EXEMPTIONS)} properties already get a senior property tax exemption. If incomes fall, more owners could qualify, and other taxpayers would make up the difference.</p></li>
        </ul>
        <p style={{ ...help, margin: '12px 0 0' }}>
          Household figures: <S k="census" />, tables B19055, B19065 and B01001. They are survey estimates. The number of
          households could be off by about {LOCAL.withMoe}, and the total by about {million(LOCAL.incomeMoe)}. They include
          disability benefits, so the loss is an upper figure. Exemptions: <a href={`${base}/assessment/`} style={link}>2026 assessment roll</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="fix">
        <h2 id="fix" style={h2}>What fixing it would take</h2>
        <p style={prose}>The trustees give the size of the gap in two ways: all in taxes, or all in benefits. Congress could mix them.</p>
        <table className="rbl-stack" style={table}>
          <thead><tr><th scope="col" style={head}>Fix it with</th><th scope="col" style={head}>Acting in 2026</th><th scope="col" style={head}>Waiting until {TAX.later}</th></tr></thead>
          <tbody>
            <tr>
              <th scope="row" style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>Payroll tax only</span></th>
              <td data-label="Acting in 2026" style={cell}><span>From {TAX.now}% of pay to {TAX.ifNow}%</span></td>
              <td data-label={`Waiting until ${TAX.later}`} style={cell}><span>To {TAX.ifLater.toFixed(1)}%</span></td>
            </tr>
            <tr>
              <th scope="row" style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>Benefit cuts for everyone</span></th>
              <td data-label="Acting in 2026" style={cell}><span>{BENEFITS.everyoneNow}%</span></td>
              <td data-label={`Waiting until ${TAX.later}`} style={cell}><span>{BENEFITS.everyoneLater}%</span></td>
            </tr>
            <tr>
              <th scope="row" style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>Cuts only for people newly eligible</span></th>
              <td data-label="Acting in 2026" style={cell}><span>{BENEFITS.newNow}%</span></td>
              <td data-label={`Waiting until ${TAX.later}`} style={cell}><span>Not given in the report</span></td>
            </tr>
          </tbody>
        </table>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          The tax route would cost a worker earning $60,000 about {usd(workerCost(60_000))} a year, with the same amount from
          their employer. Source: <S k="highlights" />.
        </p>
      </section>

      <section style={card} aria-labelledby="town">
        <h2 id="town" style={h2}>The Town would pay more too</h2>
        <p style={prose}>
          The Town is an employer. <S k="budget">Its 2027 budget</S> sets aside {usd(TOWN.bill)} for its half of the payroll tax, Social Security
          and Medicare together. The increase the trustees describe would add about {employerRise.toFixed(1)} points to the employer’s
          half. That would cost the Town up to about <strong>{usd(Math.round(townCost / 1000) * 1000)} a year</strong> across all its funds.
        </p>
        <p style={small}>
          About {usd(Math.round(townWideCost / 1000) * 1000)} of it falls on the funds every property taxpayer supports, which is{' '}
          {((townWideCost / TOWN.levy) * 100).toFixed(1)}% of the townwide levy. The State cap’s basic limit is 2% a year, so this
          alone would use most of one year’s room. Real costs would be a little lower, because pay above a yearly limit isn’t
          taxed for Social Security. See the <a href={`${base}/three-year-outlook/`} style={link}>three-year outlook</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="do">
        <h2 id="do" style={h2}>What residents can do</h2>
        <ul style={{ ...list, margin: 0 }}>
          <li><strong>Check your own record.</strong> Your statement at <a href="https://www.ssa.gov/myaccount/" style={link}>ssa.gov/myaccount</a> shows what you have earned. Watch for scams: Social Security won’t threaten you or ask for gift cards.</li>
          <li><strong>Ask your members of Congress where they stand.</strong> The Town can’t change Social Security. The House and Senate can.</li>
          <li><strong>Ask candidates for their plan.</strong> The choices are more revenue, lower benefits or both. The trustees urge lawmakers to “{QUOTES.recommend}.”</li>
          <li><strong>See what tax help you qualify for now.</strong> The Town Assessor handles the senior exemption. <a href={`${base}/tax-bill/`} style={link}>Your property taxes</a> explains how the bill works.</li>
        </ul>
      </section>

      <p style={help}>
        ssa.gov turns away automated readers, so this site read a full copy of the report posted elsewhere and checked the
        main findings against the trustees’ message on the Treasury’s site. The links above go to the originals.
      </p>
    </PageShell>
  )
}
