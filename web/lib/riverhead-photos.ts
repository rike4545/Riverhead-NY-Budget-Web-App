// The photos behind the top of the home page (components/HomePhotos.tsx): places in the Town of Riverhead from the air.
//
// All six were taken by the U.S. Department of Agriculture's aerial photography program (NAIP), whose photos are in the
// public domain: https://catalog.data.gov/dataset/national-agriculture-imagery-program-naip-imagery. They came through
// Microsoft's Planetary Computer, which keeps a copy. The brightest parts are toned down so words can be read over them.
//
// To add a photo, use one you took or one whose owner allows it. Save it in public/photos twice, as name.webp (about
// 2000 by 920) and name-phone.webp (about 900 by 1500), with nothing brighter than 168 of 255, then add a line here.
// scripts/verify-home-photos.mjs checks the files, and verify-browser.mjs that the words over each photo can be read.
export type Photo = { file: string; place: string; taken: string; by: string; source: string }
const USDA = { by: 'U.S. Department of Agriculture', source: 'https://naip-usdaonline.hub.arcgis.com/' }
export const PHOTOS: Photo[] = [
  { file: 'downtown', place: 'Downtown Riverhead and the Peconic River', taken: '2024-10-11', ...USDA },
  { file: 'iron-pier', place: 'Iron Pier Beach in Northville, on Long Island Sound', taken: '2024-07-02', ...USDA },
  { file: 'aquebogue', place: 'Farms along Main Road in Aquebogue', taken: '2024-07-02', ...USDA },
  { file: 'south-jamesport', place: 'South Jamesport and Great Peconic Bay', taken: '2024-07-02', ...USDA },
  { file: 'calverton', place: 'The runways at Calverton, where Grumman tested its planes', taken: '2024-10-11', ...USDA },
  { file: 'wading-river', place: 'The creek and salt marsh at Wading River', taken: '2024-07-02', ...USDA },
]
