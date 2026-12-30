import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import localFont from 'next/font/local'
import './site.css'
import Festive from '../components/Festive'
import InflationNotes from '../components/InflationNotes'
import ScrollRegions from '../components/ScrollRegions'
import Weather from '../components/Weather'
import { inAppleApp } from '../lib/display'
import { PHOTOS } from '../lib/riverhead-photos'
import { isDark, sunTimes } from '../lib/sun'

// Source Sans 3, self-hosted: the Latin subset of the variable font, upright and
// italic (SIL Open Font License, app/fonts/OFL.txt). Its figures are tabular by
// default, so columns of numbers line up. next/font preloads it and sizes the
// fallback to its metrics, so the page does not jump when it arrives.
const sourceSans = localFont({
  src: [
    { path: './fonts/source-sans-3-latin-wght-normal.woff2', weight: '200 900', style: 'normal' },
    { path: './fonts/source-sans-3-latin-wght-italic.woff2', weight: '200 900', style: 'italic' },
  ],
  variable: '--rbl-font-sans',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://rike4545.github.io/Riverhead-NY-Budget-Web-App'),
  title: {
    // "NY" sets it apart from the Riverheads in England and New Zealand wherever the title stands alone, as in a search.
    default: 'Riverhead, NY Budget Live: the Town’s budget, payroll & votes explained',
    template: '%s: Riverhead, NY Budget Live',
  },
  description:
    'An independent, plain-English explorer of the finances of the Town of Riverhead, New York: budgets down to every line item, employee payroll and overtime, Board-authorized salaries and raises, Town Board votes, and 20 years of fiscal history, all sourced from official documents.',
  openGraph: {
    title: 'Riverhead, NY Budget Live',
    description:
      'Where the Town of Riverhead, New York’s money comes from and where it goes: budgets, payroll, salaries, and Town Board votes in plain English.',
    type: 'website',
  },
}

const LIGHT_TOKENS = `
  --rbl-bg:#f0f4f7;
  --rbl-page:#f0f4f7;
  --rbl-surface:#ffffff;
  --rbl-surface-2:#f8fafc;
  --rbl-surface-3:#f1f5f9;
  --rbl-border:#d8e0e7;
  --rbl-border-subtle:#e2e8f0;
  --rbl-border-strong:#cbd5e1;
  --rbl-track:#e2e8f0;
  --rbl-track-strong:#cbd5e1;
  --rbl-text:#1f2933;
  --rbl-text-strong:#334155;
  --rbl-text-body:#475569;
  --rbl-text-sub:#44576a;
  --rbl-text-muted:#5f6e83;
  --rbl-text-faint:#627181;
  --rbl-title:#1d405d;
  --rbl-accent:#4a7297;
  --rbl-accent-border:#4a7297;
  --rbl-link:#2563eb;
  --rbl-badge:#8a6317;
  --rbl-gold:#c99a2e;
  --rbl-gold-border:#c99a2e;
  --rbl-header-a:#1d405d;
  --rbl-header-b:#365f81;
  --rbl-page-accent:#4a7297;
  --rbl-shadow:rgba(31,74,105,.08);
  --rbl-fill-brand:#1d405d;
  --rbl-fill-accent:#4a7297;
  --rbl-fill-gold:#c99a2e;
  --rbl-fill-danger:#b91c1c;
  --rbl-fill-success:#15803d;
  --rbl-on-fill:#ffffff;
  --rbl-primary:#1d405d;
  --rbl-primary-hover:#163349;
  --rbl-fill-warn:#b45309;
  --rbl-danger:#b91c1c;
  --rbl-danger-strong:#991b1b;
  --rbl-danger-bg:#fef2f2;
  --rbl-danger-border:#fecaca;
  --rbl-success:#15803d;
  --rbl-success-strong:#166534;
  --rbl-success-bg:#f0fdf4;
  --rbl-success-border:#bbf7d0;
  --rbl-warn:#b45309;
  --rbl-warn-strong:#78350f;
  --rbl-warn-bg:#fff8e6;
  --rbl-warn-border:#d8b45a;
  --rbl-info-text:#1f3a52;
  --rbl-info-bg:#eef6ff;
  --rbl-info-border:#bcd9f5;
  --rbl-sky-bg:#f0f9ff;
  --rbl-sky-border:#bae6fd;
  --rbl-violet:#7c3aed;
  --rbl-violet-strong:#5b21b6;
  --rbl-violet-bg:#f5f3ff;
  --rbl-violet-border:#ddd6fe;
  --rbl-teal:#0f766e;
  --rbl-teal-strong:#115e59;
  --rbl-teal-bg:#f0fdfa;
  --rbl-teal-border:#99f6e4;
  --rbl-note-bg:#fff8e6;
  --rbl-note-border:#d8b45a;
  --rbl-note-text:#5f430d;
  --rbl-note-sub:#8a6a1f;
  --rbl-series-blue:#2E6FB7;
  --rbl-series-indigo:#8158CC;
  --rbl-series-gold:#B98416;
  --rbl-series-teal:#109184;
  --rbl-series-violet:#C2508F;
  --rbl-series-slate:#64748b;
  --rbl-map-dem-1:#d6e4f5;
  --rbl-map-dem-2:#9cc0e8;
  --rbl-map-dem-3:#4f8bcb;
  --rbl-map-dem-4:#1d4f8c;
  --rbl-map-rep-1:#f7d9d6;
  --rbl-map-rep-2:#eba39b;
  --rbl-map-rep-3:#d4574b;
  --rbl-map-rep-4:#8e2219;
  --rbl-map-other-1:#f6e7c1;
  --rbl-map-other-2:#e6c36f;
  --rbl-map-other-3:#c4912a;
  --rbl-map-other-4:#7d5a10;
  --rbl-map-seq-1:#e0f2ef;
  --rbl-map-seq-2:#a8ddd5;
  --rbl-map-seq-3:#5fbfb2;
  --rbl-map-seq-4:#187a6e;
  --rbl-map-seq-5:#0d5c53;
  --rbl-on-map-seq-3:#334155;
  --rbl-map-neutral:#e5e7eb;
  --rbl-map-edge:#ffffff;
  --rbl-logo-bg:#ffffff;
  --rbl-logo-fg:#1d405d;
  --rbl-on-gold:#3b2c05;
  --rbl-cta-bg:#38bdf8;
  --rbl-cta-fg:#08263c;
  --rbl-on-series:#ffffff;
  --rbl-focus:#2563eb;
  --rbl-field-edge:#748599;
  --rbl-focus-on-dark:#38bdf8;
  --rbl-selection:#cfe8fb;
  --rbl-selection-text:#102f49;
  --rbl-mark:#fde68a;
  --rbl-scrollbar:#a9b8c7;
  --tc-red:#b91c1c;
  --tc-green:#15803d;
  color-scheme:light;
`

const DARK_TOKENS = `
  --rbl-bg:#101923;--rbl-page:#0c141d;--rbl-surface:#172331;--rbl-surface-2:#1c2a39;--rbl-surface-3:#243446;
  --rbl-border:#35485b;--rbl-border-subtle:#2b3b4b;--rbl-border-strong:#496075;--rbl-track:#35485b;--rbl-track-strong:#52677b;
  --rbl-text:#e6edf4;--rbl-text-strong:#d8e3ed;--rbl-text-body:#c2cfdb;--rbl-text-sub:#b4c3d1;--rbl-text-muted:#9aabba;--rbl-text-faint:#8799aa;
  --rbl-title:#d8e9f6;--rbl-accent:#8db6d6;--rbl-accent-border:#709cbe;--rbl-link:#8abaff;--rbl-badge:#f0c978;--rbl-gold:#d7ad54;--rbl-gold-border:#c69b43;
  --rbl-header-a:#102b42;--rbl-header-b:#1b405d;--rbl-page-accent:#83acd0;--rbl-shadow:rgba(0,0,0,.28);
  --rbl-fill-brand:#102b42;--rbl-fill-accent:#47799f;--rbl-fill-gold:#a8833a;--rbl-fill-danger:#f87171;--rbl-fill-success:#4ade80;--rbl-fill-warn:#fbbf24;--rbl-on-fill:#102b42;
  --rbl-primary:#8db6d6;--rbl-primary-hover:#a9cbe5;
  --rbl-danger:#fca5a5;--rbl-danger-strong:#fecaca;--rbl-danger-bg:#3a2025;--rbl-danger-border:#71343d;
  --rbl-success:#86efac;--rbl-success-strong:#bbf7d0;--rbl-success-bg:#18352b;--rbl-success-border:#2f684d;
  --rbl-warn:#fcd34d;--rbl-warn-strong:#fde68a;--rbl-warn-bg:#382f1b;--rbl-warn-border:#80652d;
  --rbl-info-text:#c7e2f7;--rbl-info-bg:#1d3448;--rbl-info-border:#355d7d;--rbl-sky-bg:#172f42;--rbl-sky-border:#315c78;
  --rbl-violet:#c4a5ff;--rbl-violet-strong:#ddcaff;--rbl-violet-bg:#2b2440;--rbl-violet-border:#554477;
  --rbl-teal:#5eead4;--rbl-teal-strong:#99f6e4;--rbl-teal-bg:#173a38;--rbl-teal-border:#28635d;
  --rbl-note-bg:#382f1b;--rbl-note-border:#80652d;--rbl-note-text:#f5dfaa;--rbl-note-sub:#d9bd78;
  --rbl-series-blue:#76b7f2;--rbl-series-indigo:#b5a0f5;--rbl-series-gold:#e4bd68;--rbl-series-teal:#5bd3c4;--rbl-series-violet:#ed8fc0;--rbl-series-slate:#a9b8c8;
  --rbl-map-dem-1:#263f5c;--rbl-map-dem-2:#315f8b;--rbl-map-dem-3:#4f8fc8;--rbl-map-dem-4:#9bc8f0;
  --rbl-map-rep-1:#542f35;--rbl-map-rep-2:#85434a;--rbl-map-rep-3:#bd5d5a;--rbl-map-rep-4:#f0a09a;
  --rbl-map-other-1:#4c4028;--rbl-map-other-2:#80652e;--rbl-map-other-3:#b18b3e;--rbl-map-other-4:#e2c477;
  --rbl-map-seq-1:#1d403d;--rbl-map-seq-2:#28665e;--rbl-map-seq-3:#39988a;--rbl-map-seq-4:#5bc5b3;--rbl-map-seq-5:#a1e3d8;--rbl-on-map-seq-3:#0b1a2a;
  --rbl-map-neutral:#344252;--rbl-map-edge:#182534;--rbl-logo-bg:#ffffff;--rbl-logo-fg:#1d405d;--rbl-on-gold:#211a0b;
  --rbl-cta-bg:#38bdf8;--rbl-cta-fg:#08263c;--rbl-on-series:#0b1a2a;--rbl-focus:#8abaff;--rbl-field-edge:#7a90a6;--rbl-focus-on-dark:#b8ddf7;
  --rbl-selection:#294c69;--rbl-selection-text:#eff8ff;--rbl-mark:#66521f;--rbl-scrollbar:#53677b;--tc-red:#fb8585;--tc-green:#6ee7a0;
  color-scheme:dark;
`

const THEME_CSS = `
:root{${LIGHT_TOKENS}}
:root[data-theme="dark"]{${DARK_TOKENS}}
@media(prefers-color-scheme:dark){:root:not([data-theme]){${DARK_TOKENS}}}
html,body{background:var(--rbl-page);color:var(--rbl-text)}
`

const ZOOM_CSS = `
html[data-zoom="115"] #rbl-shell{zoom:1.15}
html[data-zoom="130"] #rbl-shell{zoom:1.3}
`

const TREND_CSS = `
:root{--inc:var(--tc-red);--dec:var(--tc-green)}
:root[data-tc="green-up"]{--inc:var(--tc-green);--dec:var(--tc-red)}
`

// Puts a reader's choices back before the first paint, and works out light or dark from the sun (lib/sun.ts, whose two functions
// go in as text). The home page's photo changes each night at 5:00 UTC, which is midnight in New York in winter. The photos
// start off for a reader who has asked their browser to save data or for more contrast.
const PREFS_INIT = `try{var d=document.documentElement,g=function(k){try{return localStorage.getItem(k)}catch(e){return null}},p=g('rbl-theme');if(p!=='light'&&p!=='dark')p='auto';d.setAttribute('data-theme-preference',p);d.setAttribute('data-theme',(${isDark.toString()})(p,Date.now(),${sunTimes.toString()})?'dark':'light');var t=g('tc');if(t)d.setAttribute('data-tc',t);var z=g('rbl-zoom');if(z==='115'||z==='130')d.setAttribute('data-zoom',z);if(g('rbl-colors')==='riverhead')d.setAttribute('data-colors','riverhead');d.setAttribute('data-photo',Math.floor((Date.now()-18e6)/864e5)%${PHOTOS.length});var n=navigator.connection,less=(n&&n.saveData)||window.matchMedia('(prefers-contrast: more)').matches;['photos','weather'].forEach(function(k){var h=g('rbl-'+k);if(h==='off'||(h!=='on'&&h!=='little'&&less))d.setAttribute('data-'+k,'off')});if((${inAppleApp.toString()})())d.setAttribute('data-weather','off');if(g('rbl-inflation')==='on'||/[?&]inflation=on(&|$)/.test(location.search))d.setAttribute('data-inflation','on')}catch(e){}`

// Google Analytics remains enabled for aggregate site-usage measurement.
const GA_MEASUREMENT_ID = 'G-756F97BXEG'
const GA_INIT = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={sourceSans.variable} suppressHydrationWarning>{/* PREFS_INIT adds to it before React arrives */}
      <head>
        <meta name="color-scheme" content="light dark" />
        <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
        <style dangerouslySetInnerHTML={{ __html: TREND_CSS }} />
        <style dangerouslySetInnerHTML={{ __html: ZOOM_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: PREFS_INIT }} />
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
        <script dangerouslySetInnerHTML={{ __html: GA_INIT }} />
      </head>
      <body>
        <div id="rbl-shell" style={{ background: 'var(--rbl-page)' }}>{children}<Weather /><Festive /><InflationNotes /></div>
        <ScrollRegions />
      </body>
    </html>
  )
}
