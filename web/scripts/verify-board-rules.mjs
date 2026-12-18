// The Town Board's rules of procedure as the site gives them (lib/board-rules.ts,
// shown on /meetings/ and summed up on /gfoa/ and /open-meetings/).
// - every quote is in the rules the Board adopted on March 4, 2025 (Resolution
//   2025-230), kept in that meeting's minutes, and the resolution is recorded
//   as adopted;
// - the order of business is the 13 items of Rule VII;
// - no page that states the rules gives the void 2019 five-minute limit;
// - the built /meetings/ page shows every speaking rule, its quote and the
//   rules' source link.
// It warns, without failing, if a later meeting's record may amend the rules
// again, so a person can bring the page up to date.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { boardRulesSource, orderOfBusiness, RULES_URL, speakingRules, supportingQuotes } from '../lib/board-rules.ts'

const root = process.cwd()
const fail = (m) => { console.error(`BOARD RULES VERIFY FAILED: ${m}`); process.exitCode = 1 }
// pdftotext splits words ("To wn", "requir ed"), so compare with all space removed.
const squash = (s) => s.replace(/\s+/g, '').replace(/[’']/g, "'").replace(/[“”]/g, '"')
const meetingsDir = join(root, '../etl/data/meetings')
const raw = readFileSync(join(meetingsDir, '2025-03-04-minutes.txt'), 'utf8')
const minutes = squash(raw)

if (!/TB Resolution 2025-230\s+AMENDS ADOPTED RULES AND PROCEDURES[\s\S]{0,2500}RESULT: ADOPTED/.test(raw)) fail('the March 4, 2025 minutes no longer record Resolution 2025-230 as adopted')
const quotes = [...speakingRules.map((r) => r.quote), ...supportingQuotes]
for (const q of quotes) if (!minutes.includes(squash(q))) fail(`not in the 2025 rules: “${q}”`)

const ruleVII = ['1. Roll Call', '2. Pledge of Allegiance', '3. Invocation', '8. Public Hearings', '9. Discussion Items, if any', '10. Public comment on Resolutions', '12. Public Comment on any matters of concern to the Town', '13. Adjournment']
for (const item of ruleVII) if (!minutes.includes(squash(item))) fail(`Rule VII no longer lists “${item}”`)
if (orderOfBusiness.length !== 13) fail(`the order of business has ${orderOfBusiness.length} items; Rule VII has 13`)
const speaks = orderOfBusiness.filter((o) => o.publicSpeaks).map((o) => o.n).join(',')
if (speaks !== '8,10,12') fail(`the public speaks at items ${speaks}; Rule VII puts hearings, comment on resolutions and open comment at 8, 10 and 12`)

const threeMinuteRules = speakingRules.filter((r) => /three minutes/.test(r.rule))
if (threeMinuteRules.length !== 2) fail(`${threeMinuteRules.length} speaking rules give three minutes; Rule IX A and C each do`)
for (const r of speakingRules) if (/\bfive\b|\b5 minutes/i.test(`${r.rule} ${r.detail}`)) fail(`the speaking rule “${r.rule}” mentions five minutes`)

// The phrases the 2019 rules produced. Matched narrowly, because the meetings
// page's source note says the 2019 copy "allowed five minutes on resolutions".
const stale = /five-minute (limit|rule)|up to five minutes|On a resolution, five minutes/i
for (const page of ['meetings', 'gfoa', 'open-meetings']) {
  const file = join(root, `out/${page}/index.html`)
  if (!existsSync(file)) { fail(`out/${page}/index.html was not built`); continue }
  const html = readFileSync(file, 'utf8').replace(/<!-- -->/g, '')
  const hit = html.match(stale) ?? html.match(/YOU CAN SPEAK/)
  if (hit) fail(`/${page}/ still says “${hit[0]}”`)
  if (page === 'meetings') {
    for (const r of speakingRules) {
      if (!html.includes(r.rule)) fail(`/meetings/ does not show the rule “${r.rule}”`)
      if (!html.includes(r.quote)) fail(`/meetings/ does not quote ${r.cite}`)
    }
    if (!html.includes(RULES_URL)) fail('/meetings/ does not link the March 4, 2025 minutes')
    if (!html.includes(boardRulesSource.title)) fail('/meetings/ does not name Resolution 2025-230 as the source')
  }
  if (page === 'gfoa' && !html.includes('three minutes per speaker')) fail('/gfoa/ no longer gives three minutes per speaker')
  if (page === 'open-meetings' && !html.includes('up to three minutes')) fail('/open-meetings/ no longer gives three minutes')
}

// A later resolution could amend the rules again. Say so, so the page is updated.
const later = readdirSync(meetingsDir)
  .filter((f) => /^\d{4}-\d{2}-\d{2}-.*\.txt$/.test(f) && f.slice(0, 10) > '2025-03-04')
  .filter((f) => /Amends\s+Adopted\s+Rules|Rules\s+of\s+Order\s+and\s+Procedure/i.test(readFileSync(join(meetingsDir, f), 'utf8')))
if (later.length) console.warn(`board rules: ${later.join(', ')} may amend the Board’s rules after Resolution 2025-230; check them and bring lib/board-rules.ts up to date`)

if (!process.exitCode) console.log(`Board rules: ${quotes.length} quotes match the rules adopted March 4, 2025; the 13-item order of business matches Rule VII; /meetings/, /gfoa/ and /open-meetings/ give three minutes.`)
