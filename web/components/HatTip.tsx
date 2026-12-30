'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useNoteHeight } from '../lib/note-height'

// A tip of the hat to two Riverhead groups. Type /history or /chamber in a search box (components/Festive.tsx): the "RB" at
// the top of the page puts the group's hat on and tips it, and a note says whose it is. The hat stays on until the reader
// takes it off or closes the tab. For the Chamber, three cardboard boats also race along the foot of the window.
//
// Neither group has a part in this site, and each note says so. The hats are drawn here; neither group's logo is used. The
// facts, read December 30, 2026: the society's founding, from its own site; the race, from the Town Board, which approved
// it on May 5, 2026 (Resolution 2026-447). The Town has no "Riverhead Historical Society" that this site could find, so
// that name leads here too.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
export type HatKey = 'history' | 'chamber'

/** A tall silk hat. */
const TopHat = () => (
  <>
    <path d="M12.6 23.5L11 5.4Q23 1.6 35 5.4L33.4 23.5Z" fill="#262d36" stroke="#f0f4f8" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M12.1 17.6Q23 20.6 33.9 17.6L33.4 23.5H12.6Z" fill="#b8453a" />
    <path d="M15.6 7.6L16.4 15.6" stroke="#77838f" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3.4 23.4Q23 19.6 42.6 23.4Q43.4 27.4 37 28Q23 29.4 9 28Q2.6 27.4 3.4 23.4Z" fill="#262d36" stroke="#f0f4f8" strokeWidth="1.1" strokeLinejoin="round" />
  </>
)
/** A captain's cap, cut from a cardboard box: its ribs show at the edge, and tape holds the peak on. */
const BoxCap = () => (
  <>
    <path d="M4.4 12.6Q8 4.2 23 3.8Q38 4.2 41.6 12.6L35.4 18.4H10.6Z" fill="#d3a56c" stroke="#7d5526" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M8.4 11.2Q14 7.4 23 7.2Q32 7.4 37.6 11.2" fill="none" stroke="#a97a43" strokeWidth="1" strokeDasharray="1.6 1.5" />
    <path d="M10.6 17.6H35.4V23.4H10.6Z" fill="#b98548" stroke="#7d5526" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M8.6 23Q23 19.8 37.4 23Q36 28.6 23 28.8Q10 28.6 8.6 23Z" fill="#8f6431" stroke="#5f3f1a" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M30 20.6L36.6 21.6L36 25.8L29.6 24.8Z" fill="#f4ead3" opacity=".92" />
    <path d="M23 9.6V16.2M20.6 11.6H25.4M19.4 13.8Q19.8 16.6 23 16.8Q26.2 16.6 26.6 13.8" fill="none" stroke="#5f3f1a" strokeWidth="1.3" strokeLinecap="round" /><circle cx="23" cy="8.8" r="1.1" fill="none" stroke="#5f3f1a" strokeWidth="1" />
  </>
)

const HATS: Record<HatKey, { Shape: () => React.JSX.Element; title: string; said: string; about: React.ReactNode; group: string }> = {
  history: {
    Shape: TopHat,
    title: 'Hats off to history',
    said: 'A tall silk hat for the Suffolk County Historical Society, founded in 1886.',
    about: <>Its museum and library are at 300 West Main Street in Riverhead: <a href="https://www.suffolkcountyhistoricalsociety.org/">visit its site</a>. For the Town’s own past, see <a href={`${base}/town-history/`}>who has held each office</a>.</>,
    group: 'The Society',
  },
  chamber: {
    Shape: BoxCap,
    title: 'Aye aye, captain',
    said: 'A cardboard cap for the Riverhead Chamber of Commerce, which runs the Cardboard Boat Race.',
    about: <>The Town Board <a href={`${base}/meetings/?meeting=2026-05-05&q=2026-447`}>approved the 2026 race on May 5</a>. For the Chamber’s events and members, <a href="https://www.riverheadchamber.com/">visit its site</a>.</>,
    group: 'The Chamber',
  },
}

