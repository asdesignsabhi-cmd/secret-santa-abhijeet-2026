import { describe, expect, it } from 'vitest'
import { createSecretSantaCycle } from './assignments'

const ids = Array.from({ length: 24 }, (_, i) => `emp-${String(i + 1).padStart(3, '0')}`)

describe('createSecretSantaCycle', () => {
  it('pairs everyone exactly once and never with themselves', () => {
    const pairs = createSecretSantaCycle(ids, 'seed')

    expect([...pairs.keys()].sort()).toEqual([...ids].sort())
    expect(new Set(pairs.values()).size).toBe(ids.length)
    for (const [giver, recipient] of pairs) expect(recipient).not.toBe(giver)
  })

  it('forms a single circle so nobody is left in a closed pair', () => {
    const pairs = createSecretSantaCycle(ids, 'seed')
    const seen = new Set<string>()
    let current = ids[0]
    while (!seen.has(current)) {
      seen.add(current)
      current = pairs.get(current)!
    }
    expect(seen.size).toBe(ids.length)
  })

  it('is deterministic for a seed, regardless of input order', () => {
    const first = createSecretSantaCycle(ids, 'SNOWFLAKE-SEED-2026')
    const reordered = createSecretSantaCycle([...ids].reverse(), 'SNOWFLAKE-SEED-2026')
    expect([...reordered.entries()].sort()).toEqual([...first.entries()].sort())
  })

  it('needs at least two participants', () => {
    expect(() => createSecretSantaCycle(['solo'], 'seed')).toThrow()
  })
})

describe('createSecretSantaCycle with exclusions', () => {
  it('keeps the same circle when no exclusion is hit', () => {
    const plain = createSecretSantaCycle(ids, 'seed')
    const [giver, recipient] = [...plain.entries()][0]
    const other = ids.find((id) => id !== giver && id !== recipient && plain.get(id) !== giver && plain.get(giver) !== id)!
    expect(createSecretSantaCycle(ids, 'seed', [[giver, other]])).toEqual(plain)
  })

  it('respects many exclusions in both directions, deterministically', () => {
    // Everyone is kept apart from both neighbours in the list — a dense set of rules.
    const exclusions = ids.flatMap((id, index) => [[id, ids[(index + 1) % ids.length]] as const])
    const pairs = createSecretSantaCycle(ids, 'seed', exclusions)
    for (const [a, b] of exclusions) {
      expect(pairs.get(a)).not.toBe(b)
      expect(pairs.get(b)).not.toBe(a)
    }
    expect(new Set(pairs.values()).size).toBe(ids.length)
    expect(createSecretSantaCycle([...ids].reverse(), 'seed', exclusions)).toEqual(pairs)
  })

  it('throws when the rules leave no possible circle', () => {
    expect(() => createSecretSantaCycle(['a', 'b', 'c'], 'seed', [['a', 'b']])).toThrow(/No draw is possible/)
  })
})
