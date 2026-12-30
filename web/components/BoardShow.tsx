'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { BOARD_EGGS, MEMBERS, type Member } from '../lib/board-eggs'
import { serves } from '../lib/holidays'
import { useNoteHeight } from '../lib/note-height'

// The Town Board's easter eggs: type a member's name, /halpin, /kern, /merrifield, /rothwell or /waski, in a search box
// (components/Festive.tsx). Each has a short show along the foot of the window and a note, all in the same form, and every
// note has a button for the next member. What they say, and where it is from, is in lib/board-eggs.ts.
//
// A show takes no clicks, is over in under nine seconds and stops when a reader says so. Under reduced motion nothing plays,
// and the note has the drawing. A member's command works until the last day of their term (lib/holidays.ts).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
/** How many seconds each show lasts. */
const LASTS: Record<Member, number> = { halpin: 3.4, kern: 8.8, merrifield: 5.4, rothwell: 5.8, waski: 8 }

const Gavel = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 160 124" aria-hidden="true">
    <g className="tb-knock" stroke="#c98d1d" strokeWidth="3" strokeLinecap="round"><path d="M66 92L55 86M64 104H51M158 92L149 86M160 104H150" /></g>
    <path d="M72 108Q72 100 82 100H142Q152 100 152 108V114H72Z" fill="#8a5a2b" stroke="#5b3916" strokeWidth="1.8" strokeLinejoin="round" /><path d="M68 114H156V121H68Z" fill="#6f4520" stroke="#5b3916" strokeWidth="1.8" strokeLinejoin="round" />
    <g className="tb-gavel">
      <path d="M12 70.5Q8 74 12 77.5L96 79V69Z" fill="#b07b45" stroke="#5b3916" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="93" y="50" width="38" height="49" rx="4" fill="#a36a35" stroke="#5b3916" strokeWidth="1.8" /><path d="M93 59H131M93 90H131" stroke="#5b3916" strokeWidth="1.6" /><path d="M93 62H131V67H93ZM93 82H131V87H93Z" fill="#dba62c" />
    </g>
  </svg>
)
const Roller = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 178 122" aria-hidden="true">
    <path d="M44 12H112L108 20H48Z" fill="#c98d1d" stroke="#6b4a0d" strokeWidth="1.8" strokeLinejoin="round" /><path d="M54 20V52M102 20V52" stroke="#6b4a0d" strokeWidth="3" />
    <path d="M26 52H122L128 82H22Z" fill="#e8bb48" stroke="#6b4a0d" strokeWidth="1.8" strokeLinejoin="round" /><path d="M66 52V40H82V52" fill="#33485c" stroke="#1f2d3a" strokeWidth="1.6" strokeLinejoin="round" /><path d="M94 52L88 40" stroke="#1f2d3a" strokeWidth="3" strokeLinecap="round" />
    <path d="M112 52V34" stroke="#5d6e7e" strokeWidth="4" strokeLinecap="round" /><path d="M32 60H58M32 66H58" stroke="#a87411" strokeWidth="2" strokeLinecap="round" />
    <path d="M118 62L146 92" stroke="#6b4a0d" strokeWidth="6" strokeLinecap="round" />
    <g className="tb-wheel"><circle cx="50" cy="90" r="28" fill="#33485c" stroke="#1f2d3a" strokeWidth="1.8" /><circle cx="50" cy="90" r="13" fill="#e8bb48" stroke="#6b4a0d" strokeWidth="1.6" /><path d="M50 77V103M37 90H63" stroke="#6b4a0d" strokeWidth="1.8" /></g>
    <g className="tb-wheel"><circle cx="146" cy="92" r="26" fill="#a9b6c2" stroke="#4c5b69" strokeWidth="1.8" /><circle cx="146" cy="92" r="20" fill="none" stroke="#7c8b99" strokeWidth="1.6" /><path d="M146 72V112M126 92H166" stroke="#7c8b99" strokeWidth="1.8" /><circle cx="146" cy="92" r="4.5" fill="#4c5b69" /></g>
  </svg>
)
/** What the roller prints: a sailboat, a fish, a tree and the sun over the water, the way they come off a carved block. */
const Print = () => (
  <svg className="tb-print" width="100%" height="50" aria-hidden="true">
    <defs>
      <pattern id="tb-block" width="232" height="50" patternUnits="userSpaceOnUse">
        <path d="M0 0H232V50H0Z" fill="#f8f0df" />
        <g fill="#24615c">
          <path d="M28 6V32H8ZM32 11V32H46ZM6 35H50L43 43H13Z" /><path d="M66 25Q82 10 100 25Q82 40 66 25ZM98 25L112 15V35Z" /><path d="M136 30L124 30L133 19H127L140 5L153 19H147L156 30H144V43H136Z" />
          <path d="M196 13A13 13 0 0 1 209 26H183A13 13 0 0 1 196 13ZM195 3H197V9H195ZM175 12L177 10.5L182 15L180.5 16.5ZM217 12L215 10.5L210 15L211.5 16.5Z" />
        </g>
        <path d="M172 31Q178 27 184 31T196 31T208 31T220 31M172 38Q178 34 184 38T196 38T208 38T220 38" fill="none" stroke="#24615c" strokeWidth="2.4" strokeLinecap="round" /><circle cx="75" cy="22.5" r="1.8" fill="#f8f0df" />
      </pattern>
    </defs>
    <rect width="100%" height="50" fill="url(#tb-block)" /><path d="M0 1H4000M0 49H4000" stroke="#24615c" strokeWidth="1.6" strokeDasharray="7 5" />
  </svg>
)
const Pumpkin = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 120 104" aria-hidden="true">
    <path d="M58 22Q54 10 63 4L70 8Q64 13 66 23Z" fill="#5c7a35" stroke="#3a5020" strokeWidth="1.6" strokeLinejoin="round" />
    <g fill="#e58a2b" stroke="#a9591a" strokeWidth="1.8"><ellipse cx="29" cy="62" rx="23" ry="35" /><ellipse cx="91" cy="62" rx="23" ry="35" /><ellipse cx="43" cy="61" rx="22" ry="39" /><ellipse cx="77" cy="61" rx="22" ry="39" /><ellipse cx="60" cy="60" rx="19" ry="41" /></g>
  </svg>
)
/** The same pumpkin in pieces, each with the way it goes, and its seeds. Then a shoot comes up. */
const PIECES: [path: string, x: number, y: number, turn: number][] = [['M0 0Q-6-22 10-30Q22-22 20-4Q10 4 0 0Z', -50, -26, -110], ['M0 0Q2-20 18-24Q28-12 22 2Q10 6 0 0Z', -24, -52, -50], ['M0 0Q8-20 24-18Q28-4 18 6Q8 6 0 0Z', 6, -62, 40], ['M0 0Q4-24 22-26Q32-12 24 4Q10 8 0 0Z', 34, -46, 80], ['M0 0Q10-18 26-14Q28 2 16 8Q6 8 0 0Z', 56, -20, 130]]
const Smash = ({ at, after }: { at: string; after: number }) => (
  <div className="tb-drop" style={{ left: at, '--after': `${after}s` } as CSSProperties}>
    <Pumpkin className="tb-whole" />
    <svg className="tb-pieces" viewBox="-80 -84 160 100" aria-hidden="true">
      {PIECES.map(([d, x, y, turn]) => <g key={turn} className="tb-piece" style={{ '--x': `${x}px`, '--y': `${y}px`, '--turn': `${turn}deg` } as CSSProperties}><path d={d} fill="#e58a2b" stroke="#a9591a" strokeWidth="1.8" strokeLinejoin="round" transform="translate(-12 0)" /></g>)}
      {[-44, -20, 2, 22, 46].map((x, i) => <g key={x} className="tb-piece" style={{ '--x': `${x}px`, '--y': `${-34 - (i % 3) * 16}px`, '--turn': `${x * 4}deg` } as CSSProperties}><ellipse rx="4" ry="2.4" fill="#f8e6b8" stroke="#a9892e" strokeWidth="1" /></g>)}
      <g className="tb-shoot"><path d="M0 12Q-1-2 0-14" fill="none" stroke="#4d8038" strokeWidth="3" strokeLinecap="round" /><path d="M0-12Q-16-14-18-28Q-3-27 0-12ZM0-12Q14-16 17-30Q2-28 0-12Z" fill="#6da24f" stroke="#3f6a2d" strokeWidth="1.5" strokeLinejoin="round" /></g>
    </svg>
  </div>
)
const Ambulance = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 182 104" aria-hidden="true">
    <path d="M56 8H72V15H56Z" fill="#c8503c" stroke="#5b2118" strokeWidth="1.5" /><path d="M72 8H88V15H72Z" fill="#3d7ab8" stroke="#1f3f60" strokeWidth="1.5" />
    <path d="M8 19Q8 15 12 15H114Q118 15 118 19V82H8Z" fill="#fff" stroke="#5d6e7e" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M118 31H146Q150 31 152 35L164 56Q174 58 174 66V82H118Z" fill="#fff" stroke="#5d6e7e" strokeWidth="1.8" strokeLinejoin="round" /><path d="M126 38H143L153 56H126Z" fill="#bcd9ef" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M8 60H174V69H8Z" fill="#c8503c" /><path d="M40 47C30 40 27 34 30 29C33 25 38 26 40 30C42 26 47 25 50 29C53 34 50 40 40 47Z" fill="#c8503c" /><path d="M70 24H106V46H70ZM88 24V46" fill="#bcd9ef" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M168 73H174V78H168Z" fill="#f0c75e" />
    <g className="tb-wheel"><circle cx="42" cy="84" r="15" fill="#2c3946" /><circle cx="42" cy="84" r="7" fill="#c3ccd5" /><path d="M42 77V91M35 84H49" stroke="#5d6e7e" strokeWidth="1.6" /></g><g className="tb-wheel"><circle cx="142" cy="84" r="15" fill="#2c3946" /><circle cx="142" cy="84" r="7" fill="#c3ccd5" /><path d="M142 77V91M135 84H149" stroke="#5d6e7e" strokeWidth="1.6" /></g>
  </svg>
)
const Bag = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 110 116" aria-hidden="true">
    <ellipse cx="55" cy="26" rx="27" ry="8" fill="#1f2d3a" /><path d="M28 26Q26 34 32 40Q8 62 10 90Q12 110 34 112H78Q100 110 101 88Q101 60 78 40Q84 34 82 26Q70 34 55 34Q40 34 28 26Z" fill="#3f6f96" stroke="#244a69" strokeWidth="2" strokeLinejoin="round" />
    <path d="M32 40Q55 47 78 40" fill="none" stroke="#dba62c" strokeWidth="3.5" strokeLinecap="round" /><path d="M32 40Q24 46 21 55M30 62Q24 76 28 92M78 58Q88 74 84 94M54 52Q50 70 54 88" fill="none" stroke="#244a69" strokeWidth="2" strokeLinecap="round" opacity=".55" /><path d="M32 40Q22 38 18 44" fill="none" stroke="#dba62c" strokeWidth="3" strokeLinecap="round" />
  </svg>
)
/** A cup, a can, a ball of paper, a bottle and a wrapper. */
const LITTER = [
  <g key="cup"><path d="M9 8H31L28 38H12Z" fill="#f4ead3" stroke="#8c7a5c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 4H33V9H7Z" fill="#c8503c" stroke="#7d2b1f" strokeWidth="1.5" /><path d="M22 4L27-8" stroke="#3d7ab8" strokeWidth="3" strokeLinecap="round" /></g>,
  <g key="can" transform="rotate(82 20 26)"><rect x="11" y="10" width="18" height="30" rx="3" fill="#3d9a8e" stroke="#1d5f56" strokeWidth="1.6" /><path d="M11 16H29M11 35H29" stroke="#d5dce3" strokeWidth="2.5" /></g>,
  <path key="paper" d="M8 30L11 17L22 12L32 19L33 31L24 38L13 37ZM11 17L20 24L32 19M20 24L24 38M20 24L8 30" fill="#fff" stroke="#8fa0ae" strokeWidth="1.6" strokeLinejoin="round" />,
  <g key="bottle" transform="rotate(-78 20 24)"><path d="M16 2H24V10Q30 14 30 22V40H10V22Q10 14 16 10Z" fill="#cfe6d8" stroke="#6d9480" strokeWidth="1.6" strokeLinejoin="round" /><path d="M10 24H30V32H10Z" fill="#e8bb48" /></g>,
  <path key="wrapper" d="M4 27L10 23L9 34L4 31ZM36 27L30 23L31 34L36 31ZM10 22H30V35H10Z" fill="#e58a2b" stroke="#a9591a" strokeWidth="1.6" strokeLinejoin="round" />,
]
const DRAWINGS: Record<Member, ({ className }: { className?: string }) => React.JSX.Element> = { halpin: Gavel, kern: Roller, merrifield: Pumpkin, rothwell: Ambulance, waski: Bag }

