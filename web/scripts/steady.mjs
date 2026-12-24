// Keeps a browser check the same at any hour and on any day. The site turns dark at sunset (lib/sun.ts) and decorates itself
// on a holiday (components/Festive.tsx), so a check run at night or at Christmas would otherwise see a different page.
// appearance-checks.mjs and holiday-checks.mjs test those two themselves.

/** Midday in Riverhead, with the decorations off. By day the site is dark only on a device that is, which a check can set. */
export async function steady(context) {
  await context.clock.setFixedTime(new Date(`${new Date().toISOString().slice(0, 10)}T17:00:00Z`))
  await context.addInitScript(() => { try { if (!localStorage.getItem('rbl-decorations')) localStorage.setItem('rbl-decorations', 'off') } catch { /* a page with no storage */ } })
}
