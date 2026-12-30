# Riverhead Budget Live: design brief

How the site looks and why. Written in October 2026, when the whole site was
reworked against two references:

- [impeccable](https://github.com/pbakaus/impeccable), a design skill whose
  "craft floor" lists what makes a page look built rather than assembled;
- the [Sprouty](https://zapador.net/sprouty/) case study, which designs from a
  short written brief, real-looking screens, and a list of things not to add.

This is that brief. Change it when the design changes, not after.

In December 2026 the site got a look of its own. Until then every page was
white cards on a pale ground with one blue accent, which could have been a
bank's. Three things now say whose site it is and where a reader is in it: the
Town's own outline, a colour for each of the menu's topics, and real figures on
the home page.

Its sections follow the nine-part `DESIGN.md` layout collected in
[awesome-claude-design](https://github.com/VoltAgent/awesome-claude-design):
theme, colour, type, components, layout, depth, do's and don'ts, responsive
behaviour and prompts for agents. A design agent such as Claude Design can
then build screens from this file alone. The brand files that collection links
to are not used: this site is a public record and copies no one's look.

## Who reads this, and where

Riverhead residents, most of them on a phone, often in the evening or at a Town
Board meeting with the agenda open in another tab. Some check one figure on a
desktop before quoting it. They came to understand something and to check where
it came from. Most pages are documents (impeccable's "Read" mode); the payroll
explorer, search and the tax estimator are tools ("Operate" mode).

## Tone

Calm, plain and trustworthy. A public record set out for neighbours: civic, not
corporate, and never alarmed. The numbers and their sources carry the page. Think
of a well-made budget book: a cover with the Town on it, and chapters you can
tell apart by the colour of their tabs.

## Type

- **One family: Source Sans 3**, self-hosted from `web/app/fonts/` (Latin subset,
  upright and italic, variable 200–900, SIL Open Font License). A humanist sans
  that reads well at length and has tabular figures by default, so columns of
  numbers line up.
- The face has a small x-height, so `site.css` sets `font-size-adjust: .52`:
  the page sizes keep the apparent size they were designed at.
- **Sentence case everywhere**, including labels and table headings. No
  uppercase, letter-spaced labels.
- Bold (700) for headings and key figures; 600 for labels and links; 400 for
  reading.
- Body text 15–17px. Prose stops at **72 characters** a line (`p` and
  `blockquote` have `max-width: 72ch`). Headings are balanced.

## Colour

The incumbent palette, kept: navy for titles and the masthead, steel blue for
accents, a little gold, and tinted panels for status (info, warning, success,
danger). Every colour is a `--rbl-*` token in `web/app/layout.tsx`. The focus
ring, text selection, scrollbars and caret take their colours from those tokens
too. Each token also has a dark value (`DARK_TOKENS` in the same file), used
when a reader picks dark mode, when their device is set to it, and from sunset
to sunrise in Riverhead (`web/lib/sun.ts`), so check a new screen in both.

The tokens a new screen needs most, with their values in `layout.tsx`:

| Role | Token | Value |
| --- | --- | --- |
| Page ground | `--rbl-bg` | `#f0f4f7` |
| Card | `--rbl-surface` | `#ffffff` |
| Card border | `--rbl-border` | `#d8e0e7` |
| Text | `--rbl-text` | `#1f2933` |
| Body text | `--rbl-text-body` | `#475569` |
| Muted text | `--rbl-text-muted` | `#5f6e83` |
| Titles and masthead | `--rbl-title` | `#1d405d` |
| Accent | `--rbl-accent` | `#4a7297` |
| Link | `--rbl-link` | `#2563eb` |
| Gold | `--rbl-gold` | `#c99a2e` |
| Info panel | `--rbl-info-bg` / `--rbl-info-border` / `--rbl-info-text` | `#eef6ff` / `#bcd9f5` / `#1f3a52` |
| Warning panel | `--rbl-warn-bg` / `--rbl-warn-border` / `--rbl-warn-strong` | `#fff8e6` / `#d8b45a` / `#78350f` |
| Success panel | `--rbl-success-bg` / `--rbl-success-border` / `--rbl-success-strong` | `#f0fdf4` / `#bbf7d0` / `#166534` |
| Danger panel | `--rbl-danger-bg` / `--rbl-danger-border` / `--rbl-danger-strong` | `#fef2f2` / `#fecaca` / `#991b1b` |
| Filled button | `--rbl-primary` / `--rbl-primary-hover`, text `--rbl-on-fill` | `#1d405d` / `#163349`, text `#ffffff` |

Use the token, never the hex, in code. Charts use their own validated series
tokens (`--rbl-series-*`); a status colour never stands for a series.

Put text on a fill only through the token made for it: `--rbl-on-fill` on
`--rbl-primary` or `--rbl-link`, `--rbl-on-series` on a series colour. Never
white: most fills turn light in dark mode, and white text on them can't be read.
`--rbl-fill-brand` stays navy in both modes and is for the masthead and header
bands, not buttons. `web/scripts/verify-browser.mjs`, run on every pull request,
checks the contrast of every page's controls in both modes.

### Riverhead's colors

A reader can swap the brand colours for the Town seal's: navy `#003b84`, green `#008b70`
and gold `#ffd300`, read from the seal on the Town's website. The rules are in
`web/app/site.css`, for light and dark mode, and `web/components/DisplaySettings.tsx`
sets `data-colors="riverhead"` on `<html>`.

- It changes only tokens, so a screen built from them follows without extra work.
- The navy is the masthead, titles and buttons. The green is the accent, darker where it
  is text. The gold is a fill, a focus ring or a line, never text on a light ground.
- Topics share three hues (blue, green and gold), arranged so that neighbours differ.
- Charts, maps and status colours keep their own. They carry meaning.
- It is a reader's choice and never the default: this site is not the Town's and must not
  look like it. Never use the seal itself or the flag.
- `web/scripts/verify-colors.mjs` measures its pairings, and `verify-browser.mjs` measures
  every page in it.

### Topic colours

Each of the menu's nine topics has one hue. It colours the band behind a page's
title, the list of the topic's other pages at the end, the topic's place in the
menu and its tile on the home page. The apps use the same hues. A colour always
sits beside the topic's name and icon, so nobody has to tell two hues apart.

| Topic | Key | Band | Line | Mark | Ink |
| --- | --- | --- | --- | --- | --- |
| Taxes | `taxes` | `#e4f1fe` | `#bbd8f4` | `#4285c1` | `#1e507b` |
| 2027 budget | `budget` | `#f8eedc` | `#e5d2b0` | `#a2781b` | `#644701` |
| Finances | `finances` | `#ddf5f3` | `#afdfdb` | `#04938e` | `#025956` |
| Spending | `spending` | `#ffebe3` | `#f2cabb` | `#b96746` | `#753a22` |
| Pay and staff | `pay` | `#fee9f2` | `#efc7d9` | `#b3628a` | `#713654` |
| Town Board | `board` | `#eaefff` | `#c8d3f6` | `#687bc5` | `#3c497e` |
| Land and projects | `land` | `#e6f4e4` | `#c2ddbf` | `#56914f` | `#2e5929` |
| Elections | `elections` | `#f4ebfd` | `#ddccee` | `#936cb5` | `#5b3e73` |
| Help | `help` | `#ebf0f4` | `#ccd6dd` | `#6e8393` | `#404f5b` |

- The band is a ground, the line its border, the mark an icon or a bar, and the
  ink words on the band or on a card. Dark mode has its own four for each.
- Inside anything with `data-topic`, use `--tp-band`, `--tp-line`, `--tp-mark`
  and `--tp-ink`. `PageShell` sets it from the page's address, so a page never
  names its own topic.
- They come from one recipe in OKLCH, so no topic is louder than another: the
  same lightness and strength (light: band .953/.026, line .87/.05, mark
  .60/.115, ink .42/.09; dark: .265/.032, .38/.05, .72/.10, .86/.065) at hues
  248, 82, 190, 42, 350, 272, 142 and 308, with Help a grey at 240.
  `web/scripts/verify-menu.mjs` measures their contrast in both modes.
- They mark places, never data. A chart keeps the series colours, and a warning
  keeps the status colours, whatever topic the page is in.

### The Town's outline

The site's own mark is the Town of Riverhead: its outline, from the County's
election districts, drawn by `etl/build_town_shape.py`. It sits in every page's
title band in the topic's colour and in the footer. The home page draws it large
with the Town's preserved farmland in green, and says so in a caption. It is the
real shape from a public record, so don't redraw, tilt or crop it for effect, and
don't put it inside a card.

### Photos of Riverhead

The home page's banner is the one place with photos (`web/components/HomePhotos.tsx`).
They are real places in the Town, and a reader can turn them off.

- Only a photo we may use: public domain, openly licensed, or the owner's own. Each has a
  caption with the place, who took it and when.
- The brand colour tints it, so the words over it meet 4.5 to 1 on its brightest spot.
  `web/scripts/home-photo-checks.mjs` measures that on the page, for every photo.
- One a day, changed only by the reader. Nothing slides or fades by itself.
- Nowhere else. A page of figures has no picture behind it.

## Charts

The drawings are in `web/components/charts/`; the ones that tell a budget story
in a card are in `web/components/infographics/`.

- **The headline says what the chart shows**, with its figure ("The adopted 2027
  levy is $643,858 below the Tentative"), worked out from the data so it can't
  go stale. `web/scripts/verify-infographics.mjs` works it out again.
- **Text is HTML, never SVG text**, at 12px or more. An SVG's type shrinks on a
  phone and swells in a wide column. A crowded chart leaves labels out instead.
- **Every drawn figure is also in a table** ("Show the numbers"), so a reader can
  quote it and a screen reader can reach it.
- **One colour per thing, everywhere.** The General Fund is blue, the Highway
  Fund gold and Street Lighting indigo (`web/lib/fund-colors.ts`), in the apps
  too. Labels are in text colours, with the series colour in a mark beside them.
- **A limit, a floor or a budget is a dark tick or a dashed line**, not a colour.
  A count that isn't final is hatched.
- In a card with room, the words sit beside the plot.
- **2026 dollars never replace a published figure.** With "Adjust for inflation" on, the
  second amount follows the first, after "≈", smaller and muted (`.rbl-now`). A chart over several years is drawn a second time and its heading says so
  (`components/charts/today.ts`). Nothing moves or changes while the switch is off.

## Shapes and surfaces

- Cards are flat: white, a faint 1px border, 14–16px corners, no drop shadow.
  Shadows are for things that float, such as menus.
- **Status lives in the box, not on its edge.** A warning or a finding is a
  tinted panel with a 1px border of the same family. No thick coloured stripe
  down the side of a card, callout or list item. A quotation's left rule is the
  one exception, because that is how readers know a quote.
- Tables are tables: a caption saying what and where from, sentence-case
  headings, right-aligned figures, hairline rows. On a phone they stack
  (`.rbl-stack`), one labelled block per row.

## Depth

Two levels only. A card sits on the page with its border and no shadow, or a
hairline one (`--rbl-shadow`). The first card on a page may overlap the edge of
the band above it; that is the one overlap. Something that floats over the page, such as a
menu, a sticky jump bar or a popover, gets one soft shadow. Nothing is nested
more than two boxes deep.

## Structure

- Every page opens the same way (`components/PageShell.tsx`): a band in the
  topic's colour with the title, one or two sentences, and under them the
  topic's name as a button that opens the menu there. The "In plain English"
  card (`components/PlainCallout.tsx`) comes first and overlaps the band. Its
  terms sit beside the text on a wide screen and below it on a phone.
- Every page ends with the topic's other pages (`components/TopicScope.tsx`),
  so a reader who has finished one can see what is next to it.
- A heading speaks for itself. **No kicker or eyebrow label above a heading**,
  and no section numbers unless the order itself matters.
- Data that belongs with a heading, such as a fund code, a meeting's status or
  a date, goes after it or in it, not above it.
- Long pages get an "On this page" list, beside the topic button: pass `contents` to `PageShell` and it lists the page's section headings (`components/OnThisPage.tsx`). A page with its own layout can build one by hand, as `/tax-cap-letter/` does.
- A page with a lot to look up leads with the one thing most readers came for, and folds the rest in one list
  (`components/Fold.tsx`). Each closed line gives its section's main fact, so a reader can often skip opening it.
  `/campaign-finance/` is the example: pick a person, then their panel, then the list.
- Unofficial material stays labelled, in words: "Tentative", "forecast",
  "calculated", "machine transcript".

## The menu

`web/lib/site-menu.ts` holds it and `web/components/SiteNav.tsx` draws it. Nine
topics at most, each a word a resident would use, with a hint that fits one line on a phone. A topic has two to five headed
sections of two to five pages. A new page goes in the section where someone who
doesn't know the site would look; if none fits, rethink the sections before
adding a tenth topic. `web/scripts/verify-menu.mjs` checks the shape and
`web/scripts/menu-checks.mjs` drives it by mouse and keyboard.

- One list, three layouts: a bar with panels on a wide screen, topics beside
  their pages on a laptop or tablet, and a full-screen list on a phone.
- A topic opens on a click or a tap, never by pointing at it.
- The masthead slides back in when a reader scrolls up.

## The home page

In order: the Town and a search; one thing to try, the Town tax card; what is
happening at Town Hall; the 2027 budget; and the nine topics.

Each topic leads with one figure (`web/lib/home-facts.ts`). A figure there is
worked out from the data its own page uses, links to the page that states it,
and is worked out again by `web/scripts/verify-home.mjs`. If a topic has no
figure that can pass that, it shows its hint instead. Choose one that makes a
resident want the page behind it, and that can't be mistaken for another figure
on the home page.

## Access and words

- WCAG 2.2 AA is the target (`.claude/references/accessibility-baseline.md`):
  text contrast at least 4.5:1, a visible focus ring, and tap targets at least
  24 by 24 pixels unless the link sits in a line of text.
  `web/scripts/audit-targets.mjs` measures the targets, and
  `web/scripts/a11y-checks.mjs` holds every page to the rest on each pull request.
- What no tool catches, so check it by hand on a new control: a button that shows
  which choice is picked says so too (`aria-pressed`); a count that changes as a
  reader filters is a `role="status"`; a field's outline is at least 3:1
  (`--rbl-field-edge` does this for every field in a page); a chart has its
  figures in a table or beside it; and a pop-up can be read in dark mode, stays
  open under the pointer and closes with Escape (`InfoTip`, `Term`).
- `/accessibility/` tells readers what the site does and where it falls short.
  Change it when either changes.
- Interface words follow `.claude/references/ux-writing.md`. A link says where
  it goes; a button says what it does. When live data fails to load, say what
  happened, why if known, and what is still on the page, and offer to try
  again (`web/components/LoadError.tsx`). Never show a status code or a raw
  error on its own.
- A page is built once and read for days, by people anywhere. Anything worked
  out from today's date waits until the page has loaded (`useEffect`), and
  numbers and dates name their style: `toLocaleString('en-US')`. Otherwise the
  browser's words differ from the built ones and React draws the page twice.
  `web/scripts/wake-checks.mjs` opens every page 400 days on, in Tokyo, in German.

## On a phone

- Design at 390px first, then check 1280px.
- Multi-column grids drop to one column on a phone. Tables stack into
  labelled blocks (`.rbl-stack`) below 560px, so nothing scrolls sideways.
- No sideways scroll on any page at 320px.
- Tap targets at least 24 by 24 pixels, as above; give primary buttons 44px
  where there is room.
- Under reduced motion nothing moves, and nothing waits on an animation to
  appear.

## Icons

From `lucide-react`, at 14–24px with a 2–2.25 stroke, beside words, never
instead of them, and never in a tinted square of their own. Each topic has one
icon, the same everywhere (`components/TopicIcon.tsx`). No emoji and no Unicode symbols as icons. Arrows in link text
(→, ↗) are typography and stay.

## Do not add

Anything the brief does not ask for: extra banners, badges, rows of statistics,
promo cards, gradients, glass, confetti, decorative illustrations, or photos anywhere but
the home page's banner. The two exceptions below were asked for, and each has its rules.
When a page feels empty, the fix is a clearer sentence, not more chrome.

### Holiday decorations and the easter eggs

Holiday decorations (`components/Festive.tsx`) and everything else a reader can type keep to
these rules. The rest are four shows, `/tomcat`, `/snow`, `/midnight` and `/duck`
(`Flyby.tsx`, `Snowfall.tsx`, `Midnight.tsx` and `BigDuck.tsx`), one for each Town Board
member, by last name (`BoardShow.tsx`), and two hats, `/history` and `/chamber`
(`HatTip.tsx`).

- On a holiday's own days a string of shapes goes up along the masthead by itself
  (`onItsOwn` in `web/lib/holidays.ts`): Christmas and New Year's from the day before, a
  Jewish holiday from sundown to sundown, and the season's greetings on the days between
  them in December. A holiday of one day comes before one that lasts a week, and two alike
  take turns, so none is always second.
- What goes up by itself is only that string. Nothing on the page moves to make room, and
  the drawings are fetched once the page is idle. Display settings and the icon in the
  footer turn it off, and it stays off. It starts off for a reader who saves data or asks
  for more contrast, and is never in the iPhone app's web view.
- A reader says how much of it they want. The first time they see a holiday's string, a
  small card in the corner asks (`components/AskEffects.tsx`): Full, A little or Off, the
  same words as in Display settings. "A little" is a few shapes in the corner, or only the
  candles, and nothing moves. The answer goes for the weather drawing too. The card asks
  once on a device, comes after the string has gone up, blocks nothing, takes no focus and
  never closes by itself. Closing it changes nothing. No other card may open unasked.
- The commands stay a surprise, and no page mentions them. `/festive` also decorates the
  search box, and opens a note that says what it is, when it falls and how to take it down.
- Decorations never cover words, never take a click, and clear away while the masthead
  follows a reader up the page.
- Everything stops within five seconds. Decorations then hold still, and the plane is gone.
  A few shows run longer, because a reader asked for them: snow for twelve seconds, the New
  Year's ball for fourteen, and the rest for nine or less. A button in
  each one's note stops it. Under reduced motion nothing moves at all, and the note has a
  still picture instead.
- A show plays in front of the words, and closes the menu so that it can be seen. On a phone
  a note fills the foot of the window, so what plays there stays above it
  (`web/lib/note-height.ts`). One note is open at a time.
- One show comes by itself. At midnight on New Year's Eve in Riverhead the ball drops for a
  reader who has a page open and the decorations on Full. It takes under five seconds, opens
  no note and is never late, as it would be on a computer that wakes up the next morning.
  Nothing else may pass in front of words unasked.
- Every Town Board member in office has one, or none does. They all have the same form: a
  drawing, two or three sentences, the minutes they come from, how the Board votes and a
  button for the next member. The drawing is a thing, never a likeness. Nothing is about a
  vote, a party or a private life, and each note says that the member has no part in this
  site. A member's command stops on the last day of their term.
- A hat is for a group in Riverhead. It sits on the "RB" in the masthead, clear of the
  letters, until the reader takes it off or closes the tab. Its note names the group, links
  its site and says that the group has no part in this one. The hats are drawn here: no
  group's logo is used.
- They are drawn flat, in their own colours, with no emoji and no confetti, and no
  flag that could be a country's.
- Solemn days are treated as solemn. Nothing goes up by itself on Yom Kippur or Memorial
  Day, and the footer offers neither. Asked for, Yom Kippur is one still candle and Memorial
  Day is poppies that don't move. Jewish fast days and days of mourning are left out.
- A community's greeting says only what a linked source says about it here, in its own
  words where it has them, marked with the language.
- Kwanzaa's symbols appear only by themselves. The people who set out the holiday ask that
  they not be mixed with others (officialkwanzaawebsite.org).

### Riverhead's weather

The top of each page shows the weather in Riverhead (`components/Weather.tsx`), from the
National Weather Service's latest report, with a line under it that leads to `/weather/`
(`components/WeatherLink.tsx`). It is there to be noticed once and then forgotten:

- It is a real report or nothing. A blank or old one draws nothing, and no page says so
  except Display settings, which gives the words, the time and the station. It is the closest
  airport's report, unless only the next one sees rain or snow. Then it is that one's, and
  the line under it says "nearby".
- It is slight. A few pale shapes, close to the ground's color, to the right of the title
  and gone before most of the words. No weather changes the top of a page by more than
  0.45% on average or over more than 6% of it, which `web/scripts/weather-checks.mjs`
  measures. Fog is not drawn through rain.
- Every word in front of it meets 4.5 to 1. On the home page it is over the map of the
  Town, where there are no words.
- It moves only on the first page of a visit, slows down and stops in less than three
  seconds. On every other page it is still from the start, and it never moves under reduced
  motion. Nothing flashes: lightning is a drawing.
- Snow should look like snow: white flakes, some close and some far off, each falling its own
  way with the wind. It has just under five seconds, on the first page of a visit or the
  first one after it begins. A flake may fall behind a word but never rests there.
- The line under it is one short line from the start, so nothing moves when the news comes:
  the weather, or the most serious warning on land and how many more. It has no color of its
  own, only a small mark for a warning. When the warnings can't be asked for it doesn't
  mention them.
- It is flat, in the topic's own tokens, so it follows dark mode and Riverhead's colors.
- "A little" in Display settings, or in the question above, keeps the drawing and stops it
  moving. "Off" hides it and the line.
- It and the line are off for readers who save data or ask for more contrast, and never in
  the iPhone app's web view.

## How a change is checked

1. Build it with the real copy and the real figures, never placeholder text.
2. Look at it at 1280px and 390px wide (Playwright is installed), with the
   menus open and a keyboard focus showing.
3. Fix everything that pass shows, check once more, and stop.

`npm run verify` runs `web/scripts/verify-design.mjs`, which fails the build
on an emoji in the source, an uppercase label, a thick side stripe, or a built
page that no longer loads the typeface.

## Prompts for agents

For a design agent, or for Claude building a page here:

- "Build a page that explains <topic> to a Riverhead resident on a phone. Use
  the tokens, type and card rules in this file. Lead with the one figure that
  matters and its source document."
- "Add a table of <figures> with a caption that says what it shows and where
  it comes from, right-aligned numbers, and the `.rbl-stack` layout on a phone."
- "Show this status as a tinted panel of the matching family, in words, with
  no side stripe and no icon standing in for the word."

Every figure in a generated screen still has to come from an official record
(see `CLAUDE.md`); an agent's sample numbers are placeholders and never ship.