/** The bag hops along and each piece jumps in as it comes by, so a piece's moment depends on how wide the window is. */
function CleanUp() {
  const [width] = useState(() => window.innerWidth / (Number(getComputedStyle(document.documentElement).getPropertyValue('--rbl-zoom')) || 1))
  const bag = Math.min(112, Math.max(82, width * 0.08))
  return (
    <>
      {LITTER.map((piece, i) => { const x = width * (0.13 + i * 0.165); return <svg key={i} className="tb-litter" viewBox="-4 -10 48 52" aria-hidden="true" style={{ left: x, '--when': `${((7 * (x + 20 + bag * 0.6)) / (width + bag * 1.2) - 0.42).toFixed(2)}s` } as CSSProperties}>{piece}</svg> })}
      <div className="tb-along tb-bag" style={{ '--for': '7s', width: bag } as CSSProperties}><Bag /></div>
      {[12, 31, 52, 74, 90].map((x, i) => <svg key={x} className="tb-shine" viewBox="-12 -12 24 24" aria-hidden="true" style={{ left: `${x}%`, bottom: 14 + (i % 2) * 20 }}><path d="M0-11L2.6-2.6L11 0L2.6 2.6L0 11L-2.6 2.6L-11 0L-2.6-2.6Z" fill="#dba62c" /></svg>)}
    </>
  )
}
const Play = ({ who }: { who: Member }) => {
  if (who === 'halpin') return <div className="tb-desk"><Gavel /></div>
  if (who === 'kern') return <><Print /><div className="tb-along tb-roller" style={{ '--for': '8s' } as CSSProperties}><Roller /></div></>
  if (who === 'merrifield') return <><Smash at="11%" after={0} /><Smash at="32%" after={0.55} /><Smash at="53%" after={1.1} /></>
  if (who === 'rothwell') return <div className="tb-along tb-drives" style={{ '--for': '5.6s' } as CSSProperties}><Ambulance /></div>
  return <CleanUp />
}

