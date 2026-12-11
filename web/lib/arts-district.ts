// Riverhead's downtown Arts District, for /arts-district/.
//
// The district is the "Riverhead Arts District Law", Town Code Chapter 301,
// Article XXXVI, adopted in 1997. ecode360, which publishes the Town Code,
// refuses automated reading, so the article's terms here were read from a
// mirror of the code and the page says so. Every quote from a Town plan is
// checked by scripts/verify-arts-district.mjs against a kept excerpt of that
// plan in etl/data/arts-district/. News reports, research and the guest column
// that prompted the page are linked and labelled as such.
//
// No imports, so the verify script can load this file directly.

export type DocKey = keyof typeof DOCS
export const DOCS = {
  plan2003: {
    title: 'Comprehensive Plan, Chapter 6 (Business Districts), November 2003',
    url: 'https://townofriverheadny.gov/DocumentCenter/View/972/Chapter-6-Business-Districts-Element-PDF',
    excerpt: 'comprehensive-plan-2003-ch6-excerpt.txt',
  },
  plan2024: {
    title: 'Comprehensive Plan Update, adopted September 4, 2024',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1327/Comprehensive-Plan-Update-Draft-9-4-2024-PDF',
    excerpt: 'comprehensive-plan-2024-excerpt.txt',
  },
  urp2008: {
    title: 'East Main Street Urban Renewal Plan Update, May 2008 draft',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1056/East-Main-Street-Urban-Renewal-Plan---Updated-2008-PDF',
    excerpt: 'urban-renewal-plan-2008-excerpt.txt',
  },
  boa2016: {
    title: 'Brownfield Opportunity Area study, Creative Placemaking Supplement, March 2016',
    url: 'https://townofriverheadny.gov/DocumentCenter/View/477/Riverhead-BOA-Creative-Placemaking-Study-PDF',
    excerpt: 'boa-creative-placemaking-2016-excerpt.txt',
  },
  dri2018: {
    title: 'Downtown Revitalization Initiative application, 2018',
    url: 'https://www.ny.gov/sites/default/files/atoms/files/Riverhead_DRITHREE_app.pdf',
    excerpt: 'dri-application-2018-excerpt.txt',
  },
} satisfies Record<string, { title: string; url: string; excerpt: string }>

/** The Town Code article. Read from a mirror; ecode360 is the official copy. */
export const CODE = {
  name: 'Riverhead Arts District Law',
  cite: 'Town Code Chapter 301 (Zoning), Article XXXVI, sections 301-167 to 301-173',
  url: 'https://ecode360.com/29712481',
  adopted: 'May 20, 1997 (Local Law 6 of 1997), replaced on August 19, 1997 (Local Law 10 of 1997)',
}

/** Plan quotes. Each text must appear in its document's kept excerpt. */
export const QUOTES = {
  overlay: { doc: 'plan2024', page: '26', text: 'Arts District: This overlay district is mapped in the central business district to help with the revitalization of the downtown area. It allows for unused floor space on upper floors to be used for art and cultural resources, together with living accommodations for artists.' },
  law1997: { doc: 'plan2003', page: '6-23', text: 'In 1997, the Town passed the "Riverhead Arts District Law," which permitted studios, galleries, and ancillary artist housing in a portion of the downtown area.' },
  goal: { doc: 'plan2003', page: '6-23', text: 'Promote housing revitalization and artist housing.' },
  expand: { doc: 'plan2003', page: '6-23', text: 'Expand the boundaries of the downtown Arts District, to include the entire downtown area and allow greater flexibility in artist housing, studios, and galleries.' },
  homeFirst: { doc: 'plan2003', page: '6-23', text: 'artists generally choose their place of residence first, and the presence of a studio space is a secondary factor.' },
  taxFreeze: { doc: 'plan2003', page: '6-23', text: 'For landlords with artist tenants, real estate taxes could be frozen for the first five years and then undergo a five-year graduated return to the proper level' },
  renovation: { doc: 'plan2003', page: '6-23', text: 'renovation agreements, where artists would pay a lower rent in exchange for renovations on their living space.' },
  certify: { doc: 'plan2003', page: '6-24', text: 'Expand the definition of an "artist" to include persons practicing any of the applied arts, and eliminate Town Board approval of artist certification.' },
  bureaucracy: { doc: 'plan2003', page: '6-24', text: 'Town Board approval of artist certification creates an unnecessary level of bureaucracy to the artist certification process and potentially discourages artists from coming into Town.' },
  rifta: { doc: 'plan2003', page: '6-18', text: 'a performing arts and fine arts center that has helped to sustain the redevelopment of Downtown Riverhead as an arts district.' },
  publicArt: { doc: 'plan2003', page: '6-18', text: 'Commission public art installations, providing work for local artists and making Riverhead identifiable as an artistic center to the occasional visitor' },
  plan1993: { doc: 'urp2008', page: '', text: 'the concurrent use of studio and artist residences in accordance with the following criteria: 1) artists be certified by an independent board, 2) the studio be the principal use with an accessory residential use occupying an area no less than 900 square feet, and 3) the studio may include a gallery.' },
  strategy2000: { doc: 'urp2008', page: '', text: 'Promote housing revitalization and artist housing' },
  popUp: { doc: 'boa2016', page: '', text: 'To mitigate the lack of permanent tenants, attract pop-up galleries or studios' },
  virtuous: { doc: 'boa2016', page: '', text: 'Their presence makes the streets safer, and tenancy increases property safety.' },
  alive: { doc: 'dri2018', page: '', text: 'Alive on 25 Street Festival (which drew 7,000 visitors four times for the previous three summers)' },
  crossing: { doc: 'dri2018', page: '', text: 'Peconic Crossing: 45 workforce and affordable apartment units, focused on attracting artists' },
} satisfies Record<string, { doc: DocKey; page: string; text: string }>

