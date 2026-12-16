/**
 * Reads an organiser's participant sheet (CSV or Excel .xlsx) into people to add.
 * Used by the admin page in the browser and by the dev server; no Node APIs.
 * Columns are found by their header: Name (required), Email, Location, Wish.
 */

export interface SheetPerson {
  name: string
  email?: string
  location?: string
  wish?: string
}

const tidy = (value: string | undefined) => (value ?? '').replace(/\s+/g, ' ').trim()

/** RFC 4180-style CSV parsing (quoted fields, escaped quotes, CRLF, BOM). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += char
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : match
    }
    return entities[entity] ?? match
  })
}

function richText(xml: string): string {
  const withoutPhonetics = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')
  return [...withoutPhonetics.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((match) => decodeXml(match[1])).join('')
}

function columnIndex(letters: string): number {
  return [...letters].reduce((total, letter) => total * 26 + (letter.charCodeAt(0) - 64), 0) - 1
}

/** Reads the first worksheet of an .xlsx file. `unzip` is fflate's `unzipSync`. */
export function parseXlsx(bytes: Uint8Array, unzip: (data: Uint8Array) => Record<string, Uint8Array>): string[][] {
  const files = unzip(bytes)
  const decoder = new TextDecoder()
  const read = (path: string) => (files[path] ? decoder.decode(files[path]) : '')

  const shared = [...read('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => richText(match[1]))

  const firstSheetRel = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(read('xl/workbook.xml'))?.[1]
  const rels = read('xl/_rels/workbook.xml.rels')
  const target = firstSheetRel
    ? new RegExp(`<Relationship\\b[^>]*Id="${firstSheetRel}"[^>]*Target="([^"]+)"`).exec(rels)?.[1] ??
      new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${firstSheetRel}"`).exec(rels)?.[1]
    : undefined
  const sheetPath = target ? (target.startsWith('/') ? target.slice(1) : `xl/${target}`) : 'xl/worksheets/sheet1.xml'
  const sheet = read(sheetPath) || read('xl/worksheets/sheet1.xml')

  const rows: string[][] = []
  for (const rowMatch of sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row: string[] = []
    for (const cell of (rowMatch[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attributes = cell[1]
      const inner = cell[2] ?? ''
      const reference = /\br="([A-Z]+)\d+"/.exec(attributes)
      const column = reference ? columnIndex(reference[1]) : row.length
      const type = /\bt="([^"]+)"/.exec(attributes)?.[1]
      const raw = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1] ?? ''
      row[column] =
        type === 's' ? (shared[Number(raw)] ?? '') : type === 'inlineStr' ? richText(/<is>([\s\S]*?)<\/is>/.exec(inner)?.[1] ?? '') : decodeXml(raw)
    }
    rows.push(Array.from(row, (value) => value ?? ''))
  }
  return rows
}

const columnPatterns = {
  name: [/^(?:full\s*)?name$/i, /\bname\b|participant|employee|person/i],
  wish: [/wish|gift|likes|want/i],
  location: [/location|city|office|site|base/i],
  email: [/e-?mail|alias|upn/i],
} as const

type Column = keyof typeof columnPatterns

function findColumns(header: string[]): Partial<Record<Column, number>> {
  const columns: Partial<Record<Column, number>> = {}
  const taken = new Set<number>()
  for (const column of Object.keys(columnPatterns) as Column[]) {
    for (const pattern of columnPatterns[column]) {
      const index = header.findIndex((cell, i) => !taken.has(i) && pattern.test(tidy(cell)))
      if (index >= 0) {
        columns[column] = index
        taken.add(index)
        break
      }
    }
  }
  return columns
}

/** People from sheet rows; the header row is the first one with a “Name” column. */
export function rowsToPeople(rows: string[][]): { people: SheetPerson[]; warnings: string[] } {
  const headerIndex = rows.findIndex((row) => row.some((cell) => /name/i.test(cell)))
  if (headerIndex < 0) throw new Error('Couldn’t find a header row with a “Name” column.')
  const columns = findColumns(rows[headerIndex] ?? [])
  if (columns.name === undefined) throw new Error('Couldn’t find a “Name” column.')

  const people: SheetPerson[] = []
  const warnings: string[] = []
  const seen = new Set<string>()
  const cell = (row: string[], column: Column) => (columns[column] === undefined ? '' : tidy(row[columns[column] as number]))
  rows.slice(headerIndex + 1).forEach((row, index) => {
    const name = cell(row, 'name')
    if (!name) return
    const key = name.toLowerCase()
    if (seen.has(key)) {
      warnings.push(`Row ${headerIndex + index + 2}: “${name}” appears twice — kept the first.`)
      return
    }
    seen.add(key)
    const email = cell(row, 'email').toLowerCase()
    const location = cell(row, 'location')
    const wish = cell(row, 'wish')
    people.push({ name, ...(email ? { email } : {}), ...(location ? { location } : {}), ...(wish ? { wish } : {}) })
  })
  return { people, warnings }
}

const EMAIL_IN = /[^\s<>"',;]+@[^\s<>"',;]+\.[^\s<>"',;]+/
const HEADER = /^(?:full\s*)?name$|^(?:participant|employee|person)s?(?:\s*name)?$/i

/** “jane.doe-2@example.com” → “Jane Doe”, for lists that only have addresses. */
function nameFromEmail(email: string): string {
  return email
    .split('@')[0]
    .split(/[._\-+]+/)
    .map((part) => part.replace(/\d+/g, ''))
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Reads a list pasted into the admin page: rows copied from Excel or Google Sheets
 * (tab-separated, with or without a header), CSV text, one name per line, or an
 * Outlook “To:” line like `Jane Doe <jane@example.com>; Sam Lee <sam@example.com>`.
 */
export function parsePastedList(text: string): { people: SheetPerson[]; warnings: string[] } {
  const source = text.replace(/^\uFEFF/, '')
  const outlook = !source.includes('\t') && /[;]/.test(source) && EMAIL_IN.test(source)
  const lines = (outlook ? source.split(/[;\r\n]+/) : source.split(/\r?\n/)).filter((line) => line.trim())
  if (!lines.length) return { people: [], warnings: [] }

  const rows = lines.some((line) => line.includes('\t')) ? lines.map((line) => line.split('\t')) : outlook ? lines.map((line) => [line]) : parseCsv(lines.join('\n'))
  if (rows[0]?.some((cell) => HEADER.test(tidy(cell)))) return rowsToPeople(rows)

  const people: SheetPerson[] = []
  const warnings: string[] = []
  const seen = new Set<string>()
  rows.forEach((row, index) => {
    const cells = row.map((cell) => tidy(cell)).filter(Boolean)
    const emailCell = cells.find((cell) => EMAIL_IN.test(cell))
    const email = emailCell ? (EMAIL_IN.exec(emailCell)?.[0] ?? '').toLowerCase() : ''
    // “Jane Doe <jane@example.com>” keeps the name in the same cell as the address.
    const inline = emailCell ? tidy(emailCell.replace(EMAIL_IN, '').replace(/[<>()"']/g, '')) : ''
    const others = cells.filter((cell) => cell !== emailCell)
    const name = tidy(others[0] ?? '') || inline || (email ? nameFromEmail(email) : '')
    if (!name) {
      warnings.push(`Line ${index + 1}: couldn’t find a name.`)
      return
    }
    const key = (email || name).toLowerCase()
    if (seen.has(key)) {
      warnings.push(`Line ${index + 1}: “${name}” appears twice — kept the first.`)
      return
    }
    seen.add(key)
    const location = others[0] ? tidy(others[1] ?? '') : ''
    people.push({ name, ...(email ? { email } : {}), ...(location ? { location } : {}) })
  })
  return { people, warnings }
}

/** A starter sheet organisers can download, fill in and upload. */
export const EXAMPLE_SHEET = 'Name,Email,Location,Wish\r\nJane Doe,jane.doe@yourcompany.com,London,Good coffee beans\r\nSam Lee,sam.lee@yourcompany.com,Remote,\r\n'
