import DaysUntil from '../../components/DaysUntil'
import FixList from '../../components/FixList'
import Fold from '../../components/Fold'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { ALSO, DOCUMENTS, PAGES, PLAN, RECORDINGS, RULE, SOURCES, TESTED, WORKS, type SourceKey } from '../../lib/town-website'

// Does the Town's website follow the federal rule on accessible websites, and if not, how to change it (lib/town-website.ts).
// The rule starts for Riverhead in 2028, so this is a to-do list, not a list of violations.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { margin: '8px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5, maxWidth: '85ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const name = { margin: '0 0 2px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const list = { ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 } as const

const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].short}</a>
const From = ({ keys }: { keys: readonly SourceKey[] }) => <>{keys.length > 0 && ' ('}{keys.map((k, i) => <span key={k}>{i > 0 && ' and '}<S k={k} /></span>)}{keys.length > 0 && ')'}</>

const SCORES = [
  { figure: `${PAGES.menu} of ${PAGES.opened}`, words: 'pages share a phone menu button that a screen reader can’t explain' },
  { figure: `${RECORDINGS.withCaptionFile} of ${RECORDINGS.meetings}`, words: 'Town Board recordings have a caption file' },
  { figure: `${DOCUMENTS.untagged} of ${DOCUMENTS.all}`, words: 'documents on the home page lack the outline a screen reader follows' },
]

export const metadata = {
  title: 'Is the Town’s website accessible?',
  description: 'A federal rule says town websites must work for people with disabilities. Riverhead has until April 26, 2028. What our test of the Town’s site found, and how the Town can fix each problem.',
}

