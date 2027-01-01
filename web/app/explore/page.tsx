import type { ReactNode } from 'react'
import PageShell from '../../components/PageShell'
import PreliminaryUpdate from '../../components/PreliminaryUpdate'
import { perHousehold as programPerHousehold, perResident as programPerResident } from '../../lib/programs'
import { allOperatingFunds2026 } from '../../lib/all-funds'
import community from '../../public/data/community.json'
import payrollSummary from '../../public/data/payroll/summary.json'
import meetingsIndex from '../../public/data/meetings/index.json'
import { AUDIT_2025 } from '../../lib/audits'
import { riverheadPopulation } from '../../lib/population'
import buyout from '../../public/data/buyout-analysis.json'

import { debtProfile, opebLiability } from '../../lib/debt-profile'
import { medianPerMile, riverhead as riverheadRoads, riverheadRankPhrase } from '../../lib/road-spending'
import prediction from '../../public/data/budget-2027-prediction-september.json'
import { adopted2027, released2027, changePhrase } from '../../lib/tentative-2027'
import { outcome as buyoutOutcome } from '../../lib/buyout-2026'
import { countWord, overrideStreak } from '../../lib/budget-adoption'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd0 = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const M = (n: number) => `$${(n / 1e6).toFixed(1)}M`

const totalApprop = allOperatingFunds2026.reduce((sum, f) => sum + f.appropriations2026, 0)
// GFOA's Value category asks "How much does the government cost?" (lib/gfoa.ts);
// this tour answers it per resident, across every operating fund.
const perResident = totalApprop / riverheadPopulation.estimate

export const metadata = {
  title: 'Explore the Riverhead Town Budget: a guided tour',
  description:
    'A step-by-step, plain-English walkthrough of the Town of Riverhead budget: what it is, where the money comes from, where it goes, who pays, and who decides, with the real numbers and a link to dig into each one.',
}

// Real figures pulled from the site's own datasets.
const approp = allOperatingFunds2026.reduce((s, f) => s + f.appropriations2026, 0)
const levy = allOperatingFunds2026.reduce((s, f) => s + f.taxLevy2026, 0)
const fundCount = allOperatingFunds2026.length
const pay = payrollSummary.yearSummaries[payrollSummary.yearSummaries.length - 1]
// The General Fund's 2025 result is the audit's (lib/audits.ts), not the unaudited report's.
const gfBalance = AUDIT_2025.generalFund.ending
const gfSurplus = AUDIT_2025.generalFund.netChange
const votes = meetingsIndex.totals
// The newest 2027 budget the site has read: the adopted one once it is parsed.
const budget2027 = adopted2027 ?? released2027
const levy2027 = budget2027?.townWide ?? null

type Stop = {
  n: number; kicker: string; title: string; body: ReactNode
  stats?: { label: string; value: string; /** The year the figure is from, when its label doesn't say. */ dollars?: number }[]; href: string; cta: string; accent?: string
}

