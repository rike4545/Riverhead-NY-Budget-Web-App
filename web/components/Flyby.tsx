'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

// The Tomcat flyby: type /tomcat in a search box (components/Festive.tsx). An F-14 crosses the page and sweeps its wings
// back as it speeds up, the way the real one did, and a note says where to see one in Riverhead. It is over in under
// four seconds, takes no clicks, and does not fly at all under reduced motion: the plane is in the note either way.
//
// The facts, read December 23, 2026: the first flight, from This Day in Aviation and The Aviationist; the park and the
// plant, from I Love NY, the State's tourism site; the loan, from RiverheadLOCAL. The park's old address,
// grummanpark.org, now belongs to a gambling site, so nothing here links it.

/** The F-14 from above, nose to the right, ten units to a metre: 19.1 m long, and each wing on its own pivot 2.7 m from the middle. */
function Tomcat({ className }: { className?: string }) {
  const side = (y: 1 | -1) => (
    <g transform={`scale(1 ${y})`}>
      <g className="fly-wing"><path d="M13 5L-19-68Q-21-72-26-71.4L-33-70.4L-27 9Z" transform="translate(-4 -27)" fill="#a9b6c2" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" /></g>
      <path d="M-60-20L-78-50Q-80-52-84-51.4L-92-50L-90-20Z" fill="#a9b6c2" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M36-8L2-29Q-4-32-10-31L-34-26L-34-8Z" fill="#b9c4ce" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
      <path className="fly-burn" d="M-92-19.4L-124-14L-92-8.6Z" fill="#f5a54a" />
      <path d="M26-21H-84L-94-18.6V-9.4L-84-7H26Z" fill="#c5cfd8" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-52-15L-78-20.5L-88-20L-80-15Z" fill="#33485c" />
    </g>
  )
  return (
    <svg className={className} viewBox="-128 -102 228 204" aria-hidden="true">
      {side(1)}{side(-1)}
      <path d="M96 0C84-5 72-7.6 58-8.4C40-9.4 20-9-84-6.4V6.4C20 9 40 9.4 58 8.4C72 7.6 84 5 96 0Z" fill="#d3dbe2" stroke="#5d6e7e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M96 0C88-3.4 81-5.4 74-6.6V6.6C81 5.4 88 3.4 96 0Z" fill="#7e8d9b" />
      <path d="M66 0C62-5.4 48-6.6 30-4.2C26-3.4 24-1.6 24 0S26 3.4 30 4.2C48 6.6 62 5.4 66 0Z" fill="#23384c" /><path d="M47-5.6V5.6" stroke="#8fa0b0" strokeWidth="1.6" />
    </svg>
  )
}

const PARK = 'https://www.iloveny.com/listing/grumman-memorial-park/11731/'
const PLANES = 'https://riverheadlocal.com/2023/06/28/riverhead-town-to-refurbish-navy-airplanes-at-grumman-memorial-park/'
export default function Flyby({ onClose }: { onClose: () => void }) {
  const [pass, setPass] = useState(1)
  const [said, setSaid] = useState('')
  const [flying, setFlying] = useState(true)
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => { const wait = setTimeout(() => setSaid('Grumman finished and tested the F-14 at Calverton. It first flew from there on December 21, 1970.'), 150); return () => clearTimeout(wait) }, [])
  return (
    <>
      {flying && <div key={pass} className="fly" aria-hidden="true"><div className="fly-path" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setFlying(false) }}><i /><Tomcat /></div></div>}
      <section className="fest-note" aria-label="F-14 Tomcat">
        <p role="status"><strong>F-14 Tomcat</strong> {said}</p>
        <Tomcat className="fly-still" />
        <p>One stands beside an A-6 Intruder at <a href={PARK}>Grumman Memorial Park</a>, on Route 25 in Calverton. Both are <a href={PLANES}>on loan to the Town</a> from the National Naval Aviation Museum.</p>
        <div><button type="button" className="fest-down fly-again" onClick={() => { setPass(pass + 1); setFlying(true) }}>Fly it again</button></div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