export default function TownWebsitePage() {
  return (
    <PageShell contents
      title="Is the Town’s website accessible?"
      subtitle="A federal rule says town websites have to work for people with disabilities. We tested Riverhead’s, and this is what the Town would need to change."
    >
      <PlainCallout
        tips={[
          { label: 'The rule', text: 'it is a 2024 rule under the Americans with Disabilities Act. It names one standard for government websites and apps: WCAG 2.1, Level AA.' },
          { label: 'Screen reader', text: 'this is software that reads a page aloud, or sends it to a braille display, for someone who can’t see it.' },
          { label: 'Not a legal finding', text: 'we are volunteers with testing tools. Only the Town, the Justice Department or a court can say whether the site meets the rule.' },
        ]}
      >
        <strong>Not yet, and it doesn’t have to be until {RULE.fromText}<DaysUntil day={RULE.from} />.</strong> Much of the site already works well.
        The biggest gaps are meeting videos with no captions, documents posted as pictures, and the page for paying property taxes.
        Several faults repeat on nearly every page because they are built into the shared design, so fixing them once fixes them everywhere.
      </PlainCallout>

      <section style={card} aria-labelledby="stands">
        <h2 id="stands" style={h2}>Where it stands</h2>
        <dl className="fix-scores">
          {SCORES.map((s) => <div key={s.words}><dt>{s.words}</dt><dd>{s.figure}</dd></div>)}
        </dl>
        <h3 style={{ ...name, margin: '18px 0 6px' }}>What already works</h3>
        <ul style={list}>{WORKS.map((w) => <li key={w}>{w}</li>)}</ul>
      </section>

      <section style={card} aria-labelledby="fixes">
        <h2 id="fixes" style={h2}>What to fix, and how</h2>
        <FixList />
        <h3 style={{ ...name, margin: '18px 0 6px' }}>Also worth fixing</h3>
        <p style={prose}>We came across these on the way. The standard doesn’t cover them.</p>
        <ul style={list}>{ALSO.map((a) => <li key={a.text}>{a.text}<From keys={a.from} /></li>)}</ul>
      </section>

      <section style={card} aria-labelledby="plan">
        <h2 id="plan" style={h2}>How the Town could be ready by {RULE.fromText}</h2>
        <p style={prose}>These steps are this site’s suggestions. The Town has not adopted them. The Justice Department has <S k="steps">its own list of first steps</S>.</p>
        <ol className="rbl-steps">
          {PLAN.map((p) => <li key={p.when}><div><p style={name}>{p.when}: {p.what.charAt(0).toLowerCase() + p.what.slice(1)}</p><p style={small}>{p.how}</p></div></li>)}
        </ol>
      </section>

      <section style={card} aria-labelledby="help">
        <h2 id="help" style={h2}>If something on the Town’s site doesn’t work for you</h2>
        <ul style={list}>
          <li><strong>Tell the Town what you need.</strong> <S k="town">The Town’s accessibility page</S> asks for the address of the page, the problem and the form you’d like the information in.</li>
          <li><strong>Call its ADA coordinator</strong> at <a href="tel:+16317273200,651" style={link}>631-727-3200, ext. 651</a>. <S k="ada">The Town’s ADA page</S> also has a complaint form.</li>
          <li><strong>Bring it to the Disability Advisory Committee.</strong> Call first to ask when it meets, because the Town’s pages disagree.</li>
          <li><strong>Get free advice</strong> from the ADA National Network at <a href="tel:+18009494232" style={link}>800-949-4232</a>. You can also <a href="https://www.ada.gov/file-a-complaint/" style={link}>file a complaint with the Justice Department</a>.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="more">
        <h2 id="more" style={h2}>More about the rule and the test</h2>
        <div className="rbl-folds">
          <Fold id="rule" title="What the rule asks" fact={`WCAG 2.1, Level AA, by ${RULE.fromText}`}>
            <ul style={list}>
              <li><strong>Who and when.</strong> Governments of fewer than {RULE.limit.toLocaleString('en-US')} people have until {RULE.fromText}. The 2020 Census counted {RULE.population.toLocaleString('en-US')} people in Riverhead. Larger ones have until April 26, 2027.</li>
              <li><strong>What it covers.</strong> It covers web pages, documents, videos and apps, including pages other companies run for the Town, such as payment systems.</li>
              <li><strong>What it leaves out.</strong> It leaves out old records kept in a marked archive, and most documents posted before the date. Forms people still use to apply for something are covered however old they are.</li>
              <li><strong>What applies now.</strong> The Americans with Disabilities Act already says the Town must communicate effectively with people with disabilities. Nobody has to wait for 2028 to ask for something in a form they can use.</li>
            </ul>
            <p style={help}>From <S k="rule" />.</p>
          </Fold>
          <Fold id="how" title="How we tested, and what we couldn’t" fact={`${PAGES.tried} pages, ${DOCUMENTS.all} documents and ${RECORDINGS.meetings} recordings`}>
            <ul style={list}>
              <li><strong>What we opened.</strong> On {TESTED}, we opened the home page, the Town’s own pages it links to, and three pages for residents with disabilities, {PAGES.tried} in all, one of which no longer exists. We left out the calendar, news, bids and questions pages, which the site asks automated visitors to skip.</li>
              <li><strong>How.</strong> We ran <a href="https://github.com/dequelabs/axe-core" style={link}>axe-core</a>, a free testing tool, at laptop and phone size. Then we measured movement, words over photos, keyboard use and page width, and looked at each fault ourselves.</li>
              <li><strong>What a tool can’t tell.</strong> A tool can’t tell whether a page makes sense to someone listening to it. That takes people who use screen readers every day.</li>
              <li><strong>What turned us away.</strong> The rental permit site asks automated visitors to stay out. The Town Code, recreation and YouTube sites blocked our test, so we can’t say whether captions there were checked by a person. The water bill page came up blank and the parking ticket page was down for maintenance.</li>
              <li><strong>What we didn’t do.</strong> We didn’t sign in, send a form or pay for anything.</li>
            </ul>
            <p style={help}><a href={`${base}/data/town-website-test.json`} style={link}>Download the test results</a>. We held this site to the same standard: see <a href={`${base}/accessibility/`} style={link}>how it did</a>.</p>
          </Fold>
          <Fold id="sources" title="Sources" fact={`${Object.keys(SOURCES).length} official pages and guides`}>
            <ul style={list}>{Object.values(SOURCES).map((s) => <li key={s.url}><a href={s.url} style={link}>{s.label}</a></li>)}</ul>
          </Fold>
        </div>
      </section>
    </PageShell>
  )
}