export type LinkKey = keyof typeof LINKS
/** News reports, research and other places, each labelled on the page for what it is. */
export const LINKS = {
  column: { title: 'Jeanne Fallot, “Riverhead’s 30-year-old arts district vision can still come alive”, RiverheadLOCAL guest column, December 11, 2026', url: 'https://riverheadlocal.com/2026/12/11/riverhead-arts-district-vision-can-still-come-alive/' },
  fizzled2018: { title: 'RiverheadLOCAL, June 19, 2018: “You gotta have art: hopes for downtown revitalization still pinned on the arts”', url: 'https://riverheadlocal.com/2018/06/19/you-gotta-have-art-hopes-for-downtown-revitalization-still-pinned-on-the-arts/' },
  crossing2018: { title: 'RiverheadLOCAL, June 1, 2018: “Downtown workforce housing project draws 901 applicants for 45 apartments”', url: 'https://riverheadlocal.com/2018/06/01/downtown-workforce-housing-project-draws-901-applicants-for-45-apartments/' },
  dri2022: { title: 'Governor’s office, December 20, 2022: Riverhead’s $10 million Downtown Revitalization Initiative projects', url: 'https://www.governor.ny.gov/news/governor-hochul-announces-transformational-projects-riverhead-part-10-million-downtown' },
  eea2025: { title: 'RiverheadLOCAL, September 15, 2025: “East End Arts finds temporary home next to Riverhead Town Hall”', url: 'https://riverheadlocal.com/2025/09/15/east-end-arts-finds-temporary-home-next-to-riverhead-town-hall/' },
  eea2026: { title: 'RiverheadLOCAL, April 14, 2026: “Here’s what’s in store for the East End Arts campus as Riverhead’s Town Square takes shape”', url: 'https://riverheadlocal.com/2026/04/14/heres-whats-in-store-for-the-east-end-arts-campus-as-riverheads-town-square-takes-shape/' },
  vail2026: { title: 'Greater Long Island, 2026: “Jazz Loft takes ownership of Riverhead’s Vail-Leavitt Music Hall”', url: 'https://greaterlongisland.com/jazz-loft-takes-ownership-of-riverheads-vail-leavitt-music-hall/' },
  suffolk2013: { title: 'RiverheadLOCAL, March 3, 2013: “A spectacular gala reopening for Riverhead’s Suffolk Theater”', url: 'https://riverheadlocal.com/2013/03/03/a-spectacular-gala-reopening-for-riverheads-suffolk-theater/' },
  townLaw261b: { title: 'New York Town Law section 261-b (incentive zoning)', url: 'https://www.nysenate.gov/legislation/laws/TWN/261-B' },
  townLaw262: { title: 'New York Town Law section 262 (zoning districts)', url: 'https://www.nysenate.gov/legislation/laws/TWN/262' },
  nea2024: { title: 'National Endowment for the Arts, October 31, 2024: new research on arts engagement and social connectedness', url: 'https://arts.gov/news/press-releases/2024/new-research-explores-arts-engagement-and-social-connectedness' },
  nea94: { title: 'National Endowment for the Arts, Research Note 94: volunteering and performing arts attendance (2007)', url: 'https://www.arts.gov/sites/default/files/94.pdf' },
  placemaking: { title: 'Ann Markusen and Anne Gadwa, Creative Placemaking (National Endowment for the Arts, 2010)', url: 'https://www.arts.gov/sites/default/files/CreativePlacemaking-Paper.pdf' },
  siap2017: { title: 'University of Pennsylvania Social Impact of the Arts Project, Culture and Social Wellbeing in New York City (2017)', url: 'https://www.nyc.gov/assets/neon/downloads/culture_social_wellbeing_nyc_03102017.pdf' },
  aep6: { title: 'Americans for the Arts, Arts and Economic Prosperity 6 (2023)', url: 'https://aep6.americansforthearts.org/' },
  gentrification: { title: 'Grodach, Foster and Murdoch, “Gentrification, displacement and the arts”, Urban Studies (2018)', url: 'https://research.monash.edu/en/publications/gentrification-displacement-and-the-arts-untangling-the-relations/' },
  patchogue: { title: 'Artspace, Patchogue Lofts case study (2019)', url: 'https://www.artspace.org/sites/default/files/downloads/2019_Patchogue_v1_16Dec19.pdf' },
  peekskill: { title: 'City of Peekskill, Artists District', url: 'https://www.cityofpeekskillny.gov/492/Artists-District' },
} satisfies Record<string, { title: string; url: string }>

