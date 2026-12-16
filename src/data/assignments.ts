import type { EmployeeId } from '../types/index.ts'
import { createRandom, seededShuffle } from '../lib/random.ts'

/**
 * Mock assignment engine.
 *
 * Produces a single Secret Santa cycle: participants are shuffled with a seeded
 * PRNG and each person gives to the next one in the circle. A single cycle
 * guarantees that nobody draws themselves and that everyone gives and receives
 * exactly once. The result depends only on the seed and the set of
 * participants, so it is identical on every device and every refresh.
 *
 * The real assignment engine will run server-side; only `christmasApi` needs
 * to change when it is connected.
 */
export type Exclusion = readonly [EmployeeId, EmployeeId]

const pairKey = (a: EmployeeId, b: EmployeeId) => `${a}\u0000${b}`

export function createSecretSantaCycle(
  participantIds: readonly EmployeeId[],
  seed: string,
  exclusions: readonly Exclusion[] = [],
): Map<EmployeeId, EmployeeId> {
  const unique = Array.from(new Set(participantIds)).sort()
  if (unique.length < 2) {
    throw new Error('A Secret Santa draw needs at least two participants.')
  }

  const present = new Set(unique)
  const blocked = new Set<string>()
  for (const [a, b] of exclusions) {
    if (a === b || !present.has(a) || !present.has(b)) continue
    blocked.add(pairKey(a, b))
    blocked.add(pairKey(b, a))
  }
  const allowed = (giver: EmployeeId, recipient: EmployeeId) => !blocked.has(pairKey(giver, recipient))
  const fits = (circle: EmployeeId[]) => circle.every((giver, index) => allowed(giver, circle[(index + 1) % circle.length]))

  // The first shuffle is the same as with no exclusions, so adding none never moves anyone.
  let circle: EmployeeId[] | null = null
  for (let attempt = 0; attempt < 500 && !circle; attempt++) {
    const candidate = seededShuffle(unique, createRandom(attempt ? `${seed}#${attempt}` : seed))
    if (fits(candidate)) circle = candidate
  }
  circle ??= searchCircle(unique, allowed, createRandom(`${seed}#search`))
  if (!circle) {
    throw new Error('No draw is possible with these exclusions — remove one and try again.')
  }

  const pairs = new Map<EmployeeId, EmployeeId>()
  circle.forEach((giverId, index) => {
    pairs.set(giverId, circle[(index + 1) % circle.length])
  })
  return pairs
}

/** Seeded depth-first search for one circle that respects every exclusion, for heavily constrained lists. */
function searchCircle(
  ids: EmployeeId[],
  allowed: (giver: EmployeeId, recipient: EmployeeId) => boolean,
  random: ReturnType<typeof createRandom>,
): EmployeeId[] | null {
  const order = seededShuffle(ids, random)
  const start = order[0]
  const path = [start]
  const used = new Set(path)
  let budget = 200_000
  const extend = (): boolean => {
    if (--budget < 0) return false
    const last = path[path.length - 1]
    if (path.length === order.length) return allowed(last, start)
    for (const next of order) {
      if (used.has(next) || !allowed(last, next)) continue
      path.push(next)
      used.add(next)
      if (extend()) return true
      path.pop()
      used.delete(next)
    }
    return false
  }
  return extend() ? path : null
}
