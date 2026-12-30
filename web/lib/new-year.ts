// The ball drop on New Year's Eve (components/Midnight.tsx).

import { today, yearOf } from './holidays'

/** The adopted 2027 budget, all funds: Resolution 2026-995, November 17, 2026. scripts/holiday-checks.mjs checks it against the data. */
export const BUDGET = { year: 2027, total: 120_854_219 }

/** The year the next ball is for: next year, or on New Year's Day, the one that has just begun. */
export const comingYear = (t: number) => { const day = today(t), year = yearOf(day); return yearOf(day - 1) < year ? year : year + 1 }
/** Midnight in Riverhead at the start of a year. New York is five hours behind UTC in winter. */
export const startOf = (year: number) => Date.UTC(year, 0, 1, 5)
/** Whole days until a year begins in Riverhead. It is 1 on New Year's Eve. */
export const daysUntil = (year: number, t: number) => Math.max(0, Math.ceil((startOf(year) - t) / 86_400_000))
