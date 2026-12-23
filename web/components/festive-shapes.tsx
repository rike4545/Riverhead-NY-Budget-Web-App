import type { ReactNode } from 'react'
import type { HolidayKey } from '../lib/holidays'

// What hangs up for each holiday (components/FestiveDecorations.tsx). Every shape hangs from 0,0 and is about 20
// units tall. They are drawn flat, in their own colours rather than the site's tokens, because they are pictures of
// things (an apple, a candle) that look the same in light and dark mode. None of them carries information.

const RED = '#d2403f', GREEN = '#2f9a5f', GOLD = '#ecb32f', BLUE = '#3f86dd', PINK = '#ea86b4', PLUM = '#7d55ab', TEAL = '#1f9d93'
const WOOD = '#8a5b3a', LEAF = '#4f9d57', CREAM = '#f1dcb0', SILVER = '#cfd9e3', LINE = '#6d8196'

export const Leaf = ({ turn = 0, fill = LEAF, at = '0 0' }: { turn?: number; fill?: string; at?: string }) =>
  <path d="M0 0C3-4.6 9-4.6 12.5 0C9 4 3 4 0 0Z" fill={fill} transform={`translate(${at}) rotate(${turn})`} />

/** An outline, for the pale shapes only: without one they are lost on a light page. */
const pale = (fill: string) => (/^#[ef]/i.test(fill) && fill !== GOLD && fill !== PINK ? { stroke: LINE, strokeWidth: 0.7 } : {})
const Bulb = ({ fill }: { fill: string }) => (
  <>
    <circle className="fest-glow" cy="11.5" r="10.5" fill={fill} />
    <g className="fest-lit">
      <path d="M-2.8 4.4C-6.7 8.4-6.2 14.6 0 19.4C6.2 14.6 6.7 8.4 2.8 4.4Z" fill={fill} {...pale(fill)} />
      <path d="M-2.7 8.2C-3.7 10-3.6 12-2.7 13.5" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" strokeLinecap="round" />
    </g>
    <rect x="-2.7" y="-.4" width="5.4" height="5.4" rx="1.3" fill="#2c5f49" />
  </>
)

/** A flame that burns up from 0,0. */
export const Flame = ({ size = 1 }: { size?: number }) => (
  <g transform={`scale(${size})`}>
    <circle className="fest-glow" cy="-5.4" r="9" fill={GOLD} />
    <g className="fest-flame">
      <path d="M0-11.4C4.4-6.6 4-1 0 0C-4-1-4.4-6.6 0-11.4Z" fill="#f28a1e" />
      <path d="M0-7.6C2.4-4.6 2.2-1.2 0-.6C-2.2-1.2-2.4-4.6 0-7.6Z" fill="#ffe08a" />
    </g>
  </g>
)
/** A candle standing on 0,0. Unlit, it keeps its wick. */
export const Candle = ({ fill = '#f8fafc', tall = 13, lit = true }: { fill?: string; tall?: number; lit?: boolean }) => (
  <>
    <rect x="-2.5" y={-tall} width="5" height={tall} rx="1" fill={fill} stroke={LINE} strokeWidth=".7" />
    <path d={`M0 ${-tall}V${-tall - 2.4}`} stroke="#46566a" strokeWidth="1" />
    {lit && <g transform={`translate(0 ${-tall - 1.6})`}><Flame /></g>}
  </>
)

const Blossom = ({ petals = '#f8cfdc', edge = '#dd8dab', heart = '#b0365c', size = 1 }: { petals?: string; edge?: string; heart?: string; size?: number }) => (
  <g transform={`translate(0 6) scale(${size})`}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-4.4" rx="3.3" ry="4.3" fill={petals} stroke={edge} strokeWidth=".6" transform={`rotate(${a})`} />)}
    <circle r="2" fill={heart} />
  </g>
)
const Pennant = ({ fill }: { fill: string }) => <path d="M-9.5-.4H9.5L0 17Z" fill={fill} />
/** A three-cornered Purim cookie with its filling. */
const Hamantasch = () => (
  <>
    <path d="M-8.6 2.6C-9.8.4-8.4-1-6.4-.6C-2.2.4 2.2.4 6.4-.6C8.4-1 9.8.4 8.6 2.6L1.8 15.4C.9 17-.9 17-1.8 15.4Z" fill="#dda85c" stroke="#b98238" strokeWidth=".8" />
    <circle cy="6" r="3.4" fill="#5d2744" />
  </>
)
const Matzah = () => (
  <>
    <rect x="-8" y="1" width="16" height="16" rx="1.6" fill={CREAM} stroke="#c39a58" strokeWidth=".9" />
    <path d="M-5 5H5M-5 9H5M-5 13H5" stroke="#b28443" strokeWidth="1.5" strokeDasharray="1.7 2.45" strokeLinecap="round" />
  </>
)
const Cup = () => (
  <>
    <path d="M-7 .6H7C7 7.6 4.4 10.6 1.3 11.4V15.6H4.8V18.4H-4.8V15.6H-1.3V11.4C-4.4 10.6-7 7.6-7 .6Z" fill={SILVER} stroke={LINE} strokeWidth=".8" />
    <path d="M-5.9 3H5.9C5.5 7 3.5 9.4 0 9.4S-5.5 7-5.9 3Z" fill="#8f2544" />
  </>
)
const Sprig = () => <><path d="M0 0C.6 5-.4 10 0 17" fill="none" stroke="#3b7f49" strokeWidth="1.4" /><Leaf at="0 5" turn={24} /><Leaf at="0 8" turn={156} /><Leaf at="0 12" turn={30} fill="#6fb36a" /></>
const Flower = ({ petals, edge, heart = GOLD }: { petals: string; edge?: string; heart?: string }) => (
  <g transform="translate(0 7)">
    {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cy="-5" r="3.7" fill={petals} stroke={edge} strokeWidth=".8" transform={`rotate(${a})`} />)}
    <circle r="3" fill={heart} />
  </g>
)
const Wheat = () => (
  <>
    <path d="M0 0V19" stroke="#bd8c2b" strokeWidth="1.2" />
    {[4, 8, 12].map((y) => <g key={y} fill="#e2b13f"><ellipse cx="-2.9" cy={y + 1.6} rx="1.8" ry="3.2" transform={`rotate(32 -2.9 ${y + 1.6})`} /><ellipse cx="2.9" cy={y + 1.6} rx="1.8" ry="3.2" transform={`rotate(-32 2.9 ${y + 1.6})`} /></g>)}
    <ellipse cy="18" rx="1.8" ry="3" fill="#e2b13f" />
  </>
)
const Apple = () => (
  <>
    <path d="M0 5C-3 .4-9.4 1.8-8.8 9C-8.3 14.4-4.8 18.8-2.2 18C-.9 17.6.9 17.6 2.2 18C4.8 18.8 8.3 14.4 8.8 9C9.4 1.8 3 .4 0 5Z" fill={RED} />
    <path d="M0 5.4C0 3-.2 1.4 0-.6" fill="none" stroke={WOOD} strokeWidth="1.5" strokeLinecap="round" />
    <Leaf at=".4 1.6" turn={-28} />
    <path d="M-5.8 7.4C-6.2 9.4-5.8 11.2-5 12.6" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.3" strokeLinecap="round" />
  </>
)
const Honey = () => (
  <>
    <path d="M0 .4C4.2 6.6 6.8 9.6 6.8 12.8A6.8 6.4 0 0 1-6.8 12.8C-6.8 9.6-4.2 6.6 0 .4Z" fill="#e7a01e" />
    <path d="M-3.6 11.4C-3.8 13.4-2.8 15-1.2 15.8" fill="none" stroke="#ffe3a0" strokeWidth="1.5" strokeLinecap="round" />
  </>
)
const Pomegranate = () => <><path d="M-3.4 4L-4.2-.6L-1.4 1.6L0-1L1.4 1.6L4.2-.6L3.4 4Z" fill="#b43350" /><circle cy="10.6" r="7.8" fill="#a62a47" /><path d="M-4.6 8.2C-5 10.2-4.6 12-3.6 13.2" fill="none" stroke="#f0b3c0" strokeWidth="1.3" strokeLinecap="round" /></>
const Etrog = () => <><path d="M0-.4C.8 1.4 2 2.4 3.6 3.6C8 7.2 7.6 14.4 2.8 17.2C1.4 18 .8 18.8 0 19.8C-.8 18.8-1.4 18-2.8 17.2C-7.6 14.4-8 7.2-3.6 3.6C-2 2.4-.8 1.4 0-.4Z" fill="#efca3c" stroke="#cda31f" strokeWidth=".7" /><Leaf at="0 1" turn={-20} /></>
const Grapes = () => (
  <>
    <path d="M0-.4V4" stroke={WOOD} strokeWidth="1.4" />
    {[[-4, 5], [0, 5], [4, 5], [-2, 8.8], [2, 8.8], [0, 12.6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.7" fill={PLUM} />)}
    <Leaf at="0 1.4" turn={-16} />
  </>
)
/** A Torah scroll in its cover, held by its two rollers. */
const Scroll = ({ fill }: { fill: string }) => (
  <>
    {[-3.6, 3.6].map((x) => <g key={x}><path d={`M${x} 1V19.4`} stroke={WOOD} strokeWidth="2" strokeLinecap="round" /><circle cx={x} cy=".8" r="1.8" fill={GOLD} /><circle cx={x} cy="19.4" r="1.8" fill={GOLD} /></g>)}
    <rect x="-7" y="3.6" width="14" height="12.8" rx="2" fill={fill} />
    <path d="M-7 6.4H7M-7 13.6H7" stroke={GOLD} strokeWidth="1.2" />
    <path d="M-3 11.4L-3.6 8.6L-1.4 9.8L0 7.8L1.4 9.8L3.6 8.6L3 11.4Z" fill={GOLD} />
  </>
)
// Plain party colours: a striped flag in most other pairs is some country's.
const Flag = ({ fill, stripe }: { fill: string; stripe: string }) => <><path d="M-7 .4V19" stroke={WOOD} strokeWidth="1.5" strokeLinecap="round" /><path d="M-6.4 1H8L5.4 5.6L8 10.2H-6.4Z" fill={fill} /><path d="M-6.4 5.6H5.4" stroke={stripe} strokeWidth="2" /></>
const Fire = () => <g transform="translate(0 17) scale(1.25)"><Flame /></g>

export type Decor = {
  /** The shapes, repeated in order. */
  shapes: ReactNode[]
  /** The string they hang from: its colour and thickness. */
  string: [colour: string, width: number]
  /** Leaves along the string. */
  leaves?: string[]
  /** Around a box, whether they point away from it, as bulbs do, or hang upright. */
  outward?: boolean
  /** An exact number along the masthead, when the number means something. */
  exactly?: number
}
// Hanukkah's candles and Yom Kippur's one candle are drawn by FestiveDecorations.tsx; the lights here are what
// hangs on either side of the Hanukkah candles.
export const DECOR: Record<HolidayKey, Decor | null> = {
  christmas: { shapes: [RED, GOLD, GREEN, BLUE, PINK].map((c) => <Bulb key={c} fill={c} />), string: ['#2f6b4f', 2], outward: true },
  hanukkah: { shapes: ['#4a8fe0', '#e8eef6', '#8dbcf0'].map((c) => <Bulb key={c} fill={c} />), string: ['#5f83ad', 1.6], outward: true },
  'tu-bishvat': { shapes: [<Blossom key="a" />, <Blossom key="b" size={0.72} />, <Blossom key="c" petals="#fdf3f6" size={0.9} />], string: [WOOD, 3], leaves: [LEAF, '#79b86f'] },
  purim: { shapes: [<Pennant key="a" fill={PLUM} />, <Pennant key="b" fill={GOLD} />, <Hamantasch key="c" />, <Pennant key="d" fill={TEAL} />, <Pennant key="e" fill={RED} />, <Hamantasch key="f" />], string: ['#7b8794', 1.4] },
  passover: { shapes: [<Matzah key="a" />, <Sprig key="b" />, <Cup key="c" />, <Sprig key="d" />], string: ['#3b7f49', 1.8] },
  'lag-baomer': { shapes: [<Fire key="a" />], string: ['#7a6a5a', 1.4], exactly: 33 },
  shavuot: { shapes: [<Flower key="a" petals="#f3a5c3" />, <Wheat key="b" />, <Flower key="c" petals="#fbfaf5" edge="#c9b98a" />, <Flower key="d" petals={PLUM} />, <Wheat key="e" />, <Flower key="f" petals="#f6cf56" heart="#a8662a" />], string: ['#4c8f55', 2.2], leaves: [LEAF, '#79b86f'] },
  'rosh-hashanah': { shapes: [<Apple key="a" />, <Honey key="b" />, <Pomegranate key="c" />, <Honey key="d" />], string: ['#a77f3e', 1.6] },
  'yom-kippur': null,
  sukkot: { shapes: [<Etrog key="a" />, <Grapes key="b" />, <Pomegranate key="c" />, <Apple key="d" />], string: ['#5c7f3e', 2.6], leaves: ['#4f8f4a', '#7da84e', '#a9a14a'] },
  'simchat-torah': { shapes: [<Scroll key="a" fill="#2f5fae" />, <Flag key="b" fill={TEAL} stripe={CREAM} />, <Scroll key="c" fill="#9c2f4f" />, <Flag key="d" fill={PLUM} stripe={PINK} />], string: ['#a98a3c', 1.6] },
}
