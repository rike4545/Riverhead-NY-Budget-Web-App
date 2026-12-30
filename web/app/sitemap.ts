import type { MetadataRoute } from 'next'
import { HIDDEN_PAGE } from '../lib/site-menu'
import { SITE_PAGES } from '../lib/site-pages'
import { allFundCodes } from '../lib/subaccounts'

export const dynamic = 'force-static'
const SITE = 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App'

// Every public page: the home page, search, the pages in lib/site-pages.ts (which
// scripts/verify-search.mjs holds to the menu) and one for each fund. The hidden page is
// marked noindex, so it is left out. scripts/verify-sitemap.mjs compares this with the build.
// There is no lastModified: the site keeps no date for when each page last changed, and
// the build's own time would say that all of them change every day.
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    '/', '/search/',
    ...SITE_PAGES.map((page) => page.path).filter((path) => path !== HIDDEN_PAGE),
    ...allFundCodes().map((code) => `/funds/${code}/`),
  ]
  return routes.map((route) => ({
    url: `${SITE}${route}`,
    changeFrequency: 'weekly' as const,
    priority: route === '/' ? 1 : /^\/funds\/./.test(route) ? 0.6 : 0.8,
  }))
}
