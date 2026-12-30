import { Fragment } from 'react'
import { Search } from 'lucide-react'
import farmland from '../public/data/geo/riverhead-farmland-shape.json'
import { base } from '../lib/site-menu'
import { HomePhotoCredit, HomePhotos } from './HomePhotos'
import { TOWN_VIEWBOX, townOutline } from './TownShape'
import WeatherLink from './WeatherLink'

// The home page's banner: what the site is, a search, and the Town itself. The
// map is the County's own outline and preserved farmland, drawn by
// etl/build_town_shape.py; the caption says what the green is and links to the
// page about it. The search is a plain form, so it works without scripts. Behind it
// all is a photo of somewhere in the Town, which a reader can turn off.
const TRY = ['overtime', 'Town Square', 'fund balance', 'paving']

export default function HomeHero() {
  return (
    <header className="home-hero">
      <HomePhotos />
      <div className="rbl-wrap">
        <div className="home-hero-text">
          <h1 id="home-title">The Riverhead, NY budget, from the Town’s own records</h1>
          <p>See where Town revenue comes from, what the budget pays for, how employee pay is reported, and what the Town Board approves. Every important figure links back to its source.</p>
          <form role="search" action={`${base}/search/`} className="home-search">
            <Search aria-hidden="true" size={20} />
            <input type="search" name="q" aria-label="Search the records" placeholder="Budget, pay or votes" autoComplete="off" enterKeyHint="search" />
            <button type="submit" aria-label="Search the records">Search</button>
          </form>
          <p className="home-tries">Try {TRY.map((q, i) => <Fragment key={q}>{i > 0 && ' '}<span><a href={`${base}/search/?q=${encodeURIComponent(q)}`}>{q}</a>{i < TRY.length - 1 && ','}</span></Fragment>)}</p>
        </div>
        <figure className="home-map">
          <div className="home-map-sky">{/* Riverhead's weather goes over the map (components/Weather.tsx). */}
            <svg viewBox={TOWN_VIEWBOX} role="img" aria-label="Map of the Town of Riverhead with its preserved farmland in green, most of it in the center and east of the Town">
              <path className="home-map-land" d={townOutline} />
              <path className="home-map-farms" d={farmland.path} />
              <path className="home-map-edge" d={townOutline} />
            </svg>
          </div>
          <figcaption><WeatherLink /> The Town of Riverhead, from County maps. <a href={`${base}/preserved-land/`}>The green is preserved farmland →</a></figcaption>
        </figure>
        <HomePhotoCredit />
      </div>
    </header>
  )
}
