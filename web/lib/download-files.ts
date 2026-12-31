// The CSV files on /downloads/, read when the site is built, so the page counts
// each file rather than repeating a number someone typed. Build time only: it
// reads the disk, so never import it from a client component.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** One line of CSV per record, keeping commas, quotes and line breaks inside quotation marks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch !== '"') field += ch
      else if (text[i + 1] === '"') { field += '"'; i++ }
      else quoted = false
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n') { rows.push([...row, field]); row = []; field = '' }
    else if (ch !== '\r') field += ch
  }
  if (field || row.length) rows.push([...row, field])
  return rows
}

/** A published CSV file's records, by column name. */
export function downloadRows(file: string): Record<string, string>[] {
  const [header, ...rows] = parseCsv(readFileSync(join(process.cwd(), 'public/downloads', file), 'utf8'))
  if (!header || !rows.length) throw new Error(`public/downloads/${file} has no records. Run etl/export_csv.py.`)
  return rows.map((r) => Object.fromEntries(header.map((name, i) => [name, r[i] ?? ''])))
}
