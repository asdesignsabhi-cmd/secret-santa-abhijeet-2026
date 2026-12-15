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
export function createSecretSantaCycle(
  participantIds: readonly EmployeeId[],
  seed: string,
): Map<EmployeeId, EmployeeId> {
  const unique = Array.from(new Set(participantIds)).sort()
  if (unique.length < 2) {
    throw new Error('A Secret Santa draw needs at least two participants.')
  }

  const circle = seededShuffle(unique, createRandom(seed))
  const pairs = new Map<EmployeeId, EmployeeId>()
  circle.forEach((giverId, index) => {
    pairs.set(giverId, circle[(index + 1) % circle.length])
  })
  return pairs
}
