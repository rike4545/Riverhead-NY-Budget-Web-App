import PageShell from '../../components/PageShell'
import { topics, answerCount, limits, method } from '../../lib/answers'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const

export const metadata = {
  title: 'What do you want to know about Riverhead’s money?',
  description:
    'Plain answers to the questions residents ask (why taxes went up, what the Town spends, who earns what, how much it owes, what happens next year) each with the real figure and a link to the page that proves it.',
}

export default function AnswersPage() {
  return (
    <PageShell contents
      title="What do you want to know?"
      subtitle={`Here are ${answerCount} questions residents ask, each answered with a real number and a link to the page that shows the work. Nothing here is new analysis: it is the same figures the rest of the site publishes, arranged the way you would ask for them.`}
    >
      <section style={{ background: 'var(--rbl-fill-brand)', color: 'white', borderRadius: 16, padding: '20px 22px', marginBottom: 18 }}>
        <h2 style={{ fontSize: 23, margin: '4px 0 6px', color: 'inherit' }}>Start with the question, not the spreadsheet.</h2>
        <p style={{ margin: '0 0 14px', color: '#cbdcec', lineHeight: 1.5, maxWidth: 760 }}>
          If your question is already answered below, jump straight to it. If you need a specific record, use Search Everything: it searches the underlying budget, payroll, votes, funds, and financial documents.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
          {[
            ['Why did my taxes go up?', '#my-taxes'],
            ['Who gets paid the most?', '#people'],
            ['How much does the Town owe?', '#debt'],
            ['What happens in 2027?', '#next-year'],
          ].map(([label, href]) => (
            <a key={href} href={href} style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.28)', color: 'white', fontWeight: 800, fontSize: 13.2, padding: '7px 12px', borderRadius: 999, textDecoration: 'none' }}>{label}</a>
          ))}
          <a href={`${base}/search/`} style={{ background: 'var(--rbl-cta-bg)', color: 'var(--rbl-cta-fg)', fontWeight: 900, fontSize: 13.2, padding: '7px 13px', borderRadius: 999, textDecoration: 'none' }}>Search records →</a>
        </div>
      </section>

      <nav aria-label="Topics" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {topics.map((t) => (
          <a key={t.id} href={`#${t.id}`} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 999, padding: '7px 14px', color: 'var(--rbl-link)', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
            {t.title}
          </a>
        ))}
        <a href="#limits" style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 999, padding: '7px 14px', color: 'var(--rbl-warn-strong)', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>What this site can’t answer</a>
      </nav>

      {topics.map((t) => (
        <section key={t.id} id={t.id} style={{ marginBottom: 26, scrollMarginTop: 16 }}>
          <h2 style={{ margin: '0 0 2px', color: 'var(--rbl-title)', fontSize: 21 }}>{t.title}</h2>
          <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.8, margin: '0 0 12px' }}>{t.blurb}</p>
          <div style={{ display: 'grid', gap: 10 }}>
            {t.answers.map((a) => (
              <article key={a.q} style={{ ...card, padding: '16px 18px' }}>
                <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 16.5, lineHeight: 1.35 }}>{a.q}</h3>
                <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.8, lineHeight: 1.6, margin: '0 0 10px' }}>{a.a}</p>
                <a href={a.href} style={{ color: 'var(--rbl-link)', fontWeight: 800, fontSize: 13.8, textDecoration: 'none' }}>{a.cta} →</a>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section id="limits" style={{ ...card, marginBottom: 20, scrollMarginTop: 16, borderColor: 'var(--rbl-warn-border)' }}>
        <h2 style={{ margin: '0 0 4px', color: 'var(--rbl-title)', fontSize: 20 }}>What this site can’t answer</h2>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.2, lineHeight: 1.6, margin: '0 0 14px', maxWidth: 760 }}>Just as useful as knowing what is here. These are the questions people arrive with that this site does not answer, with a pointer to who does, where one exists.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          {limits.map((l) => (
            <div key={l.q} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: '14px 16px' }}>
              <h3 style={{ margin: '0 0 5px', color: 'var(--rbl-title)', fontSize: 15.5 }}>{l.q}</h3>
              <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: l.href ? '0 0 8px' : 0 }}>{l.a}</p>
              {l.href && <a href={l.href} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 800, fontSize: 13.6, textDecoration: 'none' }}>{l.cta}</a>}
            </div>
          ))}
        </div>
      </section>

      <section style={{ ...card, marginBottom: 20 }}>
        <h2 style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>{method.headline}</h2>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.2, lineHeight: 1.65, margin: 0, maxWidth: 820 }}>{method.body}</p>
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <a href={`${base}/explore/`} style={{ background: 'var(--rbl-cta-bg)', color: 'var(--rbl-cta-fg)', fontWeight: 800, padding: '11px 20px', borderRadius: 10, textDecoration: 'none', fontSize: 14 }}>Prefer a guided walkthrough? Take the tour →</a>
        <a href={`${base}/search/`} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-link)', fontWeight: 800, padding: '11px 20px', borderRadius: 10, textDecoration: 'none', fontSize: 14 }}>Looking for something specific? Search everything →</a>
      </div>
    </PageShell>
  )
}
