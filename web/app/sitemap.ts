import type { MetadataRoute } from 'next'
import { HIDDEN_PAGE } from '../lib/site-menu'
import { SITE_PAGES } from '../lib/site-pages'
import { allFundCodes } from '../lib/subaccounts'

// Every public page, for search engines. It comes from the site's own lists, so a new page can't be left out, and
// scripts/verify-sitemap.mjs compares it with the pages that were built. The page that isn't in the menu stays out: it asks
// not to be indexed.
//
// Only addresses are given. Google ignores a priority or a frequency, and trusts a date only when it is the page's own last
// change, which this site doesn't record (developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

export const dynamic = 'force-static'
const SITE = 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App'

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = SITE_PAGES.map((page) => page.path).filter((path) => path !== HIDDEN_PAGE)
  const funds = allFundCodes().map((code) => `/funds/${code}/`)
  return ['/', '/search/', ...pages, ...funds].map((path) => ({ url: `${SITE}${path}` }))
}
