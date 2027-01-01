import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'

// How well this site works for people with disabilities: what it aims for, how to say something doesn't work, what a reader can
// change, how it is checked, and what is known to fall short. scripts/a11y-checks.mjs does the checking on every change.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
/** Where to report an accessibility problem, on the site and in both apps. */
const HELP = 'https://rb98.xyz/index.html#support'

export const metadata = {
  title: 'Accessibility of this site',
  description: 'What Riverhead Budget Live does to work for people with disabilities, what you can change, what still falls short, and how to tell us when something doesn’t work.',
}

export default function AccessibilityPage() {
  return (
    <PageShell
      title="Accessibility of this site"
      subtitle="Here is what we do to make this site work for people with disabilities, what still falls short, and how to tell us when something doesn’t work for you."
    >
      <PlainCallout
        tips={[
          { label: 'WCAG', text: 'it stands for the Web Content Accessibility Guidelines, the standard most laws on accessible websites point to.' },
          { label: 'Screen reader', text: 'this is software that reads a page aloud, or sends it to a braille display, for someone who can’t see it.' },
        ]}
      >
        <strong>We want everyone to be able to use this site, and we keep working on it.</strong> We aim for WCAG 2.2, Level AA. That
        includes everything in WCAG 2.1, Level AA, which the federal government now asks of state and local governments. This site isn’t
        a government, but its readers are the same people.
      </PlainCallout>

      <section style={card} aria-labelledby="tell">
        <h2 id="tell" style={h2}>Tell us when something doesn’t work</h2>
        <p style={prose}>
          Write to us from <a href={HELP} style={link}>our support page</a>, with a short form or an email. You don’t need an account. Say that it’s about
          Riverhead Budget Live, which page it was, what went wrong, and what you were using, such as a screen reader or a phone.
        </p>
        <p style={{ ...prose, margin: 0, color: 'var(--rbl-text-muted)', fontSize: 14 }}>The support page is on rb98.xyz, the site of RB98, which makes this site and its apps.</p>
      </section>

      <section style={card} aria-labelledby="change">
        <h2 id="change" style={h2}>What you can change</h2>
        <p style={prose}>Open Display settings, the “Aa” button at the top of every page.</p>
        <ul style={list}>
          <li>Make the text larger, or zoom in with your browser. Pages still fit at 400%.</li>
          <li>Choose light or dark, or let it follow the sun.</li>
          <li>Turn off the weather, the holiday decorations and the photos.</li>
        </ul>
        <p style={{ ...prose, margin: '10px 0 0' }}>If your device asks for less motion, nothing on this site moves. Otherwise, nothing moves for more than five seconds unless you ask it to, and nothing flashes.</p>
      </section>

      <section style={card} aria-labelledby="check">
        <h2 id="check" style={h2}>How we check it</h2>
        <ul style={list}>
          <li>Before each change goes live, a testing tool opens every page in light and dark mode, at laptop and phone size. A fault stops the change.</li>
          <li>The same check looks for words that are too faint, pages too wide for a small phone, form boxes with outlines too pale to see, and buttons that don’t show when a keyboard reaches them.</li>
          <li>We don’t use an accessibility overlay, a toolbar laid over a site. We fix the pages themselves.</li>
          <li>In December 2026 we checked every page against the government’s rule and fixed what we found. Among other things, form boxes were too pale, six pages were too wide for a small phone, and some buttons didn’t say which choice was picked.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="short">
        <h2 id="short" style={h2}>What still falls short</h2>
        <ul style={list}>
          <li><strong>People who use screen readers have not tested it.</strong> Our checks are done by software and by people who can see the page. They miss things. If you use one, please <a href={HELP} style={link}>tell us how it went</a>.</li>
          <li><strong>You can’t move through the shapes on some maps with a keyboard.</strong> A table under each map, or a list beside it, has the same information.</li>
          <li><strong>Town documents and videos aren’t ours.</strong> Many we link to are hard to use with a screen reader, and the Town’s meeting videos have no captions. We put the key figures in our own pages as text, and post unofficial transcripts made by computer. See <a href={`${base}/town-website/`} style={link}>how the Town’s website did</a>.</li>
        </ul>
      </section>
    </PageShell>
  )
}
