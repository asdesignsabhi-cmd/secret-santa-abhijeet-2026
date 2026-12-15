type Point = [number, number]

const round = (n: number) => Math.round(n * 100) / 100

/** Point at `radius` along a direction measured clockwise from straight up. */
function polar(radius: number, degrees: number): Point {
  const a = (degrees * Math.PI) / 180
  return [round(radius * Math.sin(a)), round(-radius * Math.cos(a))]
}

const pt = ([x, y]: Point) => `${x} ${y}`

interface SnowflakeDetail {
  outerBranches: boolean
  innerBranches: boolean
  tips: boolean
}

/**
 * The project's signature snowflake, drawn in a 100×100 box centred on 0,0:
 * six arms of length 44 (first arm straight up), V-branches at radius 18 and 29,
 * a diamond at each tip around radius 41 and a small hexagonal heart.
 */
function buildSnowflakePath({ outerBranches, innerBranches, tips }: SnowflakeDetail) {
  const hexagon = Array.from({ length: 6 }, (_, i) => pt(polar(7, i * 60)))
  const parts = [`M${hexagon.join('L')}Z`]
  for (let i = 0; i < 6; i++) {
    const a = i * 60
    parts.push(`M${pt(polar(7, a))}L${pt(polar(tips ? 38 : 44, a))}`)
    const branches: [number, number][] = []
    if (innerBranches) branches.push([18, 11])
    if (outerBranches) branches.push([29, 8])
    for (const [radius, length] of branches) {
      const [bx, by] = polar(radius, a)
      for (const turn of [-45, 45]) {
        const [dx, dy] = polar(length, a + turn)
        parts.push(`M${pt(polar(radius, a))}L${pt([round(bx + dx), round(by + dy)])}`)
      }
    }
    if (tips) {
      const [cx, cy] = polar(41, a)
      const [px, py] = polar(3.2, a + 90)
      const side = (s: number): Point => [round(cx + px * s), round(cy + py * s)]
      parts.push(`M${pt(polar(38, a))}L${pt(side(1))}L${pt(polar(44, a))}L${pt(side(-1))}Z`)
    }
  }
  return parts.join('')
}

export const SNOWFLAKE_PATH = buildSnowflakePath({ outerBranches: true, innerBranches: true, tips: true })

/** Lighter variant for very small renderings, where the full detail would clot. */
export const SNOWFLAKE_PATH_SIMPLE = buildSnowflakePath({
  outerBranches: false,
  innerBranches: true,
  tips: false,
})
