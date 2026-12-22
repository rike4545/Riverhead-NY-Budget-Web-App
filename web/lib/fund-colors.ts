// One colour per Town fund, wherever a chart names it, so a reader who learns a
// colour on the home page meets the same one on every other page (and in the
// apps, HomeCards.kt and HomeNowCards.swift). Blue, gold and indigo stay apart
// for every common kind of colour blindness in light and dark mode; blue beside
// teal does not, which is why the Highway Fund is gold. Slate is for a group of
// funds that have no colour of their own.
export const FUND_COLORS = {
  A01: 'var(--rbl-series-blue)',
  DA1: 'var(--rbl-series-gold)',
  SL1: 'var(--rbl-series-indigo)',
} as const
export const OTHER_FUNDS_COLOR = 'var(--rbl-series-slate)'
