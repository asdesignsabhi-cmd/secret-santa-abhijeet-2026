import { describe, expect, it } from 'vitest'
import { parseCsv, parsePastedList, rowsToPeople } from './sheet'

describe('participant sheets', () => {
  it('parses quoted CSV fields', () => {
    expect(parseCsv('Name,Wish\r\n"Doe, Jane","Socks, ""warm"""\n')).toEqual([
      ['Name', 'Wish'],
      ['Doe, Jane', 'Socks, "warm"'],
    ])
  })

  it('finds columns by header and skips blanks and repeats', () => {
    const rows = [
      ['Our Secret Santa list'],
      ['Full name', 'Office', 'E-mail', 'Gift ideas'],
      ['Jane Doe', 'London', 'Jane.Doe@Example.com', 'Books'],
      ['', '', '', ''],
      ['Sam Lee', '', '', ''],
      ['jane doe', 'Paris', '', ''],
    ]
    expect(rowsToPeople(rows)).toEqual({
      people: [
        { name: 'Jane Doe', email: 'jane.doe@example.com', location: 'London', wish: 'Books' },
        { name: 'Sam Lee' },
      ],
      warnings: ['Row 6: “jane doe” appears twice — kept the first.'],
    })
  })

  it('needs a Name column', () => {
    expect(() => rowsToPeople([['Email'], ['a@example.com']])).toThrow(/Name/)
  })
})

describe('pasted lists', () => {
  it('reads rows copied from a spreadsheet, with a header', () => {
    const { people } = parsePastedList('Full name\tEmail\tOffice\nJane Doe\tJane.Doe@Example.com\tLondon\nSam Lee\t\tRemote\n')
    expect(people).toEqual([
      { name: 'Jane Doe', email: 'jane.doe@example.com', location: 'London' },
      { name: 'Sam Lee', location: 'Remote' },
    ])
  })

  it('reads an Outlook “To:” line, plain names and bare addresses', () => {
    expect(parsePastedList('Jane Doe <jane.doe@example.com>; "Lee, Sam" <sam@example.com>; priya.shah2@example.com').people).toEqual([
      { name: 'Jane Doe', email: 'jane.doe@example.com' },
      { name: 'Lee, Sam', email: 'sam@example.com' },
      { name: 'Priya Shah', email: 'priya.shah2@example.com' },
    ])
    const names = parsePastedList('Jane Doe\n\nSam Lee, sam@example.com, Oslo\njane doe\n')
    expect(names.people).toEqual([{ name: 'Jane Doe' }, { name: 'Sam Lee', email: 'sam@example.com', location: 'Oslo' }])
    expect(names.warnings).toHaveLength(1)
  })
})
