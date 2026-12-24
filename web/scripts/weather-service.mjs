// The National Weather Service's own answers for Riverhead in the storm of December 24, 2026, as they stood at 8:57 that
// morning (weather-service-2026-12-24.json, from api.weather.gov, trimmed to the parts the site reads). The checks play them
// back, so they read what the Service really writes, ask it for nothing, and don't depend on the weather.
import { readFileSync } from 'node:fs'

const STORM = readFileSync(new URL('./weather-service-2026-12-24.json', import.meta.url), 'utf8')
export const STORM_AT = Date.parse('2026-12-24T08:57:00-05:00')

/** The answers, by name: alerts, reports, point, week and hours. Given another time, as if the storm were then. */
export const storm = (now = STORM_AT) => JSON.parse(STORM.replace(/\d{4}-\d\d-\d\dT[\d:]+(?:[+-]\d\d:\d\d|Z)/g, (t) => new Date(Date.parse(t) + now - STORM_AT).toISOString()))

/** Answers for the Weather Service in a browser. `say` changes an answer by name, now or later; null is one that fails. Returns the names of what was asked for. */
export async function weatherService(context, now = STORM_AT, say = {}) {
  const asked = [], answers = storm(now)
  await context.route(/api\.weather\.gov/, (route) => {
    const url = route.request().url(), name = url.includes('/alerts/') ? 'alerts' : url.includes('/observations') ? 'reports' : url.includes('/points/') ? 'point' : url.includes('/hourly') ? 'hours' : 'week'
    asked.push(name)
    const station = name === 'reports' ? url.match(/stations\/(\w+)/)[1] : '', answer = say[station] !== undefined ? say[station] : say[name] !== undefined ? say[name] : answers[name]
    return route.fulfill({ status: answer ? 200 : 503, contentType: 'application/geo+json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(answer ?? {}) })
  })
  return asked
}
