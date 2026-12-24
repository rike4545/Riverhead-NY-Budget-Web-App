// Keeps a browser check the same at any hour, on any day and in any weather. The site turns dark at sunset (lib/sun.ts),
// decorates itself on a holiday (components/Festive.tsx) and draws Riverhead's weather (components/Weather.tsx), so a check
// would otherwise see a different page each time. appearance-checks.mjs, holiday-checks.mjs and weather-checks.mjs test those.
import { weatherService } from './weather-service.mjs'

/** No decorations and no weather, unless a check has already said otherwise. Nothing is asked of the Weather Service. */
export const plain = (context, but = '') => context.addInitScript((but) => { for (const what of ['rbl-decorations', 'rbl-weather']) try { if (what !== but && !localStorage.getItem(what)) localStorage.setItem(what, 'off') } catch { /* a page with no storage */ } }, but)
/** The same, at midday in Riverhead, with the storm of December 24, 2026 on the weather page. By day the site is dark only on a device that is, which a check can set. */
export async function steady(context) {
  const noon = new Date(`${new Date().toISOString().slice(0, 10)}T17:00:00Z`)
  await context.clock.setFixedTime(noon)
  await plain(context); await weatherService(context, noon.getTime())
}