/** One cardboard boat: a box with its flaps up, a paper flag and somebody paddling. */
const Boat = ({ flag }: { flag: string }) => (
  <svg viewBox="0 0 96 74" aria-hidden="true">
    <path d="M50 12V44" stroke="#7d5526" strokeWidth="2.4" strokeLinecap="round" /><path d="M51 12L73 19L51 27Z" fill={flag} />
    <circle cx="33" cy="26" r="7" fill="#e3b48c" stroke="#7d5526" strokeWidth="1.4" /><path d="M24 46Q24 34 33 34Q42 34 42 46Z" fill={flag} stroke="#33485c" strokeWidth="1.2" />
    <path className="boat-oar" d="M39 38L62 60" stroke="#8f6431" strokeWidth="3" strokeLinecap="round" />
    <path d="M6 42H90L80 66H16Z" fill="#cf9f63" stroke="#7d5526" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M10 49H87M12 56H84" stroke="#a97a43" strokeWidth="1.2" strokeDasharray="3 2.4" /><path d="M58 43L66 43L62 65L55 65Z" fill="#f4ead3" opacity=".9" />
  </svg>
)
/** Each boat's flag and the seconds it takes to cross. Which flag is quickest changes from race to race. */
const FLAGS = ['#c8503c', '#1f7a72', '#d9a72e'], TIMES = [5.6, 6.3, 7]

export default function HatTip({ hat, fresh, note, onOff, onClose }: {
  hat: HatKey
  /** Whether it has just been put on, so it is tipped. On the next page it is simply there. */
  fresh: boolean
  note: boolean
  onOff: () => void
  onClose: () => void
}) {
  const { Shape, title, said, about, group } = HATS[hat], { ref, above } = useNoteHeight()
  const [mark, setMark] = useState<Element | null>(null)
  const [tip, setTip] = useState(1), [says, setSays] = useState('')
  const [race, setRace] = useState(1), [racing, setRacing] = useState(false)
  // The header can be drawn again when a reader goes to another page.
  useEffect(() => {
    const find = () => setMark(document.querySelector('.rbl-brand-mark')); find()
    const watch = new MutationObserver(find); watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [])
  useEffect(() => { setRacing(fresh && hat === 'chamber') }, [fresh, hat])
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => { const wait = setTimeout(() => setSays(note ? said : ''), 150); return () => clearTimeout(wait) }, [note, said])
  const again = () => { if (racing) { setRacing(false); return } setTip(tip + 1); if (hat === 'chamber') { setRace(race + 1); setRacing(true) } }
  return (
    <>
      {mark && createPortal(<svg key={`${hat}${tip}`} className="hat" data-still={(!fresh && tip === 1) || undefined} viewBox="0 0 46 31" aria-hidden="true"><Shape /></svg>, mark)}
      {racing && (
        <div key={race} className="boats" style={above} aria-hidden="true">
          {FLAGS.map((flag, lane) => { const time = TIMES[(lane + race) % 3]; return <div key={flag} className="boat" onAnimationEnd={(e) => { if (e.target === e.currentTarget && time === 7) setRacing(false) }} style={{ '--time': `${time}s`, '--lane': lane } as CSSProperties}><Boat flag={flag} /></div> })}
        </div>
      )}
      {note && (
        <section ref={ref} className="fest-note" aria-label={title}>
          <p role="status"><strong>{title}</strong> {says}</p>
          <svg className="hat-still" viewBox="0 0 46 31" aria-hidden="true"><Shape /></svg>
          <p>{about}</p>
          <p><small>{group} has no part in this site.</small></p>
          <div>
            <button type="button" className="fest-down hat-again" onClick={again}>{racing ? 'Stop the race' : hat === 'chamber' ? 'Race again' : 'Tip it again'}</button>
            <button type="button" className="fest-down hat-off" onClick={onOff}>Take it off</button>
          </div>
          <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
        </section>
      )}
    </>
  )
}
