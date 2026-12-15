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
