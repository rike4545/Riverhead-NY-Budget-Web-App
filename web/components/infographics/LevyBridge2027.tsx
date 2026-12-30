import Waterfall, { type WaterfallStep } from '../charts/Waterfall'
import { stageDoc, budgetStages, TOWN_WIDE_FUNDS } from '../../lib/budget-stages'
import { money, signedMoney, signedShort } from './format'

// The 2027 town-wide levy from the 2026 Adopted Budget, through the Tentative and
// the Preliminary, to the Adopted. Every figure is the Summary's own "Total Town
// Wide" levy or a fund's levy change between two books. The build stops if the
// changes do not add up, rather than draw a bridge that does not close. Two
// stages with the same levy share one bar.
export default function LevyBridge2027() {
  const adopted26 = stageDoc(2026, 'adopted')?.townWide
  const tent = stageDoc(2027, 'tentative')?.townWide
  const prelim = stageDoc(2027, 'preliminary')?.townWide
  const adopted27 = stageDoc(2027, 'adopted')?.townWide
  if (!tent || !prelim) return null
  const base = adopted26?.levy ?? tent.priorLevy
  if (adopted26 && adopted26.levy !== tent.priorLevy) throw new Error('LevyBridge2027: 2026 adopted levy differs from the Tentative’s prior-year levy')
  const move = budgetStages.transitions.find((t) => t.year === 2027 && t.from === 'tentative' && t.to === 'preliminary')
  const changes = (move?.changed ?? []).filter((c) => (TOWN_WIDE_FUNDS as readonly string[]).includes(c.fund) && c.levyDelta !== 0)
  if (changes.reduce((n, c) => n + c.levyDelta, 0) !== prelim.levy - tent.levy) throw new Error('LevyBridge2027: fund levy changes do not add up to the Preliminary levy')
  const same = adopted27?.levy === prelim.levy
  const final = adopted27 ?? prelim
  const steps: WaterfallStep[] = [
    { kind: 'level', label: 'Tentative', value: tent.levy },
    ...changes.map((c): WaterfallStep => ({ kind: 'change', label: c.name.replace(/ District$/, ''), delta: c.levyDelta })),
    { kind: 'level', label: same ? 'Preliminary and Adopted' : 'Preliminary', value: prelim.levy },
    ...(adopted27 && !same ? [{ kind: 'change', label: 'At adoption', delta: adopted27.levy - prelim.levy } as WaterfallStep, { kind: 'level', label: 'Adopted', value: adopted27.levy } as WaterfallStep] : []),
  ]
  const diff = final.levy - tent.levy
  const name = adopted27 ? 'adopted' : 'Preliminary'
  return (
    <Waterfall
      title={diff === 0 ? `The ${name} 2027 levy matches the Tentative` : `The ${name} 2027 levy is ${money(Math.abs(diff))} ${diff < 0 ? 'below' : 'above'} the Tentative`}
      lede={`Amendments on October 20, 2026, changed the Supervisor’s Tentative levy before the Preliminary${adopted27 && same ? ', which the Board adopted unchanged' : ''}. The town-wide levy still rises ${money(final.levy - base)} from 2026, to ${money(final.levy)}.`}
      source={`Source: Town of Riverhead 2027 Tentative, Preliminary${adopted27 ? ' and Adopted' : ''} Budget Summary pages, “Total Town Wide” levy, and each fund’s levy; changes calculated here.`}
      baseLabel={`the 2026 levy, ${money(base)}`}
      baseValue={base}
      steps={steps}
      compact={signedShort}
      table={{
        head: ['Step', 'Change', 'Town-wide levy'],
        rows: [
          ['2026 Adopted', '', money(base)],
          ['2027 Tentative', signedMoney(tent.levy - base), money(tent.levy)],
          ...changes.map((c) => [`${c.name} amendments`, signedMoney(c.levyDelta), '']),
          ['2027 Preliminary', signedMoney(prelim.levy - tent.levy), money(prelim.levy)],
          ...(adopted27 ? [['2027 Adopted', same ? 'none' : signedMoney(adopted27.levy - prelim.levy), money(adopted27.levy)]] : []),
        ],
      }}
    />
  )
}
