import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'

// How well this site works for people with disabilities: what it aims for, what a reader can change, how it is checked, what
// is known to fall short, and how to say something doesn't work. scripts/a11y-checks.mjs does the checking on every change.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const ISSUE = 'https://github.com/rike4545/Riverhead-NY-Budget-Web-App/issues/new?title=Something%20on%20the%20site%20doesn%E2%80%99t%20work%20for%20me'

export const metadata = {
  title: 'Accessibility of this site',
  description: 'What Riverhead Budget Live does to work for people with disabilities, what you can change, what still falls short, and how to tell us when something doesn’t work.',
}

export default function AccessibilityPage() {
  return (
    <PageShell
      title="Accessibility of this site"
      subtitle="What we do to make this site work for people with disabilities, what still falls short, and how to tell us when something doesn’t work for you."
    >
      <PlainCallout
        tips={[
          { label: 'WCAG', text: 'the Web Content Accessibility Guidelines, the standard most laws on accessible websites point to.' },
          { label: 'Screen reader', text: 'software that reads a page aloud, or sends it to a braille display, for someone who can’t see it.' },
        ]}
      >
        We aim for WCAG 2.2, Level AA. That includes everything in WCAG 2.1, Level AA, which the federal government now asks of
        state and local governments. The rule covers governments, and this site isn’t one, but its readers are the same people.
      </PlainCallout>

      <section style={card} aria-labelledby="change">
        <h2 id="change" style={h2}>What you can change</h2>
        <p style={prose}>Open Display settings, the “Aa” button at the top of every page.</p>
        <ul style={list}>
          <li>Make the text larger, or zoom in with your browser. Pages still fit at 400%.</li>
          <li>Choose light or dark, or let it follow the sun.</li>
          <li>Turn off the weather, the holiday decorations and the photos.</li>
        </ul>
        <p style={{ ...prose, margin: '10px 0 0' }}>If your device asks for less motion, nothing on this site moves. Otherwise nothing moves for more than five seconds, and nothing flashes.</p>
      </section>

      <section style={card} aria-labelledby="check">
        <h2 id="check" style={h2}>How we check it</h2>
        <ul style={list}>
          <li>Before each change goes live, a testing tool opens every page in light and dark mode, at laptop and phone size. A fault stops the change.</li>
          <li>The same check looks for words that are too faint, pages too wide for a small phone, form boxes with outlines too pale to see, and buttons that don’t show when a keyboard reaches them.</li>
          <li>In December 2026 we checked every page against the government’s rule and fixed what we found. Among other things, form boxes were too pale, six pages were too wide for a small phone, and some buttons didn’t say which choice was picked.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="short">
        <h2 id="short" style={h2}>What still falls short</h2>
        <ul style={list}>
          <li><strong>People who use screen readers have not tested it.</strong> Our checks are done by software and by people who can see the page. They miss things.</li>
          <li><strong>You can’t move through the shapes on some maps with a keyboard.</strong> A table under each map, or a list beside it, has the same information.</li>
          <li><strong>Town documents and videos aren’t ours.</strong> Many we link to are hard to use with a screen reader, and the Town’s meeting videos have no captions. We put the key figures in our own pages as text, and post unofficial transcripts made by computer. See <a href={`${base}/town-website/`} style={link}>how the Town’s website did</a>.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="tell">
        <h2 id="tell" style={h2}>Tell us when something doesn’t work</h2>
        <p style={{ ...prose, margin: 0 }}>
          <a href={ISSUE} style={link}>Report it on GitHub</a>, where this site’s code is kept. You’ll need a free account, and others can read what you write. Say which page it was, what
          went wrong, and what you were using, such as a screen reader or a phone.
        </p>
      </section>
    </PageShell>
  )
}
