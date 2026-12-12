// The Town's 2003 Comprehensive Plan beside its 2024 update, for
// /comprehensive-plans/.
//
// Every quote is checked by scripts/verify-comprehensive-plans.mjs against a
// kept excerpt of its plan in etl/data/comprehensive-plans/. Page numbers are
// PDF pages of the files the Town posts on its Comprehensive Plans page; in the
// 2024 file they match the printed page numbers. The term counts were made by
// this site from the PDFs' text (the 2003 plan without its appendices) and are
// a rough guide to emphasis, not a measure of policy.
//
// No imports, so the verify script can load this file directly.

export const TOWN_PAGE = 'https://www.townofriverheadny.gov/448/Town-of-Riverhead-Comprehensive-Plans'

export const PLANS = {
  p03: {
    title: 'Town of Riverhead Comprehensive Plan',
    date: 'November 2003',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/2982',
    pages: '353 pages, plus 168 pages of appendices',
    by: 'the Town Planning Board and Planning Department with Abeles Phillips Preiss & Shapiro',
    excerpt: 'comprehensive-plan-2003-excerpt.txt',
  },
  p24: {
    title: 'Town of Riverhead Comprehensive Plan Update',
    date: 'adopted September 4, 2024 (Resolution 2024-760)',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/3243',
    pages: '210 pages',
    by: 'BFJ Planning for the Town',
    excerpt: 'comprehensive-plan-2024-excerpt.txt',
  },
} as const
export type PlanKey = keyof typeof PLANS

/** The 2003 plan's words, by PDF page. */
export const Q03 = {
  statute: { page: 1, text: "Pursuant to section 272-a of the town law" },
  compact: { page: 37, text: "Goals and policies stated throughout the plan have been devised to protect open space and farmland, while concentrating development into compact nodes." },
  greenbelt: { page: 37, text: "The Town's agricultural greenbelt should be preserved to the greatest extent possible, through the use of cluster subdivisions, transfer of development rights, purchase of development rights, and other preservation mechanisms." },
  buildout: { page: 32, text: "would reduce the anticipated buildout by roughly 4,000 housing units and would lower the saturation population of the Town by over 8,000 year-round residents." },
  pop2000: { page: 33, text: "from 23,011 in 1990 to 27,680 in 2000" },
  apz: { page: 45, text: "All parcels in the Agricultural Protection Zone (APZ), Residence A-80 (RA-80), Residence B-80 (RB-80), and Residence AB-80 (RAB-80) districts shall have an as-of-right density of 80,000 square feet." },
  tdr: { page: 50, text: "Implement a Transfer of Development Rights (“TDR”) program to reduce development pressure on Riverhead’s APZ and certain parcels zoned RAB-80, north of Sound Avenue." },
  preserved: { page: 55, text: "the two programs have led to the preservation of over 100 parcels amounting to 5,000 acres." },
  downtown: { page: 127, text: "Emphasize downtown as the civic, cultural, specialty shopping and historic center of Riverhead." },
  route58: { page: 127, text: "Emphasize destination retail in the Route 58/Tanger Mall area, as a way to absorb future retail demand, to provide needed services, and bolster the Town’s tax base." },
  epcal: { page: 215, text: "Concentrate major office and industrial development in Enterprise Park." },
  industrial: { page: 216, text: "The industrially zoned areas located between the LIE and the Enterprise Park should continue to allow moderate-size industrial and warehouse development." },
  housing: { page: 235, text: "Continue to provide a variety of housing opportunities for low- and moderate-income households in Riverhead." },
  density: { page: 37, text: "Higher-density housing should be concentrated around the downtown areas, hamlet centers, and upon appropriate parcels in the vicinity of the proposed Destination Retail District." },
  wildfire: { page: 98, text: "Protect properties from risk of damage and persons from risk of injury as a result of wildfires." },
  sprawl: { page: 223, text: "Limit commercial sprawl and improve the aesthetic quality of the Town’s business districts." },
  flooding: { page: 90, text: "Limit risk of personal injury or property damage by addressing flooding concerns throughout the Town, but particularly along the Peconic River." },
} satisfies Record<string, { page: number; text: string }>