/** Thirty-odd years of the idea. `quote` names a plan quote shown with the entry. */
export const TIMELINE: { when: string; what: string; quote?: keyof typeof QUOTES; links?: LinkKey[]; source?: string }[] = [
  { when: '1993', what: 'The East Main Street Urban Renewal Plan recommends letting artists live where they work downtown. The 2008 update summarizes it as recommending', quote: 'plan1993' },
  { when: 'May and August 1997', what: 'The Town Board adopts the Riverhead Arts District Law, an overlay on the downtown core. East End Arts’ then director is credited with persuading a reluctant Board.', links: ['fizzled2018'], source: 'Town Code Article XXXVI' },
  { when: 'August 2000', what: 'The Town adopts the Revitalization Strategy for Downtown Riverhead. One of its goals, as the 2008 Urban Renewal Plan Update lists them:', quote: 'strategy2000' },
  { when: 'November 2003', what: 'The Comprehensive Plan asks the Town to widen the district to all of downtown, give landlords of artists a tax incentive, and hand artist certification from the Board to Town staff.', quote: 'expand' },
  { when: 'November 2004', what: 'The new Main Street zoning (DC-1) allows art galleries and studios outright, and artists’ studios of up to 1,000 square feet as an accessory use.', source: 'Town Code section 301-141, Local Law 45 of 2004' },
  { when: 'March 2016', what: 'A creative placemaking study for the Peconic River corridor suggests filling empty storefronts with pop-up galleries and studios.', quote: 'popUp' },
  { when: '2018', what: 'Peconic Crossing opens on West Main Street with 45 apartments; the Town asked that artists be given preference, and 901 households applied. The Town’s application for State downtown money that year counts it among projects under way.', quote: 'crossing', links: ['crossing2018'] },
  { when: 'June 2018', what: 'A RiverheadLOCAL review of the record concludes that revitalization through the arts had largely stalled.', links: ['fizzled2018'] },
  { when: 'December 2022', what: 'Riverhead’s $10 million State Downtown Revitalization Initiative award includes $250,000 for a public art program and $2 million for the Suffolk Theater.', links: ['dri2022'] },
  { when: 'September 2024', what: 'The Board adopts the Comprehensive Plan Update, which describes the Arts District as it has stood since 1997.', quote: 'overlay' },
  { when: 'September 2025', what: 'East End Arts moves its school and offices to a temporary home beside Town Hall while its Main Street campus is rebuilt for the Town Square.', links: ['eea2025', 'eea2026'] },
  { when: 'December 11, 2026', what: 'A guest column in RiverheadLOCAL by a downtown artist and resident asks the Town to revisit the 1997 law and the 2003 recommendations.', links: ['column'] },
]

/** The 2003 plan's three recommendations and what this site found came of them. */
export const RECOMMENDATIONS: { policy: string; asked: keyof typeof QUOTES; detail?: keyof typeof QUOTES; status: string }[] = [
  { policy: 'Policy 6.9A', asked: 'taxFreeze', detail: 'renovation', status: 'No incentive found. A tax break of this kind needs a basis in State law, and the plan did not name one.' },
  { policy: 'Policy 6.9B', asked: 'expand', detail: 'homeFirst', status: 'Not done. The 2024 plan still describes the district as mapped in the central business district.' },
  { policy: 'Policy 6.9C', asked: 'certify', detail: 'bureaucracy', status: 'Not done, as far as this site can tell from the published code. The Board still certifies each artist by resolution.' },
]

