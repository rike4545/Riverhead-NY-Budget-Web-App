// What New York law makes public about a Town employee, what it protects, and what this site does about each. Employee pay
// (/payroll/) and titles and promotions (/job-history/) show it (components/PayrollPrivacy.tsx). `quote` is what the page
// quotes and `says` the words behind what it puts in its own. Both are from the statute's text as the State Legislature
// publishes it, or from the Committee on Open Government's opinion, kept in etl/data/open-records/new-york-law.txt;
// scripts/verify-payroll-privacy.mjs checks every word against it. It is context for residents, not legal advice.

export type Rule = { cite: string; url: string; quote?: string; says?: string }

const law = (section: string) => `https://www.nysenate.gov/legislation/laws/PBO/${section}`

export const PRIVACY = {
  name: {
    cite: 'Public Officers Law § 87(3)(b)', url: law('87'),
    quote: 'a record setting forth the name, public office address, title and salary of every officer or employee of the agency',
  },
  gross: {
    cite: 'Committee on Open Government, FOIL-AO-13090', url: 'https://docsopengovernment.dos.ny.gov/coog/ftext/13090.htm',
    quote: 'those portions indicating public officers\' or employees\' names and gross wages must in my view be disclosed',
  },
  dates: {
    cite: 'Public Officers Law § 89(2-b)(b)', url: law('89'),
    quote: 'work-related, publicly available information such as title, salary, and dates of employment',
  },
  home: {
    cite: 'Public Officers Law § 89(7)', url: law('89'),
    says: 'Nothing in this article shall require the disclosure of the home address of an officer or employee, former officer or employee',
  },
  personal: {
    cite: 'Public Officers Law § 89(2)(b)', url: law('89'),
    says: 'information of a personal nature when disclosure would result in economic or personal hardship to the subject party and such information is not relevant to the work of the agency',
  },
  employer: {
    cite: 'Labor Law § 203-d', url: 'https://www.nysenate.gov/legislation/laws/LAB/203-D',
    says: 'Communicate an employee\'s personal identifying information to the general public',
  },
  state: {
    cite: 'Public Officers Law § 92(1)', url: law('92'),
    quote: 'any unit of local government',
  },
} satisfies Record<string, Rule>

export const PRIVACY_REQUEST_URL =
  'https://github.com/rike4545/Riverhead-NY-Budget-Web-App/issues/new?title=' +
  encodeURIComponent('Employee pay or jobs: correction or privacy request') +
  '&body=' +
  encodeURIComponent('Page:\n\nWhat is wrong, or should be reviewed:\n\n(Please do not include personal details. This request is public.)')