/** The 2024 update's words, by page. */
export const Q24 = {
  firstUpdate: { page: 8, text: "marking the first update since the adoption of the previous plan in 2003." },
  snapshot: { page: 8, text: "This document is intended to capture the existing conditions and priorities as of the adoption date in 2024." },
  vision: { page: 11, text: "Our vision for the Town of Riverhead is a vibrant and sustainable community that balances economic growth, environmental stewardship, and quality of life for all residents." },
  pop2020: { page: 32, text: "In 2020, Riverhead’s population was 35,902 people." },
  tdrMarket: { page: 12, text: "Improve the marketplace for the Transfer of Development Rights (TDR) program." },
  townPdr: { page: 91, text: "As of 2021, the Town has invested $52 million in the purchase of development rights for properties in active agricultural production, preserving over 1,500 acres of farmland." },
  countyPdr: { page: 91, text: "About 6,000 acres of farmland in Riverhead have been preserved by the Suffolk County PDR Program" },
  agResilience: { page: 12, text: "Cultivate agricultural resilience and innovation for a sustainable future." },
  agritourism: { page: 12, text: "Support agritourism as a sustainable income source, balancing economic growth and community well-being." },
  downtown: { page: 12, text: "Emphasize Downtown as the civic, cultural, specialty shopping, and historic center of Riverhead." },
  route58: { page: 12, text: "Enhance the Route 58 corridor to create a more attractive destination, improve accessibility, and cultivate a hospitable environment for regional and local traffic." },
  epcal: { page: 12, text: "Continue to promote economic development opportunities in the Enterprise Park (EPCAL) area, while creating a framework to assure potential negative impacts are addressed." },
  industrial: { page: 12, text: "Encourage appropriately scaled and designed development in industrial areas that better aligns with the character and needs of the surrounding areas." },
  housing: { page: 12, text: "Continue to promote housing affordability and the availability of quality affordable and workforce housing in Riverhead and throughout the region." },
  ownership: { page: 12, text: "Support creation and protection of homeownership for workforce households." },
  fiscal: { page: 12, text: "Balance fiscal and community benefits when considering new development and zoning decisions." },
  renewables: { page: 13, text: "Embrace renewable energy sources to achieve the State’s targets of 70% renewable sources by 2030 and 100% zero-emission electricity by 2040." },
  flooding: { page: 13, text: "Mitigate the effects of flooding, sea level rise, and storm surge." },
  downtownClimate: { page: 61, text: "Climate change and the prospect of higher sea levels and stronger storms presents a significant threat to the future of Downtown Riverhead." },
  patternBook: { page: 196, text: "It is recommended that the Pattern Book be formally included in the zoning code" },
  tdrResult: { page: 93, text: "Over 300 acres have been preserved through the program, and about 265 TDR credits have been redeemed, including 171 credits for residential development and 94 credits for commercial development." },
  tdrNeed: { page: 98, text: "This goal addresses the need to bolster the effectiveness of Riverhead’s TDR program, focusing on creating a more robust marketplace to encourage TDR participation." },
} satisfies Record<string, { page: number; text: string }>