export default function BoardShow({ on, onClose }: { on?: string; onClose: () => void }) {
  const [who, setWho] = useState<Member>(() => MEMBERS.find((m) => m === on) ?? 'halpin')
  /** Which show this is, or 0 when none is playing. */
  const [play, setPlay] = useState(1), [plays, setPlays] = useState(1)
  const [says, setSays] = useState(''), { ref, above } = useNoteHeight()
  const { name, office, title, said, about, url } = BOARD_EGGS[who], seconds = LASTS[who], Drawing = DRAWINGS[who]
  useEffect(() => { if (!play) return; const over = setTimeout(() => setPlay(0), seconds * 1000); return () => clearTimeout(over) }, [play, seconds])
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => { setSays(''); const wait = setTimeout(() => setSays(said), 150); return () => clearTimeout(wait) }, [said])
  const start = () => { setPlays(plays + 1); setPlay(plays + 1) }
  const next = () => { const all = MEMBERS.filter((m) => serves(m)); setWho(all[(all.indexOf(who) + 1) % all.length]); start() }
  return (
    <>
      {play > 0 && <div key={play} className="tb" data-who={who} style={above} aria-hidden="true"><Play who={who} /></div>}
      <section ref={ref} className="fest-note" aria-label={title}>
        <p role="status"><strong>{title}</strong> {says}</p>
        <Drawing className="tb-still" />
        <p>{about} <a href={url}>See the minutes</a>.</p>
        <p><a href={`${base}/board-votes/`}>How the Board votes →</a></p>
        <p><small>{office} {name.split(' ').pop()} has no part in this site.</small></p>
        <div>
          <button type="button" className="fest-down tb-again" onClick={() => (play ? setPlay(0) : start())}>{play ? 'Stop' : 'Play again'}</button>
          <button type="button" className="fest-down tb-next" onClick={next}>Next member</button>
        </div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
