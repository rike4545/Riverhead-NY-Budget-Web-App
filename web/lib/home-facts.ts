// The home page's nine topics, each led by one figure from a page inside it.
//
// The rules are the answers page's (lib/answers.ts): a figure is worked out from
// the data its own page uses, never typed in, and it links to the page that
// proves it. scripts/verify-home.mjs works each one out again from the files.
// `share`, when there is one, is drawn as a bar out of 100; `floor` marks a
// minimum on it.

import votes from '../public/data/vote-agreement.json'
import meta from '../public/data/meta.json'
import { homes } from './assessment'
import { stageDoc } from './budget-stages'
import { certified } from './election-map'
import { yearSummaries } from './payroll'
import { totalAcres, townAcres } from './preserved-land'
import { currentYearIndex, programYears } from './programs'
import { appropriations, policyMinimumPercent, RESERVE_YEAR, reserveYearAudited, unassignedFundBalance } from './reserve-policy'
import type { TopicKey } from './site-menu'

export type HomeFact = { figure: string; text: string; href: string; share?: number; floor?: number }

const num = (n: number) => Math.round(n).toLocaleString('en-US')
const usd = (n: number) => `$${num(n)}`
const millions = (n: number) => `$${(n / 1e6).toFixed(1)} million`
const pct = (n: number) => `${Math.round(n)}%`

const tentative = stageDoc(2027, 'tentative')?.townWide?.levy ?? 0
const adopted = stageDoc(2027, 'adopted')?.townWide?.levy
const levyChange = adopted === undefined ? undefined : adopted - tentative

const savings = (unassignedFundBalance / appropriations) * 100
const floor = policyMinimumPercent * 100

const budgetInForce = programYears[currentYearIndex]
const publicSafety = ((budgetInForce.programs.find((p) => p.key === '3')?.fullCost ?? 0) / budgetInForce.totals.appropriations) * 100

const pay = yearSummaries[yearSummaries.length - 1]
const firstVote = new Date(`${votes.from}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const preserved = (totalAcres / townAcres) * 100
const winner = certified.supervisor?.winners[0], runnerUp = certified.supervisor?.runnersUp[0]

export const homeFacts: Partial<Record<TopicKey, HomeFact>> = {
  taxes: {
    figure: usd(homes.median),
    text: 'is the median one-family home on the Town’s 2026 assessment roll: half are valued higher, half lower.',
    href: '/assessment/',
  },
  ...(levyChange ? { budget: {
    figure: usd(Math.abs(levyChange)),
    text: `is how far the adopted 2027 levy landed ${levyChange < 0 ? 'below' : 'above'} the Supervisor’s Tentative Budget, after the Board’s amendments.`,
    href: '/budget-amendments-2027/',
  } } : {}),
  finances: {
    figure: millions(unassignedFundBalance),
    text: `in General Fund savings was free for any use at the end of ${RESERVE_YEAR}${reserveYearAudited ? ', as audited' : ''}: ${savings.toFixed(1)}% of a year’s budget. The Town’s own floor is ${floor}%.`,
    href: '/reserves/',
    share: savings,
    floor,
  },
  spending: {
    figure: pct(publicSafety),
    text: `of everything in ${budgetInForce.title} goes to public safety, once pensions and health insurance are counted.`,
    href: '/programs/',
    share: publicSafety,
  },
  pay: {
    figure: millions(pay.totalGross),
    text: `went to the ${num(pay.headcount)} people on the Town’s ${pay.year} payroll. Overtime was ${millions(pay.totalOvertime)} of it.`,
    href: '/payroll/',
    share: (pay.totalOvertime / pay.totalGross) * 100,
  },
  board: {
    figure: num(votes.contested.length),
    text: `of ${num(votes.resolutions)} resolutions since ${firstVote} split the Board. On the rest, every member present voted alike.`,
    href: '/board-votes/',
    share: (votes.contested.length / votes.resolutions) * 100,
  },
  land: {
    figure: `${num(totalAcres)} acres`,
    text: `of Riverhead farmland are preserved: about ${pct(preserved)} of the Town.`,
    href: '/preserved-land/',
    share: preserved,
  },
  ...(winner && runnerUp ? { elections: {
    figure: `${num(winner.votes - runnerUp.votes)} votes`,
    text: `decided the 2025 race for Supervisor, ${num(winner.votes)} to ${num(runnerUp.votes)}, after a full manual recount.`,
    href: '/board-elections/',
  } } : {}),
  help: {
    figure: num(meta.datasets.searchEntries),
    text: 'public records can be searched here: budget lines, pay, votes and the pages of Town documents.',
    href: '/search/',
  },
}
