// When the sun rises and sets in Riverhead. The Automatic appearance turns dark by it (lib/display.ts), and Jewish holidays
// begin and end by it (lib/holidays.ts). scripts/verify-sun.mjs checks it against the U.S. Naval Observatory's table.

const DAY = 86_400_000

/**
 * Sunrise and sunset for the day a moment falls in, from one midnight by the sun to the next. This is the standard sunrise
 * equation, good to two minutes. app/layout.tsx puts the function in every page's first script as text, so it can use nothing
 * from outside itself.
 */
export function sunTimes(t: number): [rise: number, set: number] {
  const rad = Math.PI / 180, { sin, cos } = Math
  const latitude = 40.917 * rad, west = 72.662 / 360 // Riverhead; the second is its part of a turn west of Greenwich
  const day = Math.round(t / 864e5 - 10957.5 - west) + west // the nearest midday, in days from noon on January 1, 2000
  const orbit = (357.5291 + 0.98560028 * day) * rad // how far around the sun the earth has come
  const sun = orbit + (282.9372 + 1.9148 * sin(orbit) + 0.02 * sin(2 * orbit) + 0.0003 * sin(3 * orbit)) * rad // where that puts the sun
  const tilt = Math.asin(sin(sun) * sin(23.4397 * rad)) // and how far north or south
  const half = Math.acos((sin(-0.833 * rad) - sin(latitude) * sin(tilt)) / (cos(latitude) * cos(tilt))) / rad / 360 // half the daylight, in days
  const midday = 10957.5 + day + 0.0053 * sin(orbit) - 0.0069 * sin(2 * sun)
  return [(midday - half) * 864e5, (midday + half) * 864e5]
}

/** The next sunrise or sunset after a moment. */
export const nextSun = (t: number) => [...sunTimes(t), sunTimes(t + DAY)[0]].find((x) => x > t)!

/**
 * Whether the page should be dark. A reader's own choice comes first, then a device that is set to dark, then the sun. The
 * iPhone app shows these pages in its own web view, which matches the app around it and never the sun: every real browser on
 * Apple's engine names Safari, and a web view does not. This is in the first script too, so `sun` is handed to it.
 */
export function isDark(choice: string | null, t: number, sun: typeof sunTimes): boolean {
  if (choice === 'light' || choice === 'dark') return choice === 'dark'
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) return true
  if (/AppleWebKit/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent)) return false
  const [rise, set] = sun(t)
  return t < rise || t >= set
}
