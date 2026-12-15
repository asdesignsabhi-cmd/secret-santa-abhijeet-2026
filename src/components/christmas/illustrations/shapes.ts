export type Point = readonly [number, number]

/** A soft-lobed holly leaf, base at 0,0 and tip at 23.5,0. */
export const HOLLY_LEAF_PATH =
  'M0 0C1.2-2.6 3-4.6 5.4-5.6C6.4-3.9 7.6-3.2 9.4-3.3C9.9-5.3 10.9-6.3 12.6-6.6C13.2-4.6 14.4-3.7 16.2-3.6C17-5 18.1-5.6 19.6-5.4C19.6-3 21-1.2 23.5 0C21-0.2 19.2 1 18.4 3C17.4 2.4 16.2 2.6 14.8 3.7C13.6 2.6 12.1 2.5 10.6 3.4C10.6 5 9.6 6 8 6.2C7.6 4.6 6.4 3.6 4.8 3.6C4.4 5 3.4 5.4 2 5.2C2.6 3.3 2 1.6 0 0Z'

/** Four-point twinkle used for sparkles around the miniatures. */
export const SPARKLE_PATH = 'M0-4C0.5-0.5 0.5-0.5 4 0C0.5 0.5 0.5 0.5 0 4C-0.5 0.5-0.5 0.5-4 0C-0.5-0.5-0.5-0.5 0-4Z'

const fmt = (n: number) => Math.round(n * 100) / 100

/** Closed polygon path whose corners are softened with quadratic curves (clay-like edges). */
export function roundedPath(points: readonly Point[], radius: number): string {
  const n = points.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const [px, py] = points[(i - 1 + n) % n]
    const [cx, cy] = points[i]
    const [nx, ny] = points[(i + 1) % n]
    const l1 = Math.hypot(px - cx, py - cy)
    const l2 = Math.hypot(nx - cx, ny - cy)
    const r1 = Math.min(radius, l1 / 2)
    const r2 = Math.min(radius, l2 / 2)
    const ax = cx + ((px - cx) / l1) * r1
    const ay = cy + ((py - cy) / l1) * r1
    const bx = cx + ((nx - cx) / l2) * r2
    const by = cy + ((ny - cy) / l2) * r2
    d += `${i === 0 ? 'M' : 'L'}${fmt(ax)} ${fmt(ay)}Q${fmt(cx)} ${fmt(cy)} ${fmt(bx)} ${fmt(by)}`
  }
  return `${d}Z`
}

export interface BoxFaces {
  front: string
  top: string
  side: string
  /** Whole outline, painted first so softened corners never show gaps. */
  silhouette: string
}

/**
 * A box in the set's shared oblique view: front face at (x, y, w, h), receding by (dx, dy)
 * so the top and right-hand side faces are visible.
 */
export function boxFaces(x: number, y: number, w: number, h: number, dx: number, dy: number, r: number): BoxFaces {
  const p = (px: number, py: number): Point => [px, py]
  return {
    front: roundedPath([p(x, y), p(x + w, y), p(x + w, y + h), p(x, y + h)], r),
    top: roundedPath([p(x, y), p(x + dx, y + dy), p(x + w + dx, y + dy), p(x + w, y)], r * 0.6),
    side: roundedPath([p(x + w, y), p(x + w + dx, y + dy), p(x + w + dx, y + h + dy), p(x + w, y + h)], r * 0.6),
    silhouette: roundedPath(
      [p(x, y + h), p(x, y), p(x + dx, y + dy), p(x + w + dx, y + dy), p(x + w + dx, y + h + dy), p(x + w, y + h)],
      r,
    ),
  }
}

/**
 * Front-facing band of a vertical cylinder (centre x = cx) between two heights,
 * e.g. a ribbon or metal band wrapped around a drum, pillar or pot.
 */
export function cylinderBand(cx: number, y1: number, r1: number, y2: number, r2: number, ry: number): string {
  return `M${fmt(cx - r1)} ${y1}A${r1} ${ry} 0 0 0 ${fmt(cx + r1)} ${y1}L${fmt(cx + r2)} ${y2}A${r2} ${ry} 0 0 1 ${fmt(cx - r2)} ${y2}Z`
}