/** Options for widening the overlay, each with its legal footing and its cost. */
export const OPTIONS: { title: string; how: string; tradeoff: string; links?: LinkKey[] }[] = [
  {
    title: 'Widen the map',
    how: 'Amend Article XXXVI by local law, after a public hearing, to cover all of downtown, as the 2003 plan proposed. Overlays are drawn under the Board’s ordinary power to set districts.',
    tradeoff: 'Few people are likely to object, since the overlay only adds allowed uses. On its own it changes little unless the other barriers come down too.',
    links: ['townLaw262'],
  },
  {
    title: 'Let staff certify artists',
    how: 'Replace Board certification by resolution with an application reviewed by Town staff or an independent panel, as the 1993 plan first proposed, and add the applied arts (pottery, jewelry, graphic design) to the definition.',
    tradeoff: 'Faster and less political. Someone still has to decide who counts as an artist; Peekskill, whose artists district dates from the early 1990s, uses a certification committee.',
    links: ['peekskill'],
  },
  {
    title: 'Trade bonuses for artist space',
    how: 'State law lets a town grant extra height or floor area in a district named in its zoning, in return for a community benefit. Affordable studios or live/work units could be that benefit.',
    tradeoff: 'This runs into the downtown height debate: the Pattern Book argues for four stories, and a bonus story is the kind of trade Board members have floated. The law also requires the Town to study the effects first.',
    links: ['townLaw261b'],
  },
  {
    title: 'Fill empty storefronts for now',
    how: 'Short leases, low rent and quick permits for pop-up galleries and studios, run with the Business Improvement District and East End Arts, as the 2016 study suggested.',
    tradeoff: 'Cheap and quick, but temporary by design; the study’s idea of a sales tax break on art sales would need State legislation.',
  },
  {
    title: 'Keep it affordable for the people it is meant for',
    how: 'Tie any bonus or incentive to rents artists can pay, as Peconic Crossing did with its artist preference, and count who stays.',
    tradeoff: 'Research finds that arts-led change can raise rents in fast-changing places. Without terms that last, the artists who make a district can be priced out of it.',
    links: ['gentrification'],
  },
  {
    title: 'Measure it',
    how: 'Count attendance and ask visitors whether an event brought them downtown, as the column proposes, and report vacancies and permits each year.',
    tradeoff: 'Small cost. Without it, a district can exist on paper for decades, as this one has, with no record of whether it worked.',
    links: ['column'],
  },
]

/** Research on the arts and community life, with what each can and cannot show. */
export const RESEARCH: { finding: string; caveat: string; link: LinkKey }[] = [
  { finding: 'In a 2024 Census Bureau survey analyzed by the National Endowment for the Arts, 2.7% of adults who went to live arts events said they always felt lonely, against 5.1% of those who did not. 29.8% of attendees said they always had the social support they needed, against 23.4%.', caveat: 'A survey correlation: people who go out to events may already be less isolated.', link: 'nea2024' },
  { finding: 'Holding education and other traits constant, people who attended performing arts events were 3.5 times as likely to volunteer as those who did not, in a 2002 national survey. People who went to sporting events were 2.9 times as likely, which suggests the link is to being out and active in general.', caveat: 'A survey association; it does not show that attending causes volunteering.', link: 'nea94' },
  { finding: 'Among New York City’s lower-income neighborhoods, those with many cultural resources had 18% less serious crime, 14% fewer child abuse and neglect investigations and 5% less obesity than those with few, after controlling for income, race and ethnicity.', caveat: 'The authors write that culture does not “cause” better health or less crime; cultural resources are part of a neighborhood that does well. A big city is not Riverhead.', link: 'siap2017' },
  { finding: 'Arts audiences spend on average $38.46 per person per event beyond admission, on meals, parking and shopping nearby.', caveat: 'From an arts advocacy group’s intercept surveys. It shows where money is spent; it cannot say whether that money would have been spent elsewhere anyway.', link: 'aep6' },
  { finding: '“Creative placemaking” describes artists, local government and businesses working together to give a place its character and draw people to it.', caveat: 'A framework with no measured result of its own. It is the idea behind the 2016 study and the 2022 public art money.', link: 'placemaking' },
]