const stops: Stop[] = [
  {
    n: 1, kicker: 'Start here', title: 'What “the budget” is', accent: 'var(--rbl-series-blue)',
    body: <>Once a year the Town Board writes down what it plans to spend and how it plans to pay for it, and votes it into law. That plan is the budget. For 2026 it comes to <b>{usd0(approp)}</b>, split across {fundCount} separate “funds” — buckets of money that can only be spent on certain things. New to any of this? The plain-language guide explains every term.</>,
    stats: [{ label: '2026 total plan', value: M(approp) }, { label: 'Operating funds', value: String(fundCount) }],
    href: `${base}/guide/`, cta: 'Read the plain-English guide',
  },
  {
    n: 2, kicker: 'The whole pie', title: 'It’s not one budget: it’s many funds', accent: 'var(--rbl-series-blue)',
    body: <>The General Fund pays for most day-to-day town services, but Highway, the Water District, street-lighting, sewer, and the ambulance district each get their own fund with its own taxes and spending. You can open any fund and drill all the way down to a single line item: reconciled to the dollar against the Town’s own summary.</>,
    stats: [{ label: 'Funds you can open', value: String(fundCount) }],
    href: `${base}/funds/`, cta: 'Open the funds',
  },
  {
    n: 3, kicker: 'Where it comes from', title: 'About half is your property taxes', accent: 'var(--rbl-success)',
    body: <>Of that {M(approp)}, roughly <b>{usd0(levy)}</b> is raised from the property-tax levy; the rest comes from state aid, fees, grants, and reserves. New York caps how much the levy can grow each year (~2%), but for 2026 the Board voted to override that cap and raise the levy 7.74%. The story of that cap (and the years it was pierced by mistake) is worth knowing.</>,
    stats: [{ label: 'Raised from taxes', value: M(levy) }, { label: '2026 levy increase', value: '7.74%' }],
    href: `${base}/tax-cap/`, cta: 'See the tax-cap story',
  },
  {
    n: 4, kicker: 'Who pays', title: 'A few big properties carry a lot of it', accent: 'var(--rbl-success)',
    body: <>About <b>{riverheadPopulation.estimate.toLocaleString()}</b> people live here (the Census Bureau&apos;s estimate for {riverheadPopulation.asOf}), but the levy is spread across the assessed value of every taxable property: roughly <b>${(community.taxBase.impliedFullValuation / 1e9).toFixed(1)}B</b> of market value. A handful of big commercial ratables (Tanger Outlets, PSEG, Costco) shoulder an outsized share, and 300+ tax grievances a year quietly shift the burden around.</>,
    stats: [{ label: `Residents (${riverheadPopulation.vintage} estimate)`, value: riverheadPopulation.estimate.toLocaleString() }, { label: 'Tax base (full value)', value: `$${(community.taxBase.impliedFullValuation / 1e9).toFixed(1)}B` }],
    href: `${base}/community/`, cta: 'See the tax base',
  },
  {
    n: 5, kicker: 'Where it goes', title: 'Mostly people', accent: 'var(--rbl-warn)',
    body: <>The single biggest controllable cost in any town is its workforce. In 2025 Riverhead paid <b>{usd0(pay.totalGross)}</b> in gross wages to <b>{pay.headcount.toLocaleString()}</b> employees, including <b>{usd0(pay.totalOvertime)}</b> of overtime. You can look up any employee and now see exactly how their gross pay is built: base, overtime, and the “other” extras like longevity and stipends.</>,
    stats: [{ label: '2025 gross payroll', value: M(pay.totalGross) }, { label: 'Employees', value: pay.headcount.toLocaleString() }],
    href: `${base}/payroll/`, cta: 'Search the payroll',
  },
  {
    n: 6, kicker: 'The cushion', title: 'What the Town has in savings', accent: 'var(--rbl-series-blue)',
    body: <>A town keeps reserves (“fund balance”) for emergencies and to steady the tax rate. By the independent audit, the General Fund ended 2025 with <b>{usd0(gfBalance)}</b> in fund balance, after adding <b>{usd0(gfSurplus)}</b> during the year. The Town&apos;s own policy, Resolution 918 of 2011, sets a 15% floor and no ceiling, and says money above the floor may be used to cut the next year&apos;s property taxes, for one-time capital costs, or for storms; the balance is currently well above the floor. How much of that cushion the Town leans on each year is one of the clearest signs of fiscal health.</>,
    stats: [{ label: 'General Fund savings', value: M(gfBalance), dollars: 2025 }, { label: '2025 surplus', value: M(gfSurplus) }],
    href: `${base}/annual-report/`, cta: 'See what actually happened',
  },
  {
    n: 7, kicker: 'What we owe', title: 'Borrowing pays for the big things', accent: 'var(--rbl-series-gold)',
    body: <>Roads, buildings, and water mains are paid for by borrowing, then repaid over decades, so part of every budget is last decade&apos;s decisions. Riverhead owes about <b>{M(debtProfile.totalBondedDebt)}</b> in bonds plus <b>{M(debtProfile.bondAnticipationNotes)}</b> in short-term notes, and carries a {debtProfile.moodyRating} credit rating. Debt service falls steadily from here, which frees room in later budgets.</>,
    stats: [{ label: 'Bonded debt', value: M(debtProfile.totalBondedDebt) }, { label: 'Short-term notes', value: M(debtProfile.bondAnticipationNotes) }],
    href: `${base}/capital-debt/`, cta: 'See what the Town owes',
  },
  {
    n: 8, kicker: 'What it costs you', title: 'About $6,700 a year, per household', accent: 'var(--rbl-series-teal)',
    body: <>Divide the whole {M(totalApprop)} town-wide budget by the roughly <b>{riverheadPopulation.estimate.toLocaleString()}</b> people who live here and it comes to about <b>{usd0(perResident)}</b> per resident per year. Some of that is money moving between Town funds, and about a fifth of what is left is paid by the people who use a service: water bills, permits, beach passes. Strip both out and the part carried by taxes and general revenue is <b>{usd0(programPerResident.everything)}</b> per resident, or <b>{usd0(programPerHousehold.everything)}</b> per household, {programPerHousehold.shareOfMedianIncome.toFixed(1)}% of what the median Riverhead household earns. Your own share arrives as a tax bill built from your assessed value, not that average. Whether it buys a lot or a little is the fair question: Riverhead spends <b>{usd0(riverheadRoads.perMile)}</b> per maintained mile of road, {riverheadRankPhrase} Suffolk towns, against a median of {usd0(medianPerMile)}.</>,
    stats: [{ label: 'Per household, all in', value: usd0(programPerHousehold.everything) }, { label: 'Per resident', value: usd0(programPerResident.everything) }, { label: 'Road spend per mile', value: usd0(riverheadRoads.perMile) }],
    href: `${base}/programs/`, cta: 'See what each service costs',
  },
  {
    n: 9, kicker: 'Plan vs. reality', title: 'The budget is a promise; the audit is the receipt', accent: 'var(--rbl-series-blue)',
    body: <>The budget says what the Town intends to do; the year-end Annual Financial Report, filed with the State Comptroller, shows what actually happened. Comparing the two (where revenue came in high, where a department overspent) is where the real accountability lives.</>,
    href: `${base}/annual-report/`, cta: 'Compare budget vs. actual',
  },
  {
    n: 10, kicker: 'Who decides', title: 'Every dollar is a vote', accent: 'var(--rbl-series-violet)',
    body: <>Nothing gets spent without the Town Board voting for it. We’ve logged <b>{votes.votes.toLocaleString()}</b> votes across <b>{votes.meetings}</b> meetings: most pass unanimously, but <b>{votes.contested}</b> were contested. You can see how each member voted, and read a plain-English fiscal-impact read on recent resolutions (including where the Town’s own “no fiscal impact” answer looks wrong).</>,
    stats: [{ label: 'Votes on record', value: votes.votes.toLocaleString() }, { label: 'Contested', value: String(votes.contested) }],
    href: `${base}/meetings/`, cta: 'See the votes',
  },
  {
    n: 11, kicker: 'What shaped the 2027 budget', title: 'The retirement buyout & the tax cap', accent: 'var(--rbl-warn)',
    body: <>Two things shaped it. The Town offered an early-retirement buyout to as many as <b>{buyout.eligibility.totalCount}</b> eligible employees in 2026; <b>{buyoutOutcome.took.total}</b> took it, and the Supervisor’s proposal counted <b>{usd0(buyoutOutcome.savings2027)}</b> of savings from it. And after overriding the State tax cap for {countWord(overrideStreak.length)} budgets in a row, the Board adopted 2027 with no override vote on record.</>,
    stats: [{ label: 'Buyout-eligible', value: String(buyout.eligibility.totalCount) }, { label: 'Took it', value: String(buyoutOutcome.took.total) }],
    href: `${base}/buyout/`, cta: 'Dig into the buyout',
  },
  {
    n: 12, kicker: 'What is coming', title: 'Next year, and the bills after it', accent: 'var(--rbl-warn)',
    body: <>Carried forward on contracts the Town had already signed, this site’s September forecast had the 2027 levy growing about <b>{prediction.capGap.predictedLevyPct}%</b>, roughly <b>{usd0(prediction.capGap.gap)}</b> more than a 2% increase.
      {adopted2027?.townWide && <> The budget the Board adopted on November 17 has the town-wide levy <b>{changePhrase(adopted2027.townWide.levyPct, 2)} 2026</b>{released2027?.townWide && <>, after the Supervisor proposed {released2027.townWide.levyPct?.toFixed(2)}%</>}.</>}
      {' '}The pressure doesn’t end there. With the retiree-health promise the Town has not funded, today&apos;s decisions are mostly later years&apos; obligations. Debt service, at least, falls from here.</>,
    stats: [
      { label: '2027 forecast above a 2% rise', value: M(prediction.capGap.gap) },
      ...(levy2027?.levyPct != null ? [{ label: `2027 ${adopted2027 ? 'adopted' : 'Tentative'} town-wide levy`, value: `${levy2027.levyPct > 0 ? '+' : ''}${levy2027.levyPct.toFixed(2)}%` }] : []),
      { label: 'Unfunded retiree health', value: M(opebLiability.latestGovernmental) },
    ],
    href: `${base}/what-changed/`, cta: 'See what changes in 2027',
  },
  {
    n: 13, kicker: 'Go deeper', title: 'Search it, or take the raw data', accent: 'var(--rbl-series-teal)',
    body: <>Every number here traces back to an official document. One search box covers budget line items, payroll, salaries, votes, and thousands of pages of source PDFs, and every dataset can be downloaded as a spreadsheet or JSON. Nothing here is a black box.</>,
    href: `${base}/downloads/`, cta: 'Download the data',
  },
]

