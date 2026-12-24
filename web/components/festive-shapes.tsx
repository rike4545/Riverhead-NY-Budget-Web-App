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
const Pennant = ({ fill, edge }: { fill: string; edge?: string }) => <path d="M-9.5-.4H9.5L0 17Z" fill={fill} stroke={edge} strokeWidth=".9" />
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

// ── For Riverhead's communities ──
/** A star's outline around 0,0: how many points, how far they reach, and how far the notches between them stay out. */
const star = (points: number, out: number, notch: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => { const a = (i * Math.PI) / points, r = i % 2 ? notch : out; return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}` }).join('L')}Z`
const PAPER = '#fbf6ea', INK = '#23252b', STRAW = '#d0a03c'
const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.3" strokeLinecap="round" />
/** Polish paper cut-outs: the carolers' star, a rooster and a flower. */
const PolishStar = () => <g transform="translate(0 9.6)"><path d={star(8, 10, 5.4)} fill={RED} /><path d={star(8, 7, 3.8)} fill={GOLD} /><circle r="3.3" fill={BLUE} /><path d={star(6, 2.5, 1.2)} fill="#fff" /></g>
const Rooster = () => (
  <>
    <path d="M-2.5 11C-8 10-10.5 5.5-9.5.8C-6.6 2.2-3.4 5.2-1.8 8.6Z" fill={GREEN} />
    <path d="M-2.5 12C-7.6 12.4-11 9-10.6 5C-7.4 5.6-4 8-2 10.4Z" fill={GOLD} />
    <path d="M-2 13.6C-6.6 14.8-10 12.8-10.4 9.6C-7.4 9.4-4.2 10.4-2 12.2Z" fill={BLUE} />
    <path d="M-4 10.6C-1.6 11.6 1.4 10.4 2.6 7.2C3.2 5 4.2 2.6 6.2 2.6C7.8 2.6 8.6 3.8 8.4 5.2C8 9 8.2 16.4 1.6 16.6C-2.8 16.7-4.6 13.6-4 10.6Z" fill={RED} />
    <path d="M4.6 3C4.2 1.2 5.6.6 6 1.6C6.4.2 7.8.4 7.6 1.8C8.6 1.2 9.2 2.4 8.2 3.6Z" fill="#8f2235" />
    <path d="M8.3 4.3L10.8 5.1L8.3 6Z" fill={GOLD} /><circle cx="6.8" cy="4.7" r=".8" fill="#fff" />
    <path d="M-2.2 11.6C.4 13.2 3 12.4 4.2 10.2C4.6 13.4 1.8 15-.4 14.4C-1.4 14.1-2.2 13-2.2 11.6Z" fill={GOLD} />
    <path d="M.4 16.5V19.6M3 16V19.6" stroke={WOOD} strokeWidth="1.2" strokeLinecap="round" />
  </>
)
const FolkFlower = () => (
  <g transform="translate(0 7.8)">
    <path d="M0 5V12" stroke="#3b7f49" strokeWidth="1.4" /><Leaf at="0 10.6" turn={-24} /><Leaf at="0 10.6" turn={204} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <ellipse key={a} cy="-5" rx="2.4" ry="3.2" fill={a % 90 ? PINK : RED} transform={`rotate(${a})`} />)}
    <circle r="3.5" fill={PLUM} /><circle r="1.7" fill={GOLD} />
  </g>
)
const Bauble = ({ fill, band }: { fill: string; band: string }) => (
  <>
    <rect x="-1.9" y=".2" width="3.8" height="3" rx=".7" fill={GOLD} /><circle cy="10.9" r="7.9" fill={fill} />
    <path d="M-7.7 9.2Q0 12.4 7.7 9.2V12.4Q0 15.6-7.7 12.4Z" fill={band} />{[-4.4, 0, 4.4].map((x) => <circle key={x} cx={x} cy={x ? 11.9 : 12.4} r="1" fill="#fff" />)}
    <Shine d="M-4.9 7C-4 5.6-3 4.9-1.7 4.5" />
  </>
)
/** Papel picado: a cut-paper banner. */
const CutPaper = ({ fill }: { fill: string }) => <path fillRule="evenodd" fill={fill} d="M-8.8-.4H8.8V14A2.2 2.2 0 0 1 4.4 14A2.2 2.2 0 0 1 0 14A2.2 2.2 0 0 1-4.4 14A2.2 2.2 0 0 1-8.8 14ZM0 1.8L2.1 5.4L0 9L-2.1 5.4ZM-5.2 2.6L-3.9 5.1L-5.2 7.6L-6.5 5.1ZM5.2 2.6L6.5 5.1L5.2 7.6L3.9 5.1ZM-6.6 10.6H-4.6V12.6H-6.6ZM-1 10.6H1V12.6H-1ZM4.6 10.6H6.6V12.6H4.6Z" />
const Pinata = () => <g transform="translate(0 9.8)"><path d={star(7, 10.2, 4.6)} fill={PINK} /><path d={star(7, 7.4, 4)} fill={TEAL} /><circle r="4.3" fill={GOLD} /><circle r="2" fill={RED} /></g>
const Poinsettia = () => (
  <g transform="translate(0 9.6)">
    {[30, 150, 270].map((a) => <ellipse key={a} cy="-6.6" rx="2.9" ry="4.4" fill="#2f7a48" transform={`rotate(${a})`} />)}
    {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 0C-3.8-3.4-2.7-7.6 0-9.6C2.7-7.6 3.8-3.4 0 0Z" fill={RED} transform={`rotate(${a})`} />)}
    {[30, 90, 150, 210, 270, 330].map((a) => <path key={a} d="M0 0C-2.4-2-1.8-4.6 0-5.8C1.8-4.6 2.4-2 0 0Z" fill="#aa2633" transform={`rotate(${a})`} />)}
    {[0, 120, 240].map((a) => <circle key={a} cy="-1.3" r="1.1" fill="#f7d25c" transform={`rotate(${a})`} />)}
  </g>
)
/** A didukh: the Ukrainian sheaf of wheat set out on Christmas Eve. */
const Sheaf = () => (
  <g transform="translate(0 12)">
    {[-21, -7, 7, 21].map((a) => <path key={a} d="M0 0V7.4" stroke={STRAW} strokeWidth="1.7" strokeLinecap="round" transform={`rotate(${a})`} />)}
    {[-34, -17, 17, 34, 0].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 0V-8" stroke={STRAW} strokeWidth="1.3" />{[-6.2, -8.6, -11].map((y) => <ellipse key={y} cy={y} rx="1.7" ry="1.9" fill="#ebbf52" />)}</g>)}
    <path d="M-1 .8L-3.4 5.4M1 .8L3.4 5.4" stroke={RED} strokeWidth="1.2" strokeLinecap="round" /><rect x="-3" y="-1.4" width="6" height="2.6" rx="1" fill={RED} />
  </g>
)
const EightStar = () => <g transform="translate(0 9.6)"><path d={star(8, 9.8, 4.6)} fill="#b5283a" /><path d={star(8, 6.4, 3)} fill={PAPER} /><circle r="2" fill={INK} /></g>
/** Kolach: a braided ring of bread, here with its candle. */
const Kolach = () => <><g transform="translate(0 11.4)"><circle r="6" fill="none" stroke="#b97a33" strokeWidth="5" /><circle r="6" fill="none" stroke="#e7b86c" strokeWidth="3.2" strokeDasharray="2.6 2.11" /></g><g transform="translate(0 13) scale(.7)"><Candle tall={9} /></g></>
const Corn = () => (
  <>
    <path d="M0-.4C3.6 1.6 4.4 6.6 3.8 11.4C3.4 14.6 1.6 17 0 17.6C-1.6 17-3.4 14.6-3.8 11.4C-4.4 6.6-3.6 1.6 0-.4Z" fill="#f2c53c" />
    <path d="M-2 2.4V14.4M0 .8V16M2 2.4V14.4" stroke="#cf9220" strokeWidth=".8" strokeDasharray="1.5 1.1" />
    <path d="M-.4 19.4C-6.8 17.2-8 10.8-5.2 5C-5 10-3.2 14.6-.4 19.4ZM.4 19.4C6.8 17.2 8 10.8 5.2 5C5 10 3.2 14.6.4 19.4Z" fill="#4c9a56" />
  </>
)
/** A diya: a small clay oil lamp, hung here by two threads. */
const Diya = () => (
  <>
    <path d="M-7.6 11L0 0L7.6 11" fill="none" stroke="#c49535" strokeWidth=".8" />
    <path d="M-9.4 10.8C-6 9.4 6 9.4 9.4 10.8C8.8 16 4.6 18.8 0 18.8C-4.6 18.8-8.8 16-9.4 10.8Z" fill="#b9552a" /><ellipse cy="11" rx="8.6" ry="1.4" fill="#7d3417" />
    <path d="M-6.6 14.4Q0 17.2 6.6 14.4" fill="none" stroke={GOLD} strokeWidth="1.4" strokeDasharray=".1 2.3" strokeLinecap="round" />
    <g transform="translate(0 11.2) scale(.86)"><Flame /></g>
  </>
)
const Marigold = ({ fill = '#ee8320', heart = '#f9ae35' }: { fill?: string; heart?: string }) => <g transform="translate(0 7)"><path d={star(12, 7.6, 6.2)} fill={fill} stroke={fill} strokeLinejoin="round" /><path d={star(10, 4.8, 3.8)} fill={heart} stroke={heart} strokeLinejoin="round" /><circle r="1.8" fill={fill} /></g>
const MangoLeaf = () => <><path d="M0-.4C3.6 4.6 3.4 12.4 0 18.8C-3.4 12.4-3.6 4.6 0-.4Z" fill="#3f9150" /><path d="M0 1.4V16.4" stroke="#93cb92" strokeWidth=".8" /></>
/** One from each tradition, for the string that greets everyone. */
const StrawStar = () => <g transform="translate(0 9.8)" stroke={STRAW} strokeWidth="1.6" strokeLinecap="round">{[0, 45, 90, 135].map((a) => <path key={a} d="M0-9.6V9.6" transform={`rotate(${a})`} />)}{[22.5, 67.5, 112.5, 157.5].map((a) => <path key={a} d="M0-6V6" strokeWidth="1.1" transform={`rotate(${a})`} />)}<circle r="2.4" fill={RED} stroke="none" /></g>
const WindowCandle = () => (
  <>
    <rect x="-7.6" y="-.2" width="15.2" height="17" rx="1.2" fill={PAPER} stroke="#c0a064" strokeWidth=".8" /><rect x="-5.9" y="1.5" width="11.8" height="14" fill="#23426e" />
    <path d="M-5.9 6.4H5.9" stroke={PAPER} strokeWidth="1.1" /><g transform="translate(0 15.4) scale(.8)"><Candle tall={6} /></g>
    <rect x="-9" y="15.4" width="18" height="2.7" rx=".9" fill={PAPER} stroke="#c0a064" strokeWidth=".8" />
  </>
)
const Stocking = () => (
  <>
    <path d="M-4.6 3H3.4V10.4C3.4 11.6 4.2 12 5.4 12.6C8.6 14 8.2 18.6 4.4 18.8H-.4C-3.2 18.8-4.6 17.2-4.6 14.8Z" fill={RED} />
    <path d="M-4.6 13.4C-2.2 13.6-1 15.8-1 18.7C-3.4 18.6-4.6 17-4.6 14.8ZM5 12.4C8.4 13.8 8.4 18.4 4.8 18.8C3.8 16.8 3.8 14.4 5 12.4Z" fill={GREEN} />
    <rect x="-5.8" y="-.4" width="10.4" height="4.4" rx="1.7" fill={PAPER} stroke={LINE} strokeWidth=".6" />
  </>
)
const WovenHeart = () => (
  <>
    <path d="M-3.4 5C-3-.8 3-.8 3.4 5" fill="none" stroke={RED} strokeWidth="1.5" />
    <path d="M0 19L-7.6 11C-10 7.6-7.4 3.6-4 3.6C-2.2 3.6-.8 4.4 0 5.8C.8 4.4 2.2 3.6 4 3.6C7.4 3.6 10 7.6 7.6 11Z" fill={RED} />
    <path d="M0 6.4L2.2 8.6L0 10.8L-2.2 8.6ZM-4.4 6.4L-2.2 8.6L-4.4 10.8L-6.6 8.6ZM4.4 6.4L6.6 8.6L4.4 10.8L2.2 8.6ZM-2.2 10.9L0 13.1L-2.2 15.3L-4.4 13.1ZM2.2 10.9L4.4 13.1L2.2 15.3L0 13.1Z" fill={PAPER} />
  </>
)
const Dreidel = () => <><rect x="-1.4" y="-.4" width="2.8" height="5" rx=".9" fill="#2b569e" /><path d="M-6.4 4.2H6.4V11.8L0 19L-6.4 11.8Z" fill={BLUE} /><path d="M-6.4 4.2H6.4V6.2H-6.4Z" fill="#2b569e" /><path d={star(6, 3, 1.75)} transform="translate(0 10)" fill="#f7d25c" /></>
const Flake = () => <g transform="translate(0 9.8)" stroke="#6fa8e2" strokeWidth="1.5" strokeLinecap="round" fill="none">{[0, 60, 120].map((a) => <path key={a} d="M0-9.4V9.4M-2.6-8L0-5.4L2.6-8M-2.6 8L0 5.4L2.6 8" transform={`rotate(${a})`} />)}</g>

// ── Federal holidays ──
const PartyHat = ({ fill, stripe }: { fill: string; stripe: string }) => <><path d="M0 .6L7.4 16.6C3 18.8-3 18.8-7.4 16.6Z" fill={fill} /><path d="M-2 5L3.6 8.6L4.7 10.8L-3.2 7.6ZM-4.4 10.2L6.2 14L7.2 16.2L-5.5 12.6Z" fill={stripe} /><circle cy="1" r="2.3" fill={GOLD} /></>
/** Two minutes to midnight. */
const Clock = () => <g transform="translate(0 9.6)"><circle r="8.6" fill={PAPER} stroke="#c9962c" strokeWidth="2" /><path d="M0-6.6V-5.2M6.6 0H5.2M0 6.6V5.2M-6.6 0H-5.2" stroke={INK} strokeWidth="1.1" /><path d="M0 0V-3.8" stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><path d="M0 0L-1.2-5.6" stroke={INK} strokeWidth="1.1" strokeLinecap="round" /><circle r="1.1" fill={RED} /></g>
const PlainStar = ({ fill }: { fill: string }) => <path d={star(5, 8.8, 3.9)} transform="translate(0 9.8)" fill={fill} stroke={fill === PAPER ? LINE : fill} strokeWidth="1.1" strokeLinejoin="round" />
const Dove = () => (
  <>
    <path d="M-8.4 8.8C-6.6 7.4-4.6 7.2-2.8 8.2C-2.8 4.4-.6 1 3.4-.4C3.8 2.8 3.2 5.8 2 8.2C4.8 7.8 7.6 8.6 10.2 10.8C7 10.8 5.2 11.6 3.6 13.2C1.2 15.6-3.6 15.4-5.6 12.2C-6.4 11-7 10-8.4 8.8Z" fill="#f8fafc" stroke={LINE} strokeWidth=".9" strokeLinejoin="round" />
    <path d="M-2.8 8.2C-1.2 9.4.6 9.4 2 8.2" fill="none" stroke={LINE} strokeWidth=".8" /><circle cx="-5" cy="9.4" r=".7" fill={INK} />
    <path d="M-8.2 9C-9 11-9 13-8.4 15" fill="none" stroke="#3b7f49" strokeWidth="1.1" /><g transform="translate(-8.7 11) scale(.42)"><Leaf turn={150} /><Leaf turn={30} /></g><g transform="translate(-8.5 14) scale(.42)"><Leaf turn={130} /><Leaf turn={50} /></g>
  </>
)
const Bell = () => <><circle cy="17" r="2" fill="#a87415" /><path d="M0 .4C4.4.4 5.4 4.4 5.6 8C5.8 11 6.8 12.6 8.4 13.8H-8.4C-6.8 12.6-5.8 11-5.6 8C-5.4 4.4-4.4.4 0 .4Z" fill={GOLD} /><rect x="-8.8" y="13.4" width="17.6" height="2.3" rx="1.1" fill="#c98f1f" /><Shine d="M-3.4 6.4C-3.2 4.6-2.6 3.4-1.6 2.6" /></>
const Cherries = () => <><path d="M.6-.2C-.6 4.6-3 7.4-4.6 10M.6-.2C1.6 4 3.4 7.2 4.6 9.4" fill="none" stroke="#4f7d3a" strokeWidth="1.3" /><circle cx="-4.6" cy="13.8" r="4.5" fill="#b9283a" /><circle cx="4.6" cy="13.2" r="4.5" fill={RED} /><Leaf at=".9 .6" turn={18} /><Shine d="M-6.6 13C-6.2 12-5.6 11.5-4.8 11.3" /><Shine d="M2.6 12.4C3 11.4 3.6 10.9 4.4 10.7" /></>
const Tricorn = () => <><path d="M-4.6 9.6C-4.6 5.4-2.6 3 0 3S4.6 5.4 4.6 9.6Z" fill="#6b8bbd" /><path d="M-10.4 7C-7.8 11-3.4 11.2 0 7.8C3.4 11.2 7.8 11 10.4 7C10.2 12.4 5.4 15.6 0 15.6S-10.2 12.4-10.4 7Z" fill="#4c6da3" /><path d="M-10.4 7C-7.8 11-3.4 11.2 0 7.8C3.4 11.2 7.8 11 10.4 7" fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="-5" cy="12" r="1.9" fill={RED} /><circle cx="-5" cy="12" r=".8" fill={PAPER} /></>
const Poppy = () => <><path d="M0-.4C-.8 2 .4 4 0 7" fill="none" stroke="#3b7f49" strokeWidth="1.3" /><g transform="translate(0 11.4)"><circle cx="-3.5" cy="-.6" r="4.6" fill="#c2303a" /><circle cx="3.5" cy="-.6" r="4.6" fill="#c2303a" /><circle cy="2.8" r="4.7" fill={RED} /><circle cy="-3" r="4.4" fill="#dd4f4b" /><circle r="2.5" fill={INK} />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-3.4" r=".6" fill={INK} transform={`rotate(${a})`} />)}</g></>
const BurstStar = ({ fill }: { fill: string }) => <g transform="translate(0 9.8)"><path d={star(12, 10, 6.8)} fill={fill} /><path d={star(5, 5.6, 2.3)} fill={PAPER} /></g>
/** Pleated bunting: a half circle of red, white and blue. */
const Fan = () => <>{[[10.6, '#c93a3f'], [7.4, PAPER], [4.2, '#2c5aa6']].map(([r, fill]) => <path key={r} d={`M-${r}-.4A${r} ${r} 0 0 0 ${r}-.4Z`} fill={String(fill)} />)}<path d="M-10.6-.4A10.6 10.6 0 0 0 10.6-.4" fill="none" stroke={LINE} strokeOpacity=".5" strokeWidth=".6" />{[-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0 0V10" stroke={INK} strokeOpacity=".16" strokeWidth=".9" transform={`rotate(${a})`} />)}</>
const Firework = ({ fill, tip }: { fill: string; tip: string }) => <g className="fest-lit" transform="translate(0 9.8)">{Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30})`}><path d="M0-3.4V-7.2" stroke={i % 2 ? tip : fill} strokeWidth="1.5" strokeLinecap="round" /><circle cy="-9.4" r="1" fill={i % 2 ? fill : tip} /></g>)}</g>
const HardHat = () => <><path d="M-8.2 13C-8.2 6.4-5 3 0 3S8.2 6.4 8.2 13Z" fill="#f2b632" /><path d="M-2.1 2.6H2.1V9.6C.8 10.2-.8 10.2-2.1 9.6Z" fill="#fbd672" /><rect x="-10.2" y="12.4" width="20.4" height="3.2" rx="1.6" fill="#d9961c" /></>
const Wrench = () => <g transform="translate(0 9.8) rotate(38)"><rect x="-1.7" y="-5" width="3.4" height="10.4" fill="#8fa2b4" /><path d="M-4.8-9.6L-2-8.2V-6.2L0-5L2-6.2V-8.2L4.8-9.6C5.8-6.4 3.8-3 0-3S-5.8-6.4-4.8-9.6Z" fill="#8fa2b4" /><circle cy="7" r="2.4" fill="none" stroke="#8fa2b4" strokeWidth="2.2" /></g>
const Gear = () => <g transform="translate(0 9.8)" fill="none" stroke="#4f7fb0"><circle r="7.7" strokeWidth="3.4" strokeDasharray="3.05 3" transform="rotate(-11)" /><circle r="4.9" strokeWidth="3.8" /></g>
/** An oak leaf, not a maple's, which is on a flag. */
const OakLeaf = ({ fill }: { fill: string }) => <><path d="M0 19.6V14.6C-2.6 15.6-5 14.4-5.2 12.4C-7.6 12-8.2 9.6-6.4 8.4C-7.8 6.6-6.4 4.4-4.4 4.6C-4.4 2-1.8-.2 0-.4C1.8-.2 4.4 2 4.4 4.6C6.4 4.4 7.8 6.6 6.4 8.4C8.2 9.6 7.6 12 5.2 12.4C5 14.4 2.6 15.6 0 14.6" fill={fill} /><path d="M0 3V19.4M0 8.6L-3.2 6.6M0 8.6L3.2 6.6M0 12.4L-3.2 10.8M0 12.4L3.2 10.8" fill="none" stroke={INK} strokeOpacity=".45" strokeWidth=".9" strokeLinecap="round" /></>
const Compass = () => <g transform="translate(0 9.6)"><circle r="8.6" fill={PAPER} stroke={WOOD} strokeWidth="1.9" /><path d={star(4, 7, 1.9)} fill="#2f5b8f" /><path d="M0-7L1.35-1.35H-1.35Z" fill={RED} /><circle r="1" fill={GOLD} /></g>
const Pumpkin = () => <><path d="M0 4C-.2 2.2.4 1 1.6-.2" fill="none" stroke="#4f7d3a" strokeWidth="2.1" strokeLinecap="round" /><ellipse cx="-4.8" cy="11" rx="4.9" ry="6.7" fill="#d9701a" /><ellipse cx="4.8" cy="11" rx="4.9" ry="6.7" fill="#d9701a" /><ellipse cy="11" rx="4.3" ry="7.3" fill="#ef8d2c" /><Leaf at="1 2.4" turn={16} /></>
const Turkey = () => (
  <g transform="translate(0 11.6)">
    {[-78, 78, -52, 52, -26, 26, 0].map((a, i) => <ellipse key={a} cy="-7" rx="2.5" ry="4.8" fill={[RED, RED, GOLD, GOLD, '#b5622a', '#b5622a', RED][i]} transform={`rotate(${a})`} />)}
    <ellipse cy="2" rx="5.4" ry="5.6" fill={WOOD} /><circle cy="-3" r="3" fill="#a8714a" /><circle cx="-1.1" cy="-3.5" r=".6" fill={INK} /><circle cx="1.1" cy="-3.5" r=".6" fill={INK} />
    <path d="M-1-2.6H1L0-1Z" fill={GOLD} /><path d="M.4-1.4C1.4-.4 1.2 1 .3 1.2C-.4.8-.2-.6.4-1.4Z" fill={RED} />
  </g>
)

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
  /** Candles in the middle, drawn by FestiveDecorations.tsx. The shapes hang on either side of them. */
  candles?: 'hanukkah' | 'kwanzaa'
}
// Yom Kippur's one candle is drawn by FestiveDecorations.tsx too. Kwanzaa's symbols are only ever here by themselves,
// because the people who set out the holiday ask that they not be mixed with others (officialkwanzaawebsite.org).
export const DECOR: Record<HolidayKey, Decor | null> = {
  greetings: { shapes: [<PolishStar key="a" />, <Poinsettia key="b" />, <StrawStar key="c" />, <WindowCandle key="d" />, <Stocking key="e" />, <WovenHeart key="f" />, <Dreidel key="g" />, <Sheaf key="h" />, <Flake key="i" />], string: ['#2f6b4f', 2.6], leaves: ['#2f7d52', '#4a9a68'] },
  'polish-town': { shapes: [<PolishStar key="a" />, <Bauble key="b" fill="#2f8f63" band={RED} />, <Rooster key="c" />, <FolkFlower key="d" />, <Bauble key="e" fill={RED} band={GOLD} />], string: ['#b98a3a', 1.6] },
  navidad: { shapes: [<CutPaper key="a" fill="#e0559a" />, <CutPaper key="b" fill={TEAL} />, <Pinata key="c" />, <CutPaper key="d" fill="#ef9a26" />, <CutPaper key="e" fill={PLUM} />, <Poinsettia key="f" />], string: ['#7b8794', 1.3] },
  ukrainian: { shapes: [<Sheaf key="a" />, <EightStar key="b" />, <Kolach key="c" />, <EightStar key="d" />], string: ['#b5283a', 1.8] },
  kwanzaa: { shapes: [<Corn key="a" />, <Pennant key="b" fill={RED} />, <Corn key="c" />, <Pennant key="d" fill={GREEN} />], string: [WOOD, 1.6], candles: 'kwanzaa' },
  diwali: { shapes: [<Marigold key="a" />, <MangoLeaf key="b" />, <Diya key="c" />, <MangoLeaf key="d" />, <Marigold key="e" fill="#f2ae25" heart="#fbd15f" />, <MangoLeaf key="f" />, <Diya key="g" />, <MangoLeaf key="h" />], string: ['#c9962c', 1.6] },
  'new-year': { shapes: [<PartyHat key="a" fill={PLUM} stripe={GOLD} />, <PlainStar key="b" fill={GOLD} />, <Clock key="c" />, <PlainStar key="d" fill={SILVER} />, <PartyHat key="e" fill={TEAL} stripe={PAPER} />, <PlainStar key="f" fill={GOLD} />, <Clock key="g" />, <PlainStar key="h" fill={SILVER} />], string: ['#c9962c', 1.4] },
  'mlk-day': { shapes: [<Dove key="a" />, <Bell key="b" />], string: ['#7b8794', 1.4] },
  'presidents-day': { shapes: [<Cherries key="a" />, <Tricorn key="b" />], string: [WOOD, 1.8], leaves: [LEAF, '#79b86f'] },
  'memorial-day': { shapes: [<Poppy key="a" />], string: ['#3b7f49', 1.6] },
  juneteenth: { shapes: [<BurstStar key="a" fill={RED} />, <Pennant key="b" fill={INK} edge={LINE} />, <BurstStar key="c" fill={GREEN} />, <Pennant key="d" fill={GOLD} />], string: ['#7b8794', 1.4] },
  'independence-day': { shapes: [<Fan key="a" />, <Firework key="b" fill="#d2403f" tip={GOLD} />, <Fan key="c" />, <Firework key="d" fill={BLUE} tip="#d2403f" />], string: ['#7b8794', 1.4] },
  'labor-day': { shapes: [<HardHat key="a" />, <Wrench key="b" />, <Gear key="c" />], string: ['#6b7c8d', 1.6] },
  'columbus-day': { shapes: [<Compass key="a" />, <OakLeaf key="b" fill="#d8862f" />, <OakLeaf key="c" fill="#c05234" />, <OakLeaf key="d" fill="#dcae3a" />], string: [WOOD, 1.8] },
  'veterans-day': { shapes: [<PlainStar key="a" fill="#c93a3f" />, <PlainStar key="b" fill={PAPER} />, <PlainStar key="c" fill="#2f63b3" />], string: ['#6b7c8d', 1.4] },
  thanksgiving: { shapes: [<Pumpkin key="a" />, <OakLeaf key="b" fill="#c05234" />, <Turkey key="c" />, <OakLeaf key="d" fill="#dcae3a" />, <Corn key="e" />, <OakLeaf key="f" fill="#d8862f" />], string: [WOOD, 2] },
  christmas: { shapes: [RED, GOLD, GREEN, BLUE, PINK].map((c) => <Bulb key={c} fill={c} />), string: ['#2f6b4f', 2], outward: true },
  hanukkah: { shapes: ['#4a8fe0', '#e8eef6', '#8dbcf0'].map((c) => <Bulb key={c} fill={c} />), string: ['#5f83ad', 1.6], outward: true, candles: 'hanukkah' },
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
