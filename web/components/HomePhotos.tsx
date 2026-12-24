'use client'

import { useState } from 'react'
import { ChevronRight, ImageOff, Image as ImageIcon } from 'lucide-react'
import { photosOn, showPhotos } from '../lib/display'
import { PHOTOS } from '../lib/riverhead-photos'
import { base } from '../lib/site-menu'

// Real places in Riverhead behind the top of the home page, a different one each day. Which one, and whether they are
// on, are attributes on <html> that app/layout.tsx sets before the first paint, and site.css shows the one that matches.
// The others are lazy images with no box, so a browser never fetches them, and none is fetched when they are off.

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })

export function HomePhotos() {
  return (
    <div className="home-photos" aria-hidden="true">
      {PHOTOS.map((p) => (
        <picture key={p.file}>
          <source media="(max-width: 899px)" srcSet={`${base}/photos/${p.file}-phone.webp`} width={900} height={1500} />
          <img src={`${base}/photos/${p.file}.webp`} width={2000} height={920} alt="" loading="lazy" decoding="async" />
        </picture>
      ))}
    </div>
  )
}

/** What the photo shows and who took it, with the buttons for the next one and for turning them off. site.css shows the caption and the label that fit, so they are right before any script has run. */
export function HomePhotoCredit() {
  const [said, setSaid] = useState('')
  const next = () => {
    const html = document.documentElement, n = (Number(html.getAttribute('data-photo')) + 1) % PHOTOS.length
    html.setAttribute('data-photo', String(n))
    setSaid(`Now showing: ${PHOTOS[n].place}.`)
  }
  const toggle = () => { showPhotos(!photosOn()); setSaid(photosOn() ? 'The photos are on.' : 'The photos are off.') }
  return (
    <div className="home-credit">
      <ul className="home-captions">
        {PHOTOS.map((p) => <li key={p.file}>{p.place}. <a href={p.source}>{p.by}</a>, {day(p.taken)}.</li>)}
      </ul>
      <button type="button" className="home-next" onClick={next}>Next photo<ChevronRight aria-hidden="true" size={16} /></button>
      <button type="button" onClick={toggle}>
        <span className="home-when-on"><ImageOff aria-hidden="true" size={16} />Turn photos off</span>
        <span className="home-when-off"><ImageIcon aria-hidden="true" size={16} />Show photos of Riverhead</span>
      </button>
      <span role="status" className="rbl-sr-only">{said}</span>
    </div>
  )
}
