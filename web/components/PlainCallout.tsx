import type { ReactNode } from 'react'

// A friendly "In plain English" intro box for the top of a page.
export default function PlainCallout({
  title = 'In plain English',
  children,
  tips,
  headingLevel = 2,
}: {
  title?: string
  children: ReactNode
  /** The title's heading level: 2 at the top of a page, deeper inside a section. */
  headingLevel?: 2 | 3 | 4
  tips?: { label: string; text: string }[]
}) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  // On a wide screen the terms sit beside the text (site.css, "Plain-English box").
  return (
    <section data-plain-callout className="rbl-plain">
      <div>
        <Heading>{title}</Heading>
        <div className="rbl-plain-text">{children}</div>
      </div>
      {tips && tips.length > 0 && (
        <ul>
          {tips.map((t) => <li key={t.label}><strong>{t.label}:</strong> {t.text}</li>)}
        </ul>
      )}
    </section>
  )
}

// A collapsible "What do these columns mean?" guide for data tables.
export function ColumnGuide({ items, label = 'What do these columns mean?' }: { items: { term: string; plain: string }[]; label?: string }) {
  return (
    <details style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: '10px 14px', marginBottom: 12 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--rbl-accent)' }}>{label}</summary>
      <dl style={{ margin: '10px 0 0', display: 'grid', gap: 8 }}>
        {items.map((i) => (
          <div key={i.term}>
            <dt style={{ fontWeight: 700, color: 'var(--rbl-title)' }}>{i.term}</dt>
            <dd style={{ margin: '2px 0 0', color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.5 }}>{i.plain}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
