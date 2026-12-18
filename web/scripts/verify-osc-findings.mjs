// The State Comptroller's findings about the Town (lib/osc-findings.ts), checked against the
// records kept in etl/data/osc/:
// - the fiscal-stress row (designation, scores, data date) matches the kept row, and the
//   designation agrees with OSC's own thresholds;
// - every audit quote is in the kept report, on the page given, and the Town's response
//   quotes are in the OCR of its letter;
// - the built pages show the score, the audit's late-deposit finding and the Town's response.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CPF_AUDIT, FSMS } from '../lib/osc-findings.ts'

const root = process.cwd()
const fail = (m) => { console.error(`OSC FINDINGS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\n\s*l\s+/g, ' ').replace(/\s+/g, ' ').trim()

// Fiscal stress
const fsms = readFileSync(join(root, '../etl/data/osc', FSMS.evidence), 'utf8')
const row = fsms.split('\n').find((l) => /^\d{4} \| Town \| Riverhead \| Suffolk/.test(l))
if (!row) fail('no Town of Riverhead row in the kept fiscal-stress file')
else {
  const c = row.split('|').map((x) => x.trim())
  if (Number(c[0]) !== FSMS.fiscalYear) fail(`fiscal year ${c[0]}, page ${FSMS.fiscalYear}`)
  if (c[4] !== FSMS.designation) fail(`designation "${c[4]}", page "${FSMS.designation}"`)
  FSMS.fiscalScores.forEach((s, i) => {
    if (Number(c[6 + i]) !== s.score) fail(`${s.year} score ${c[6 + i]}, page ${s.score}`)
    if (s.year !== FSMS.fiscalYear - i) fail(`score ${i} is labelled ${s.year}`)
  })
  if (Number(c[9]) !== FSMS.environmentalScore) fail('environmental score differs')
  if (c[10] !== '2026-08-31' || FSMS.dataAsOf !== 'August 31, 2026') fail('data date differs')
}
for (const t of FSMS.thresholds) if (!squash(fsms).includes(squash(t.quote))) fail(`threshold "${t.label}" is not quoted from OSC`)
if (!squash(fsms).includes(squash(FSMS.basis))) fail('the basis sentence is not in the kept file')
const top = FSMS.fiscalScores[0].score
const due = FSMS.thresholds.find((t) => top >= t.min)?.label ?? 'No Designation'
if (due !== FSMS.designation) fail(`a score of ${top} should read "${due}"`)

// The CPF audit
const report = readFileSync(join(root, '../etl/data/osc', CPF_AUDIT.evidence), 'utf8')
if (!report.includes(CPF_AUDIT.url)) fail('the kept audit does not name its URL')
const [body, ocr] = report.split('## Appendix A (OCR')
const pages = body.split('\f') // pdftotext page breaks: cover, contents, then report page 1
const pageOf = (q) => pages.findIndex((p) => squash(p).includes(squash(q))) - 1
const anywhere = (q) => squash(body).includes(squash(q))
for (const f of CPF_AUDIT.findings) {
  if (!anywhere(f.quote)) fail(`finding "${f.label}" is not in the report`)
  else if (pageOf(f.quote) !== f.page) fail(`finding "${f.label}" is on page ${pageOf(f.quote)}, the page says ${f.page}`)
}
if (pageOf(CPF_AUDIT.cause) !== CPF_AUDIT.causePage) fail('the cause quote is not on its page')
for (const q of [CPF_AUDIT.objective, CPF_AUDIT.overall, CPF_AUDIT.cap, ...CPF_AUDIT.recommendations]) if (!anywhere(q)) fail(`not in the report: "${q.slice(0, 60)}…"`)
if (!anywhere(`${CPF_AUDIT.collections.count} CPF collections totaling ${CPF_AUDIT.collections.total}`)) fail('the collections count and total differ from the report')
if (!anywhere(CPF_AUDIT.period.replace('–', '-')) && !body.includes(CPF_AUDIT.period)) fail('the audit period differs')
if (!ocr) fail('the kept audit has no Appendix A')
else {
  if (!ocr.includes(CPF_AUDIT.response.date)) fail('the response date is not in the letter')
  for (const q of CPF_AUDIT.response.quotes) if (!squash(ocr).includes(squash(q))) fail(`response quote not in the letter: "${q.slice(0, 50)}…"`)
  if (!/4 West Second Street/.test(ocr)) fail('the letter does not name 4 West Second Street')
}

// Built pages
const page = (p) => {
  const f = join(root, 'out', p, 'index.html')
  if (!existsSync(f)) { fail(`out/${p}/index.html was not built`); return '' }
  return readFileSync(f, 'utf8').replace(/<!-- -->/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&')
}
const cpf = page('community-preservation-fund')
for (const s of ['P7-23-25', 'not deposited within 10 days', 'Town Law Section 29', 'December 19, 2023']) if (cpf && !cpf.includes(s)) fail(`/community-preservation-fund/ does not show "${s}"`)
const credit = page('credit-rating')
for (const s of ['Fiscal Stress Monitoring System', FSMS.designation, 'fiscal score of 65 points']) if (credit && !credit.includes(s)) fail(`/credit-rating/ does not show "${s}"`)
if (!process.exitCode) console.log(`osc-findings: fiscal stress ${FSMS.fiscalYear} "${FSMS.designation}" (score ${top}); CPF audit ${CPF_AUDIT.number}: ${CPF_AUDIT.findings.length} findings and the Town's response checked.`)
