// What the State Comptroller (OSC) has found about the Town of Riverhead.
//
// Two records, each kept in etl/data/osc/ so scripts/verify-osc-findings.mjs can
// check every quote and figure against it:
//  - fsms-2025-riverhead.txt: the Town's row in OSC's Fiscal Stress Monitoring
//    System data file (updated September 2026, data as of August 31, 2026) and
//    the designation thresholds in OSC's own words.
//  - riverhead-cpf-audit-P7-23-25.txt: OSC's February 2024 audit of the Town's
//    Peconic Bay Community Preservation Fund. Its Appendix A, the Town's
//    response, is a scanned letter: that text is OCR, so the page quotes only
//    phrases that read cleanly.
//
// Framing: an OSC audit is a finding by the State's auditor, and the site
// reports it in OSC's words with the Town's response beside it. It draws no
// conclusion of its own about anyone's conduct.

export const FSMS = {
  fiscalYear: 2025,
  designation: 'No Designation',
  /** Fiscal scores, out of 100: fiscal years 2025, 2024 and 2023 (the file's current, "1 Year Prior" and "2 Years Prior" columns). */
  fiscalScores: [
    { year: 2025, score: 0 },
    { year: 2024, score: 0 },
    { year: 2023, score: 0 },
  ],
  environmentalScore: 0,
  dataAsOf: 'August 31, 2026',
  fileUpdated: 'September 2026',
  /** OSC's thresholds, in its own words. */
  thresholds: [
    { label: 'Significant Stress', min: 65, quote: 'Significant Stress - Greater than or equal to a fiscal score of 65 points' },
    { label: 'Moderate Stress', min: 55, quote: 'Moderate Stress - Greater than or equal to a fiscal score of 55 points' },
    { label: 'Susceptible to Fiscal Stress', min: 45, quote: 'Susceptible to Fiscal Stress - Greater than or equal to a fiscal score of 45 points' },
  ],
  basis: 'The Fiscal Stress Monitoring System and resulting fiscal stress designations rely on data (as of 8/31/2026) from annual financial reports submitted by local governments to the Office of the State Comptroller.',
  url: 'https://www.osc.ny.gov/local-government/fiscal-monitoring/local-government-and-school-fsms-scores',
  evidence: 'fsms-2025-riverhead.txt',
}

export const CPF_AUDIT = {
  title: 'Town of Riverhead – Peconic Bay Community Preservation Fund',
  number: 'P7-23-25',
  released: 'February 2024',
  period: 'January 1, 2021 – December 31, 2022',
  url: 'https://www.osc.ny.gov/files/local-government/audits/2024/pdf/riverhead-town-P7-23-25.pdf',
  evidence: 'riverhead-cpf-audit-P7-23-25.txt',
  collections: { count: 27, total: '$15.5 million' },
  objective:
    'Determine whether Town of Riverhead (Town) officials properly administered the Peconic Bay Community Preservation Fund (CPF) to ensure that all collections were properly supported, recorded and deposited and that disbursements were proper and supported.',
  findings: [
    {
      label: 'Deposits were late',
      quote: 'Nine CPF collections totaling $5.3 million were not deposited within 10 days, as required by Town Law Section 29. The collections were deposited an average of 18 days, and as much as 28 days, after they were recorded as received.',
      page: 1,
    },
    {
      label: 'Dates were not recorded',
      quote: 'Seven collections totaling $5.3 million were missing the date received at the Supervisor’s Office; therefore, we could not confirm whether Town officials deposited these collections in a timely manner.',
      page: 1,
    },
    {
      label: 'Every deposit was whole',
      quote: 'Although all CPF collections were deposited intact',
      page: 3,
    },
    {
      label: 'Spending was proper',
      quote: 'The debt payments and audit expenditures were for legitimate CPF purposes, adequately supported and approved prior to payment.',
      page: 4,
    },
  ],
  /** Why the checks went astray, as Town officials told the auditors. */
  cause:
    'these nine checks were first delivered to either the Supervisor’s Office or Town Attorney’s Office in Town Hall before being sent to the Accounting Department, located in a different Town building.',
  causePage: 3,
  recommendations: [
    'Ensure Town personnel who receive CPF collections are aware of, and follow, collections procedures.',
    'Ensure Town personnel who receive CPF collections record when all CPF checks are received.',
    'Ensure CPF collections are deposited in a timely manner, within 10 days or less of receipt.',
  ],
  overall: 'Town officials disagreed with certain aspects of our findings and recommendations, but indicated they have initiated corrective action.',
  response: {
    date: 'December 19, 2023',
    signedBy: 'Supervisor Yvette Aguiar',
    /** Phrases from the OCR of the Town's letter that read cleanly. */
    quotes: [
      'The key findings do not adequately reflect County of Suffolk change of procedure and its negative impact to established Town procedure.',
      'the well published massive cyberattack of Suffolk County’s information technology system in December of 2021',
      'thus addressing and eliminating delay related to delivery to the welcome desk',
    ],
    summary:
      'The Town said the County had changed how it delivered the monthly transfer-tax payments during the pandemic, leaving them at the Town Hall welcome desk or the Town Attorney’s office instead of the Financial Administrator’s office, and that the County’s 2021 cyberattack delayed them further. It said moving the Supervisor, the Financial Administrator and the Town Attorney into one building, 4 West Second Street, had removed the delay.',
  },
  cap: 'A written corrective action plan (CAP) that addresses the findings and recommendations in this report should be prepared and provided to our office within 90 days, pursuant to Section 35 of General Municipal Law.',
}

/** OSC's other audits of the Town, named here so readers can find them; not yet read for this site. */
export const OTHER_AUDITS = [
  { title: 'Adequacy of 2021 Budgets – Town of Riverhead', number: 'S9-21-13', released: 'June 4, 2021' },
  { title: 'Town of Riverhead – Allocation of Administrative Costs', number: '2012M-247', released: 'March 1, 2013' },
]
export const OSC_AUDITS_URL = 'https://www.osc.ny.gov/local-government/audits'
