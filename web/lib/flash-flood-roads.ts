import RECORDS from '../public/data/flash-flood-roads.json'
import CHECK from '../public/data/flash-flood-check.json'

// Roads in Riverhead that could flash flood, for /flash-flood-roads/. Two files are joined here by id: what official records and
// news reports say has flooded (flash-flood-roads.json, entered by hand) and this site's own check of the ground, which works out
// how deep the water gets, which stretches run beside farms and how much land drains to each (flash-flood-check.json, made by
// etl/flood_roads/). The words and prices behind both are kept in etl/data/flood-roads/records.txt, and
// scripts/verify-flash-flood-roads.mjs checks the page against them.

export const SOURCES = {
  plan: { short: 'the Town’s 2024 plan', label: 'Comprehensive Plan Update, September 2024, pages 119, 120 and 186. Town of Riverhead', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/3243' },
  storms: { short: 'the Weather Service’s storm records', label: 'Storm Events Database, Suffolk County: events 5374418, 125856, 542814, 656317, 719552 and 1377713. National Weather Service', url: 'https://www.ncei.noaa.gov/stormevents/' },
  study: { short: 'Resolution 2026-93', label: 'Resolution 2026-93, asking for a flooding study of Creek and Sound roads. Town Board, January 21, 2026', url: 'https://riverheadny.portal.civicclerk.com/event/6447/files/agenda/10560' },
  october6: { short: 'Resolution 2026-879', label: 'Resolution 2026-879, storm repairs. Town Board, October 6, 2026', url: 'https://riverheadny.portal.civicclerk.com/event/6443/files/agenda/12442' },
  october20: { short: 'Resolution 2026-934', label: 'Resolution 2026-934, drainage repairs, with the contractor’s prices on pages 31 to 33 of the packet. Town Board, October 20, 2026', url: 'https://riverheadny.portal.civicclerk.com/event/6456/files/agenda/12495' },
  december15: { short: 'Resolution 2026-1071', label: 'Resolution 2026-1071, drainage at North Country and North Wading River roads. Town Board, December 15, 2026', url: 'https://riverheadny.portal.civicclerk.com/event/6458/files/agenda/12694' },
  contract: { short: 'the Town’s construction contract', label: 'Annual Construction Contract, Resolution 2025-741. Drainage prices are on page 434 of the packet, drain cleaning on 568, and an engineer’s estimate for a basin on 150 and 151. Town Board, August 19, 2025', url: 'https://riverheadny.portal.civicclerk.com/event/19/files/agenda/296' },
  wetland: { short: 'Resolution 2025-368', label: 'Resolution 2025-368, the Meetinghouse Creek wetland, pages 217 to 222 of the minutes. Town Board, April 15, 2025', url: 'https://riverheadny.portal.civicclerk.com/event/2121/files/agenda/3948' },
  factsheet: { short: 'the project’s fact sheet', label: 'Meetinghouse Creek fact sheet, May 2026. Peconic Estuary Partnership', url: 'https://data.gss.stonybrook.edu/dataset/1eff20a4-baa2-4a55-bbbe-f5aac371a5d7/resource/bd7c5b0b-0082-48c2-8479-56600de43825/download/meetinghouse-creek-fact-sheet-may-2026-1.pdf' },
  rule: { short: 'a 2026 building plan', label: 'Drainage rules on the hotel plan before the Town Board on June 10, 2026', url: 'https://riverheadny.portal.civicclerk.com/event/6609/files/agenda/11996' },
  roll: { short: 'the 2025 assessment roll', label: 'Riverhead’s 2025 assessment roll, as mapped by the State: farm parcels, flood-control lots and Town-owned lots. New York State', url: 'https://nysgeohub.ny.gov/arcgis/rest/services/Parcels/NYS_Tax_Parcels_Public/FeatureServer' },
  buyout: { short: 'FEMA’s grant record', label: 'Hazard mitigation grant DR-1899-0016-R, Town of Riverhead. FEMA', url: 'https://www.fema.gov/openfema-data-page/HMA-Subapplications-v2' },
  claims: { short: 'FEMA’s insurance claims', label: 'Flood insurance claims in community 360805, Riverhead, as of November 16, 2026. FEMA', url: 'https://www.fema.gov/openfema-data-page/nfip-redacted-claims-v3' },
  zones: { short: 'FEMA’s flood map', label: 'National Flood Hazard Layer. FEMA', url: 'https://msc.fema.gov/portal/home' },
  runoff: { short: 'the federal runoff tables', label: 'Technical Release 55, table 2-2b. Natural Resources Conservation Service, 1986', url: 'https://www.govinfo.gov/content/pkg/CZIC-gb980-u73-1986/html/CZIC-gb980-u73-1986.htm' },
  rain: { short: 'NOAA’s rainfall tables', label: 'Atlas 14 rainfall for Riverhead (40.95, −72.67). NOAA', url: 'https://hdsc.nws.noaa.gov/pfds/' },
  cover: { short: 'Maryland’s cover crop program', label: 'Cover crop payments, 2026–2027. Maryland Department of Agriculture', url: 'https://mda.maryland.gov/resource_conservation/Pages/cover_crop.aspx' },
  grg: { short: 'the State’s grant rules', label: 'Green Resiliency Grant, program summary of October 1, 2026. NYS Environmental Facilities Corporation', url: 'https://efc.ny.gov/grg' },
  wqip: { short: 'the State’s water quality grants', label: 'Water Quality Improvement Project program. NYS Department of Environmental Conservation', url: 'https://dec.ny.gov/get-involved/grant-applications/wqip-program' },
  farms: { short: 'the Governor’s announcement', label: 'Climate Resilient Farming awards, April 1, 2026. Governor Kathy Hochul', url: 'https://www.governor.ny.gov/news/governor-hochul-announces-more-25-million-awarded-help-farmers-across-state-combat-impacts' },
  buffers: { short: 'the State’s buyout program', label: 'Blue Buffers. NYS Homes and Community Renewal', url: 'https://hcr.ny.gov/blue-buffers' },
  federal: { short: 'the request', label: 'Request for $5 million, March 27, 2026. Rep. Nick LaLota', url: 'https://lalota.house.gov/sites/evo-subsites/lalota.house.gov/files/evo-media-document/town-of-riverhead-townwide-street-resurfacing-drainage-improvement-project-federal-nexus-letter-1.pdf' },
  danger: { short: 'the National Weather Service', label: 'Turn Around Don’t Drown. National Weather Service', url: 'https://www.weather.gov/safety/flood-turn-around-dont-drown' },
  flash: { short: 'the National Weather Service', label: 'What flash flooding is. National Weather Service', url: 'https://www.weather.gov/phi/FlashFloodingDefinition' },
  report: { short: 'the Town’s stormwater page', label: 'Stormwater Management. Town of Riverhead', url: 'https://www.townofriverheadny.gov/292/Stormwater-Management' },
  tide: { short: 'the Weather Service’s tide records', label: 'Coastal flood impacts for Riverhead. National Weather Service', url: 'https://www.weather.gov/media/okx/coastalflood/Riverhead%20impacts.pdf' },
  local13: { short: 'RiverheadLOCAL', label: 'News: RiverheadLOCAL, January 13, 2024', url: 'https://riverheadlocal.com/2024/01/13/highway-supe-local-roads-flooded-by-heavy-rains-use-caution-if-driving-this-morning/' },
  local10: { short: 'an earlier report', label: 'News: RiverheadLOCAL, January 10, 2024', url: 'https://riverheadlocal.com/2024/01/10/heavy-rains-flood-local-roadways-high-wind-and-coastal-flood-warnings-remain-in-effect/' },
  patch2021: { short: 'Patch', label: 'News: Patch, July 9, 2021', url: 'https://patch.com/new-york/riverhead/flooding-sparks-road-closure-riverhead' },
  patch2024: { short: 'Patch', label: 'News: Patch, August 19, 2024', url: 'https://patch.com/new-york/riverhead/torrential-rain-leads-flooded-roads-reopened-sunday-night' },
  wshu: { short: 'WSHU', label: 'News: WSHU, March 11, 2019', url: 'https://www.wshu.org/news/2019-03-11/disaster-money-favors-the-wealthy-but-not-on-horton-avenue' },
  august19: { short: 'the meeting’s transcript', label: 'Open comments, Town Board, August 19, 2025 (our computer transcript, which can mishear names and figures)', url: 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App/meetings/?meeting=2025-08-19' },
} as const
export type SourceKey = keyof typeof SOURCES

export type Note = { when?: string; text: string; from: SourceKey[] }
type Check = (typeof CHECK.places)[number]
/** What the ground check found at a place, when it could be put on the map. */
export type Found = Required<Extract<Check, { acres: number }>>
export type Spot = { id: string; road: string; where: string; townList: boolean; notes: Note[]; found: Found | null }

const found = new Map(CHECK.places.map((p) => [p.id, 'acres' in p ? (p as Found) : null]))
export const SPOTS: Spot[] = (RECORDS.places as { id: string; road: string; where: string; townList?: boolean; notes: Note[] }[]).map((p) => ({ ...p, townList: !!p.townList, found: found.get(p.id) ?? null }))
/** The ten places the Town's plan names, in its order. */
export const LISTED = SPOTS.filter((s) => s.townList)
export const OTHERS = SPOTS.filter((s) => !s.townList)
/** The ones of the ten that could be put on the map. */
export const MAPPED = LISTED.filter((s): s is Spot & { found: Found } => !!s.found)

/** A place counts as beside farmland when at least this share of the stretch is within 60 feet of a farm parcel. */
export const BESIDE = 0.2
export const besideFarms = (s: Spot) => (s.found?.farm ?? 0) >= BESIDE
export const farmWords = (share: number) => (share >= 0.9 ? 'Farmland all along it' : share >= 0.5 ? 'Mostly beside farmland' : share >= BESIDE ? 'Partly beside farmland' : 'Not beside farmland')

export const { storms: STORMS, town_list: TOGETHER, basins: BASINS, map: MAP, walked_miles: MILES, farm_acres: FARM_ACRES } = CHECK
/** Every stretch of public road the 1-in-100-year hour puts six inches or more on: road, hamlet, nearest crossing, inches, beside farmland, and its place on the map. */
export type Stretch = [road: string, hamlet: string, near: string | null, inches: number, farm: boolean, x: number, y: number]
export const STRETCHES: Stretch[] = CHECK.check.map((s) => [s.road, s.hamlet, s.near, s.inches, s.farm, s.at[0], s.at[1]])

/** The basin in the Planning Board engineer's January 2025 estimate, item by item, and 15% for the unexpected. */
const ESTIMATE = { yards: 1500, fence: 54_750, plants: 9_750, grass: 8_550, spare: 1.15 }
/** What digging costs by the cubic yard: with the soil kept on the site, in that estimate; and with it trucked away, in the Meetinghouse Creek bid. */
export const DIG = { low: 15, high: 105.77 }
/** One basin holding this many cubic yards. Digging and grass grow with its size; the fence and the plants that screen it, with the distance around it. */
export const basinCost = (yards: number, dig: number) =>
  ESTIMATE.spare * (dig * yards + (ESTIMATE.grass * yards) / ESTIMATE.yards + (ESTIMATE.fence + ESTIMATE.plants) * Math.sqrt(yards / ESTIMATE.yards))

export type Rain = 'town' | 'state'
export const yardsFor = (s: Found, rain: Rain) => (rain === 'town' ? s.cubic_yards : s.cubic_yards_state)
/** The nine basins added up. */
export const total = (rain: Rain, dig: number) => MAPPED.reduce((sum, s) => sum + basinCost(yardsFor(s.found, rain), dig), 0)

/** A buried leaching pool, 10 feet across and 8 deep: what six of them cost to put in, each, in October 2026, and the most one can hold, in cubic feet. */
export const POOL = { cost: 12_100, holds: 628 }
/** Highway's budget for drainage, account DA1-5-5140-408. */
export const DRAINAGE = { 2026: 110_000, 2027: 93_077, moved2026: 230_000 }

export const whole = (n: number) => Math.round(n).toLocaleString('en-US')
/** Money to about two figures: these are estimates. */
export const about = (n: number) => (n >= 995_000 ? `$${(n / 1e6).toFixed(1)} million` : `$${whole(Math.round(n / 10_000) * 10_000)}`)
