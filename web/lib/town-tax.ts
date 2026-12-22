// The Town-wide tax rates a household estimate needs, in one place, for
// /tax-bill/ and the home page's "Your Town tax" card.
//
// 2025 and 2026 are the adopted rates (public/data/tax-bill.json). 2027 is the
// newest stage the Town has printed (Adopted, else Preliminary, else Tentative),
// from that book's own fund rates (budget-stages.json): the General Fund (A01),
// Highway (DA1) and Street Lighting (SL1) rates, which add up to the Town-wide
// rate on the bill.

import data from '../public/data/tax-bill.json'
import { stageDoc } from './budget-stages'
import { homes, uniformPercent } from './assessment'
import type { TaxRates } from './tax-bill'

export const rates2025: TaxRates = data.rates2025
export const rates2026: TaxRates = data.rates2026
export const rateSource = data.rateSource
export const residentialAssessmentRatio: number = data.equalization.residentialAssessmentRatio

const adopted2027 = stageDoc(2027, 'adopted')
const preliminary2027 = stageDoc(2027, 'preliminary')
const book2027 = adopted2027 ?? preliminary2027 ?? stageDoc(2027, 'tentative')
const fundRates = book2027?.townWide?.fundRates

/** The 2027 rates from the newest book, or undefined until one with fund rates is parsed. */
export const rates2027: TaxRates | undefined =
  book2027?.townWide && fundRates?.A01 && fundRates.DA1 && fundRates.SL1
    ? {
        generalFund: fundRates.A01.rate,
        highway: fundRates.DA1.rate,
        streetLighting: fundRates.SL1.rate,
        totalTownWide: book2027.townWide.rate,
      }
    : undefined

/** "2027 Adopted Budget", "2027 Preliminary Budget" or "2027 Tentative Budget": the book rates2027 comes from. */
export const label2027 = adopted2027 ? '2027 Adopted Budget' : preliminary2027 ? '2027 Preliminary Budget' : '2027 Tentative Budget'
export const is2027Adopted = Boolean(adopted2027)

/** The median one-family home on the 2026 final roll, the roll the 2027 Town taxes are levied on, as an assessed value to the nearest $100. */
export const medianAssessed = Math.round((homes.median * uniformPercent) / 100) * 100
export const medianMarket = homes.median
