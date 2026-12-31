---
name: riverhead-new-page
description: "Use when adding a new page or view to the website."
category: site-pages
---
# Adding a page (and keeping the apps in step)

1. Hand-curated data in `web/public/data/<page>.json`, a typed loader in `web/lib/<page>.ts`,
   and `web/app/<page>/page.tsx` built from PageShell, PlainCallout and flat cards.
2. `web/scripts/verify-<page>.mjs`: quotes checked against `etl/data/meetings/*.txt`, link domains,
   no emails or tax-map numbers, and the built `out/<page>/index.html` shows the content.
   Add it to `verify:output` in package.json. Plant one error to prove it fails.
3. Menu: add to the section of GROUPS in `web/lib/site-menu.ts` where a newcomer would look (a section holds at most five; `verify-menu.mjs` checks). That also gives the page its topic's
   colour, its header button and its place in the topic's last list, so the page itself names no topic; list it in `web/lib/site-pages.ts`
   (verify-search requires it, and the sitemap is made from it); update the README page and search counts. Put it first in
   `NEW_PAGES` in the same file, with its menu label, one line on what it is about (90 characters at
   most) and the date its page.tsx was added, so the
   home page's "New on this site" names it (verify-home checks the list).
4. Apps, in PRs merged after the website PR:
   - Android: a WebParityRoute in WebParityScreen.kt; check with
     `node <android repo>/scripts/verify-web-parity.mjs <web repo>/web/lib/site-menu.ts`.
   - iOS: an entry in BudgetLiveParityView.swift and the routeCount in BudgetLiveParityTests.swift.
