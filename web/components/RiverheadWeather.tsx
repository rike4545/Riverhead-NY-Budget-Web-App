'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronDown, Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Info, Moon, Sun, TriangleAlert, Wind } from 'lucide-react'
import { OWN_PAGE, askForAlerts, askForForecast, askForSeen, clock, moment, when, type Alert, type Day, type Hour } from '../lib/nws'
import LoadError from './LoadError'
import PlainCallout from './PlainCallout'

// What the National Weather Service says about Riverhead (app/weather/page.tsx), asked for when the page opens and every ten
// minutes while it stays open. Warnings come first. Each of the three answers stands alone, so one that doesn't come takes
// nothing else with it, and the page says which: it never says there are no warnings unless the Service has just said that.

const AGAIN = 10 * 60_000

/** The time, once a minute and when a reader comes back to the page. 0 in the built page, which knows nothing of the time. */
function useClock() {
  const [now, setNow] = useState(0)
  useEffect(() => {
    const tick = () => { if (!document.hidden) setNow(Date.now()) }
    tick()
    const timer = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return now
}

/** The latest answer to a question, when it came, and what went wrong if the last try did. */
function useNews<T>(ask: () => Promise<T>, now: number) {
  const [news, setNews] = useState<{ got?: T; at?: number; error?: unknown }>({}), asked = useRef(0)
  const again = useCallback(async () => {
    asked.current = Date.now()
    try { const got = await ask(); setNews({ got, at: Date.now() }) } catch (error) { setNews((was) => ({ ...was, error })) }
  }, [ask])
  useEffect(() => { if (now && now - asked.current >= AGAIN) again() }, [now, again])
  return { ...news, retry: () => { setNews((was) => ({ ...was, error: undefined })); again() } }
}

const OwnPage = ({ children = 'the Service’s own page for Riverhead' }: { children?: ReactNode }) => <a href={OWN_PAGE} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>{children}</a>
/** What stands in for an answer until there is one. */
const Missing = ({ error }: { error?: unknown }) => (error ? <p className="nws-note">This didn’t come. See <OwnPage />.</p> : <p className="nws-asking">Asking the National Weather Service…</p>)

/** A picture of the Service's words, which are always beside it. */
function Sign({ words, day = true, size = 20 }: { words: string; day?: boolean; size?: number }) {
  const has = (kinds: RegExp) => kinds.test(words), Icon = has(/thunder/i) ? CloudLightning : has(/snow|sleet|ice|freezing|flurries/i) ? CloudSnow : has(/rain|shower|drizzle/i) ? CloudRain : has(/fog|haze|smoke/i) ? CloudFog
    : has(/partly|mostly (sunny|clear)/i) ? (day ? CloudSun : CloudMoon) : has(/sunny|clear|fair/i) ? (day ? Sun : Moon) : has(/wind|breezy|blustery/i) ? Wind : Cloud
  return <Icon aria-hidden="true" className="nws-sign" size={size} strokeWidth={1.75} />
}

// ── Warnings ──────────────────────────────────────────────────────────────────
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const small = (s: string) => s[0].toLowerCase() + s.slice(1)
const named = (a: Alert, now: number) => `${/^[aeiou]/i.test(a.event) ? 'an' : 'a'} ${small(a.event)} ${small(when(a, now))}`
const list = (all: string[]) => (all.length < 3 ? all.join(' and ') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)

/** "Three alerts are in effect for Riverhead: a high wind warning until midnight tonight, …" */
function inWords(all: Alert[], now: number) {
  if (!all.length) return 'No warnings, watches or advisories are in effect for Riverhead'
  return `${NUMBERS[all.length] ?? all.length} ${all.length > 1 ? 'alerts are' : 'alert is'} in effect for Riverhead: ${list(all.map((a) => named(a, now)))}`
}

const Mark = ({ kind }: { kind: Alert['kind'] }) => (kind === 'warning' ? <TriangleAlert aria-hidden="true" size={18} /> : <Info aria-hidden="true" size={18} />)

/** Those on land, each with what it is, what it could do and what to do about it. */
function Ashore({ all, now }: { all: Alert[]; now: number }) {
  return (
    <ul className="nws-alerts">
      {all.map((a) => (
        <li key={a.id} data-kind={a.kind}>
          <h3><Mark kind={a.kind} /> {a.event}</h3>
          <p className="nws-when">{when(a, now)}</p>
          <p>{a.what}</p>
          {a.harm && <p>{a.harm}</p>}
          {a.todo && <p><strong>What to do:</strong> {a.todo}</p>}
          <details>
            <summary>All of what the Service says <ChevronDown aria-hidden="true" size={15} strokeWidth={2.25} /></summary>
            {a.full.map((t, i) => <p key={i}>{t}</p>)}
          </details>
        </li>
      ))}
    </ul>
  )
}
/** Those for the Sound and the bays, a line each: they are for people on boats. */
function Afloat({ all, now }: { all: Alert[]; now: number }) {
  return (
    <ul className="nws-alerts" data-lines>
      {all.map((a) => (
        <li key={a.id} data-kind={a.kind}>
          <details>
            <summary><Mark kind={a.kind} /> <span><strong>{a.event} on {list(a.waters)}</strong> {when(a, now)}</span> <ChevronDown aria-hidden="true" size={15} strokeWidth={2.25} /></summary>
            {[...a.full, ...(a.todo ? [a.todo] : [])].map((t, i) => <p key={i}>{t}</p>)}
          </details>
        </li>
      ))}
    </ul>
  )
}

// ── The hours and the days ────────────────────────────────────────────────────
/** A table with an hour to a row, which a wide screen turns on its side (site.css). The roles keep it a table to a screen reader when it is. */
function Hours({ hours }: { hours: Hour[] }) {
  return (
    <table role="table" className="nws-hours">
      <caption className="rbl-sr-only">The forecast for each of the next twelve hours</caption>
      <thead role="rowgroup"><tr role="row">{['Hour', 'Sky', 'Temp.', 'Rain or snow', 'Wind'].map((name) => <th key={name} role="columnheader" scope="col">{name}</th>)}</tr></thead>
      <tbody role="rowgroup">
        {hours.map((h) => (
          <tr key={h.at} role="row">
            <th role="rowheader" scope="row">{clock(h.at).replace(/^./, (c) => c.toUpperCase())}</th>
            <td role="cell"><Sign words={h.words} day={h.day} /> {h.words}</td>
            <td role="cell">{h.degrees}°</td>
            <td role="cell">{h.chance}%</td>
            <td role="cell">{h.wind}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** "Partly sunny, then light rain at night", or once when they are the same. */
const dayAndNight = ({ day, night }: Day) => (!day || !night || day.words === night.words ? (day ?? night)!.words : `${day.words}, then ${small(night.words)} at night`)

function Week({ days }: { days: Day[] }) {
  const all = days.flatMap(({ day, night }) => [day, night].flatMap((half) => (half ? [half.degrees] : []))), low = Math.min(...all), span = Math.max(...all) - low || 1
  return (
    <div className="nws-week">
      {days.map(({ name, day, night }) => {
        const range = [day, night].flatMap((half) => (half ? [half.degrees] : [])), [cold, hot] = [Math.min(...range), Math.max(...range)]
        return (
          <details key={name}>
            <summary>
              <h3>{name}</h3>
              <span className="nws-words"><Sign words={(day ?? night)!.words} day={!!day} /> {dayAndNight({ name, day, night })}</span>
              <span className="nws-chance">{Math.max(day?.chance ?? 0, night?.chance ?? 0)}%<span className="rbl-sr-only"> chance of rain or snow</span></span>
              <span className="nws-degrees">
                <span>{night ? <><span className="rbl-sr-only">Low </span>{night.degrees}°</> : ''}</span>
                <i aria-hidden="true"><b style={{ '--from': (cold - low) / span, '--to': (hot - low) / span } as CSSProperties} /></i>
                <span>{day ? <><span className="rbl-sr-only">High </span>{day.degrees}°</> : ''}</span>
              </span>
              <ChevronDown aria-hidden="true" size={18} strokeWidth={2.25} />
            </summary>
            {[day, night].map((half) => half && <p key={half.name}><strong>{half.name}:</strong> {half.says}</p>)}
          </details>
        )
      })}
    </div>
  )
}

export default function RiverheadWeather({ children }: { children: ReactNode }) {
  const now = useClock(), alerts = useNews(askForAlerts, now), seen = useNews(askForSeen, now), forecast = useNews(askForForecast, now)
  const live = alerts.got?.filter((a) => a.until > now), ashore = live?.filter((a) => !a.waters.length), afloat = live?.filter((a) => a.waters.length), here = seen.got && seen.got.here, nearby = seen.got?.nearby
  const failed = ([['the warnings', alerts], ['the weather now', seen], ['the forecast', forecast]] as const).filter(([, news]) => news.error)
  return (
    <>
      <PlainCallout
        tips={[
          { label: 'Warning', text: 'it is happening or about to. Take action.' },
          { label: 'Watch', text: 'it could happen. Be prepared.' },
          { label: 'Advisory', text: 'it is likely, and may be a nuisance. Be aware.' },
        ]}
      >
        <div role="status">
          {ashore && (ashore.length > 0 || !alerts.error) ? <><strong>{inWords(ashore, now)}.</strong> From the National Weather Service at {clock(alerts.at!)}{alerts.error ? ', the last time it answered' : ''}.</>
            : alerts.error ? <><strong>We couldn’t check for warnings just now, so there may be some in effect.</strong> {ashore && `There were none at ${clock(alerts.at!)}. `}See <OwnPage />.</>
              : 'This page asks the National Weather Service for Riverhead’s warnings, conditions and forecast when you open it.'}
        </div>
        <noscript>It needs JavaScript, which is off in your browser. <OwnPage>The Service’s own page for Riverhead</OwnPage> does not.</noscript>
      </PlainCallout>

      {failed.length > 0 && (
        <LoadError
          what={`We couldn’t get ${list(failed.map(([what]) => what))}.`}
          still={failed.some(([, news]) => news.got !== undefined) ? 'What this page shows of that is from the last time it answered.' : failed.length < 3 ? 'The rest of this page doesn’t depend on it.' : 'This page fills in when it answers.'}
          error={failed[0][1].error}
          onRetry={() => failed.forEach(([, news]) => news.retry())}
        />
      )}
      {ashore && ashore.length > 0 && <Ashore all={ashore} now={now} />}

      <section className="nws-card" aria-labelledby="now">
        <h2 id="now">Now</h2>
        {here ? (
          <>
            <div className="nws-now">
              <p><Sign words={here.words} size={44} /> <span>{here.degrees}°F</span></p>
              <p>{here.words}</p>
              <dl>
                {([['Feels like', here.feels === null ? null : `${here.feels}°F`], ['Wind', here.wind], ['Humidity', here.humidity === null ? null : `${here.humidity}%`], ['Visibility', here.miles === null ? null : `${here.miles} ${here.miles === 1 ? 'mile' : 'miles'}`]] as const).map(([name, value]) => value && <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
              </dl>
            </div>
            <p className="nws-note">Seen at {here.station}, {here.away} from downtown, at {clock(here.at)}.</p>
            {nearby && <p className="nws-nearby"><Sign words={nearby.words} /> <span><strong>{nearby.words}</strong> at {nearby.station}, {nearby.away} from downtown, at {clock(nearby.at)}.</span></p>}
          </>
        ) : here === null ? <p className="nws-note">Neither of the two closest airports has sent a report in the last two and a half hours.</p> : <Missing error={seen.error} />}
      </section>

      <section className="nws-card" aria-labelledby="hours">
        <h2 id="hours">The next twelve hours</h2>
        {forecast.got ? <Hours hours={forecast.got.hours} /> : <Missing error={forecast.error} />}
      </section>

      <section className="nws-card" aria-labelledby="week">
        <h2 id="week">The week ahead</h2>
        {forecast.got ? (
          <>
            <Week days={forecast.got.days} />
            <p className="nws-note">Open a day for the Service’s own words. The percentage is the chance of rain or snow. The Service last changed this forecast at {moment(forecast.got.updated, now).replace('tonight', 'today')}.</p>
          </>
        ) : <Missing error={forecast.error} />}
      </section>

      <div className="nws-pair">
        <section className="nws-card" aria-labelledby="water">
          <h2 id="water">On the water</h2>
          {afloat?.length ? <Afloat all={afloat} now={now} /> : afloat && !alerts.error ? <p>Nothing is in effect for Long Island Sound or Peconic Bay.</p> : <Missing error={alerts.error} />}
          <p className="nws-note">The Service gives winds on the water in knots (kt). One is about 1.15 miles an hour.</p>
          <ul className="nws-links">
            <li><a href="https://forecast.weather.gov/shmrn.php?mz=anz331">Forecast for Long Island Sound</a></li>
            <li><a href="https://forecast.weather.gov/shmrn.php?mz=anz340">Forecast for Peconic and Gardiners Bays</a></li>
          </ul>
        </section>
        {children}
      </div>
    </>
  )
}