/** How each plan's words stand on one subject, and this site's reading of the difference. */
export type Theme = { id: string; title: string; then: (keyof typeof Q03)[]; now: (keyof typeof Q24)[]; change: string; links?: { label: string; path: string }[] }
export const THEMES: Theme[] = [
  {
    id: 'purpose',
    title: 'What each plan set out to do',
    then: ['compact', 'buildout'],
    now: ['vision', 'fiscal'],
    change: 'The 2003 plan was a growth-control plan. Its central act was rezoning: larger lots across much of the town to cut how many homes could ever be built, with development steered into compact centers. The 2024 update keeps the compact-centers idea but sets out to balance growth with other aims, among them housing people can afford, the Town’s finances and sustainability.',
  },
  {
    id: 'farmland',
    title: 'Farmland',
    then: ['greenbelt', 'apz', 'tdr', 'preserved'],
    now: ['tdrMarket', 'tdrNeed', 'tdrResult', 'townPdr', 'countyPdr', 'agResilience', 'agritourism'],
    change: 'The 2003 plan built the tools: the Agricultural Protection Zone with one home per 80,000 square feet, and a program for selling development rights from farms to builders elsewhere. Twenty years on, the update’s first two farmland goals are about making that program work better, and it reports what the program has done so far. It adds goals the 2003 plan did not have, on farm resilience and on managing agritourism.',
    links: [{ label: 'Transfer of development rights', path: '/tdr/' }, { label: 'Preserved land', path: '/preserved-land/' }],
  },
  {
    id: 'housing',
    title: 'Housing',
    then: ['housing', 'density'],
    now: ['housing', 'ownership'],
    change: 'In 2003, housing for lower-income households was one element among eleven, and the plan’s land use map was mainly about limiting how many homes could be built. In 2024 housing is the first chapter with goals of its own, and “workforce housing” appears 27 times in the update against once in the 2003 plan. The update also ties the development-rights program to housing: rights bought from farms would let builders add homes in town centers.',
    links: [{ label: 'Community Housing Plan', path: '/housing-plan/' }],
  },
  {
    id: 'downtown',
    title: 'Downtown',
    then: ['downtown'],
    now: ['downtown', 'patternBook', 'downtownClimate'],
    change: 'The downtown goal is almost word for word the same in both plans. What is new in 2024 is the Pattern Book, the 2021 design guide the update says should be written into the zoning code, and the warning that climate change threatens Main Street’s future. River flooding downtown was already a concern in 2003; rising seas were not.',
    links: [{ label: 'Downtown Pattern Book', path: '/pattern-book/' }, { label: 'Downtown Arts District', path: '/arts-district/' }, { label: 'Town Square', path: '/town-square/' }],
  },
  {
    id: 'route58',
    title: 'Route 58',
    then: ['route58', 'sprawl'],
    now: ['route58'],
    change: 'The 2003 plan wanted big-box “destination retail” at the west end of Route 58 to capture shoppers and taxes, and less commercial zoning elsewhere. By 2024 the corridor is built, and the goal turns to making it more attractive and easier to get around.',
  },
  {
    id: 'epcal',
    title: 'EPCAL and industry',
    then: ['epcal', 'industrial'],
    now: ['epcal', 'industrial'],
    change: 'Both plans send major industry to the former Grumman site at Calverton. The 2003 plan concentrates it there; the 2024 update adds a condition, a framework to deal with its negative effects. On other industrial land, the 2003 plan supports warehouses between the expressway and Enterprise Park, while the update asks for development that is scaled to fit its neighbors.',
    links: [{ label: 'EPCAL at Calverton', path: '/epcal/' }],
  },
  {
    id: 'climate',
    title: 'Climate, energy and flooding',
    then: ['flooding', 'wildfire'],
    now: ['renewables', 'flooding', 'downtownClimate'],
    change: 'This is the clearest difference. The 2003 plan dealt with flooding along the Peconic River and wildfire in the Pine Barrens as hazards of the place as it was. It does not use the phrases “climate change” or “sea level rise”. The 2024 update gives the subject a chapter of its own, Sustainability and Resilience, with goals on renewable energy, flooding and sea level rise, and emergency preparedness.',
  },
]

/** How often each plan uses a term: this site's count of the PDF text, case ignored. */
export const TERMS: { term: string; then: number; now: number }[] = [
  { term: 'climate change', then: 0, now: 36 },
  { term: 'sea level rise', then: 0, now: 15 },
  { term: 'resilience, resilient', then: 0, now: 50 },
  { term: 'solar', then: 0, now: 61 },
  { term: 'workforce housing', then: 1, now: 27 },
  { term: 'affordable', then: 28, now: 66 },
  { term: 'Pattern Book', then: 0, now: 35 },
  { term: 'transfer of development rights, TDR', then: 111, now: 240 },
  { term: 'Enterprise Park, EPCAL', then: 114, now: 86 },
  { term: 'Pine Barrens', then: 70, now: 50 },
  { term: 'golf', then: 54, now: 30 },
  { term: 'Tanger', then: 38, now: 16 },
  { term: 'wine', then: 62, now: 27 },
]
export const WORDS = { then: 122166, now: 105204 }
