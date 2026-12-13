// /arts-district/ (lib/arts-district.ts).
// - every plan quote is in the kept excerpt of its document (etl/data/arts-district/);
// - each kept excerpt names the URL the page links for it;
// - every link is on a known domain, and the page carries no email address or tax-map number;
// - no artist certification appears in the kept minutes (the page says none was found);
// - the built page links every source and labels the column, the site's reading and the code caveat.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { CODE, DOCS, LINKS, OPTIONS, QUOTES, RECOMMENDATIONS, RESEARCH, TIMELINE } from '../lib/arts-district.ts'

const root = process.cwd()
const fail = (m) => { console.error(`ARTS DISTRICT VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/-[ \t]*\n\s*/g, '-').replace(/\s+/g, ' ').replace(/[’‘']/g, "'").replace(/[“”"]/g, '"')
const dir = join(root, '../etl/data/arts-district')

const excerpts = {}
for (const [k, d] of Object.entries(DOCS)) {
  const raw = readFileSync(join(dir, d.excerpt), 'utf8')
  if (!raw.includes(d.url)) fail(`the ${k} excerpt does not name ${d.url}`)
  excerpts[k] = squash(raw)
}
for (const [k, q] of Object.entries(QUOTES)) {
  if (!excerpts[q.doc]) fail(`quote ${k} names an unknown document ${q.doc}`)
  else if (!excerpts[q.doc].includes(squash(q.text))) fail(`quote ${k} is not in the kept ${q.doc} excerpt`)
}
for (const e of TIMELINE) if (e.quote && !QUOTES[e.quote]) fail(`timeline ${e.when} names an unknown quote`)
for (const r of RECOMMENDATIONS) for (const k of [r.asked, r.detail].filter(Boolean)) if (!QUOTES[k]) fail(`${r.policy} names an unknown quote ${k}`)
const linkKeys = [...TIMELINE.flatMap((e) => e.links ?? []), ...OPTIONS.flatMap((o) => o.links ?? []), ...RESEARCH.map((r) => r.link)]
for (const k of linkKeys) if (!LINKS[k]) fail(`unknown link ${k}`)

const domains = ['townofriverheadny.gov', 'ny.gov', 'ecode360.com', 'riverheadlocal.com', 'greaterlongisland.com', 'nysenate.gov', 'arts.gov', 'nyc.gov', 'americansforthearts.org', 'monash.edu', 'artspace.org', 'cityofpeekskillny.gov']
const urls = [CODE.url, ...Object.values(DOCS).map((d) => d.url), ...Object.values(LINKS).map((l) => l.url)]
for (const u of urls) {
  const host = new URL(u).hostname
  if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) fail(`link to an unexpected domain: ${u}`)
}
const lib = readFileSync(join(root, 'lib/arts-district.ts'), 'utf8')
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(lib)) fail('the data contains an email address')
if (/\b0600-\d{3}|\b\d{3}\.\d{2}-\d{2}\.\d{2}-\d{3}\.\d{3}/.test(lib)) fail('the data contains a tax-map number')

const meetings = join(root, '../etl/data/meetings')
const minutes = readdirSync(meetings).filter((f) => f.endsWith('-minutes.txt'))
// Only a numbered resolution counts: a public comment that mentions the district must not fail the build.
const RESOLUTION = /^\s*(?:\d+\.\s+)?\d{4}-\d{1,4}\s+[^\n]*(?:\bartists?\b|arts district)/im
const certified = minutes.filter((f) => RESOLUTION.test(readFileSync(join(meetings, f), 'utf8')))
if (certified.length) fail(`the page says no certification was found, but these minutes list a resolution about artists or the district: ${certified.join(', ')}`)

const out = join(root, 'out/arts-district/index.html')
if (!existsSync(out)) fail('out/arts-district/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  for (const u of urls) if (!html.includes(u)) fail(`the page does not link ${u}`)
  for (const s of ['this site’s reading of the record', 'opinion piece', 'does not allow automated reading', 'Those are the writer’s views']) if (!html.includes(s)) fail(`the page does not say "${s}"`)
  if (!process.exitCode) console.log(`Arts District: ${Object.keys(QUOTES).length} plan quotes match ${Object.keys(DOCS).length} kept excerpts; ${minutes.length} sets of minutes show no certification; ${urls.length} sources linked.`)
}
