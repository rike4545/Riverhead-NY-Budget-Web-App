'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useNoteHeight } from '../lib/note-height'

// The Big Duck: type /duck in a search box (components/Festive.tsx). A duck walks along the foot of the window and leaves an
// egg, so there is at least one real Easter egg here. It is gone in under eight seconds, takes no clicks, and doesn't walk
// at all under reduced motion: the duck is in the note either way.
//
// The facts are from the MTA's article on it, read December 30, 2026. Sources give different years for its move to
// Flanders, so the note gives none.

function Duck({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 132 118" aria-hidden="true">
      <g fill="#f09a35" stroke="#b86a14" strokeWidth="1.6" strokeLinejoin="round">
        <path className="duck-foot" d="M50 94L48 108L38 114H60L56 108L57 94Z" /><path className="duck-foot" d="M70 94L69 108L60 114H82L77 108L77 94Z" />
      </g>
      <path d="M8 46C14 50 21 51 27 50C36 46 50 47 62 51C70 53 78 50 78 42C72 36 69 28 71 20C74 9 85 4 95 6C106 8 113 17 112 28C111 37 105 42 102 48C110 60 108 82 92 93C76 103 44 103 27 92C12 82 6 64 8 46Z" fill="#fff" stroke="#8fa0ae" strokeWidth="2" strokeLinejoin="round" />
      <path d="M34 64C48 58 68 60 80 72C70 85 48 88 36 80C31 76 30 69 34 64Z" fill="#eef2f5" stroke="#8fa0ae" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M52 78C60 79 68 77 74 72" fill="none" stroke="#8fa0ae" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M110 20C119 18 128 22 129 27C124 32 115 33 109 31Z" fill="#f09a35" stroke="#b86a14" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M111 26C117 27 123 27 128 27" fill="none" stroke="#b86a14" strokeWidth="1.3" />
      <circle cx="97" cy="19" r="4.2" fill="#c2352b" stroke="#6d1d17" strokeWidth="1.2" /><circle cx="98.4" cy="17.6" r="1.2" fill="#fff" />
    </svg>
  )
}

const STORY = 'https://away.mta.info/articles/long-islands-big-duck-new-york-roadside-attraction/'
export default function BigDuck({ onClose }: { onClose: () => void }) {
  const [walk, setWalk] = useState(1), [walks, setWalks] = useState(1)
  const [said, setSaid] = useState(''), { ref, above } = useNoteHeight()
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => { const wait = setTimeout(() => setSaid('A Riverhead duck farmer had it built in 1931.'), 150); return () => clearTimeout(wait) }, [])
  return (
    <>
      {walk > 0 && (
        <div key={walk} className="duck" style={above} aria-hidden="true">
          <i className="duck-egg" />
          <div className="duck-path" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setWalk(0) }}><Duck /></div>
        </div>
      )}
      <section ref={ref} className="fest-note" aria-label="The Big Duck">
        <p role="status"><strong>The Big Duck</strong> {said}</p>
        <Duck className="duck-still" />
        <p>It is 20 feet tall, and its eyes are tail lights from a Ford Model T. Later it moved from Riverhead to Flanders, where it stands today: <a href={STORY}>the MTA tells its story</a>.</p>
        <div><button type="button" className="fest-down duck-again" onClick={() => { setWalk(walk ? 0 : walks + 1); if (!walk) setWalks(walks + 1) }}>{walk ? 'Stop the duck' : 'Another egg'}</button></div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
