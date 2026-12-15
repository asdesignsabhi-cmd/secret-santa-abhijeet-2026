import { describe, expect, it } from 'vitest'
import { parseCsv, rowsToPeople } from './sheet'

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
