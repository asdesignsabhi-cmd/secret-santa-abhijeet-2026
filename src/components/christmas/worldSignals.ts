/**
 * Non-React signals shared between the DOM choreography and the 3D world.
 * Written every frame by the scene that owns them, read by effects/camera.
 */
export const worldSignals = {
  /** 0–1 intensity of the shuffle (drives bloom, particles and lighting). */
  energy: 0,
  /** 0–1 gentle camera push towards the bowl. */
  push: 0,
}

/** Choreography timings for the shuffle, in seconds. */
export const SHUFFLE_SECONDS = 5.2
export const EMERGE_SECONDS = 2.9

/** Energy envelope: swells, swirls at full strength, then slowly settles. */
export function shuffleEnergy(elapsed: number): number {
  if (elapsed <= 0) return 0
  const t = elapsed / SHUFFLE_SECONDS
  if (t < 0.22) return easeInOut(t / 0.22)
  if (t < 0.55) return 1
  if (t < 1) return 1 - easeInOut((t - 0.55) / 0.45) * 0.88
  return 0.12
}

export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeOut(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - Math.pow(1 - x, 3)
}