export default function ExplorePage() {
  return (
    <PageShell
      title="Explore the Riverhead Town Budget"
      subtitle="This short, guided tour has thirteen stops that take you from “what is the budget?” all the way to the raw data, in plain English. Follow it top to bottom, or jump to whatever you came for."
    >
      <PreliminaryUpdate />
      <div style={{ position: 'relative', display: 'grid', gap: 16 }}>
        {stops.map((s) => (
          <section key={s.n} id={`stop-${s.n}`} style={{
            scrollMarginTop: 20, background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16,
            padding: 20, borderColor: s.accent,
            display: 'grid', gridTemplateColumns: '52px 1fr', gap: 16, alignItems: 'start',
          }}>
            <div aria-hidden style={{
              width: 44, height: 44, borderRadius: '50%', background: s.accent, color: 'var(--rbl-on-series)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 20,
            }}>{s.n}</div>
            <div>
              <div style={{ color: 'var(--rbl-text-muted)', fontWeight: 700, fontSize: 13.5 }}>{s.kicker}</div>
              <h2 style={{ margin: '2px 0 8px', color: 'var(--rbl-title)', fontSize: 21 }}>{s.title}</h2>
              <p style={{ color: 'var(--rbl-text-strong)', fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>{s.body}</p>
              {s.stats && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '12px 0 4px' }}>
                  {s.stats.map((st) => (
                    <div key={st.label} data-dollars={st.dollars} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '8px 14px' }}>
                      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>{st.label}</div>
                      <strong style={{ fontSize: 20, color: 'var(--rbl-title)' }}>{st.value}</strong>
                    </div>
                  ))}
                </div>
              )}
              <a href={s.href} style={{ display: 'inline-block', marginTop: 12, color: 'var(--rbl-accent)', fontWeight: 800, fontSize: 14.5, textDecoration: 'none' }}>{s.cta} →</a>
            </div>
          </section>
        ))}

        <section style={{ background: '#0f2942', color: 'white', borderRadius: 16, padding: '26px 24px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 22, color: 'white' }}>That’s the tour.</h2>
          <p style={{ color: '#cbd8e6', fontSize: 15.5, lineHeight: 1.6, margin: '0 auto 16px', maxWidth: 620 }}>
            You now know where Riverhead’s money comes from, where it goes, who pays, and who decides. Pick a thread and pull on it: it all traces back to official documents.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href={`${base}/funds/`} style={{ background: 'var(--rbl-cta-bg)', color: 'var(--rbl-cta-fg)', fontWeight: 900, padding: '11px 20px', borderRadius: 10, textDecoration: 'none' }}>Open the budget</a>
            <a href={`${base}/search/`} style={{ background: 'transparent', color: 'white', fontWeight: 800, padding: '11px 20px', borderRadius: 10, textDecoration: 'none', border: '1px solid #46647f' }}>Search everything</a>
          </div>
        </section>
      </div>
    </PageShell>
  )
}
