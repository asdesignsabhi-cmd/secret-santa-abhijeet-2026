import { SnowPlinth } from './SnowPlinth'
import { cylinderBand, roundedPath } from './shapes'
import type { Point } from './shapes'
import type { IllustrationProps } from './svgHelpers'
import { svgA11yProps, useSvgIds } from './svgHelpers'

const r2 = (n: number) => Math.round(n * 100) / 100
const rad = (deg: number) => (deg * Math.PI) / 180
const p = ([x, y]: Point) => `${r2(x)} ${r2(y)}`

const CX = 100
/** Underside edge of the roof fascia, where scallops and lights hang. */
const EAVE = { y: 114, rx: 50.5, ry: 10.2 }
const eavePoint = (deg: number): Point => [CX + EAVE.rx * Math.cos(rad(deg)), EAVE.y + EAVE.ry * Math.sin(rad(deg))]

function cubic(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const u = 1 - t
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ]
}

const ROOF_SILHOUETTE =
  'M49.5 109C60 105 70 99 75 90C80 76 88 60 100 58C112 60 120 76 125 90C130 99 140 105 150.5 109A50.5 10.2 0 0 1 49.5 109Z'

/** Roof profile as (height, radius) samples taken from the left half of the silhouette. */
const PROFILE: [number, number][] = [
  ...[0, 0.25, 0.5, 0.75].map((t) => cubic([49.5, 109], [60, 105], [70, 99], [75, 90], t)),
  ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => cubic([75, 90], [80, 76], [88, 60], [100, 58], t)),
].map(([x, y]) => [y, CX - x])

const ribPoints = (deg: number): Point[] =>
  PROFILE.map(([y, r]) => [CX + r * Math.cos(rad(deg)), y + 0.202 * r * Math.sin(rad(deg))])

/** Alternate dome panels, painted a touch lighter for a soft segmented roof. */
const ROOF_PANELS = [157.5, 112.5, 67.5, 22.5].map((deg) => {
  const a = ribPoints(deg + 22.5)
  const b = ribPoints(deg).reverse()
  return `M${[...a, ...b].map(p).join('L')}Z`
})

const RIBS = [157.5, 135, 112.5, 90, 67.5, 45, 22.5].map((deg) => {
  const pts = ribPoints(deg)
  return `M${pts.map(p).join('L')}`
})

const SCALLOPS = (() => {
  const n = 17
  const pts = Array.from({ length: n + 1 }, (_, i) => eavePoint(180 - (i * 180) / n))
  let d = `M${p(pts[0])}`
  for (let i = 1; i <= n; i++) {
    const half = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 2
    d += `A${r2(half * 1.04)} ${r2(half * 1.04)} 0 0 0 ${p(pts[i])}`
  }
  return `${d}A${EAVE.rx} ${EAVE.ry} 0 0 1 ${p(pts[0])}Z`
})()

const LIGHT_ANCHORS = [172, 138, 104, 72, 40, 10].map((deg) => {
  const [x, y] = eavePoint(deg)
  return [x, y + 3] as Point
})

const LIGHT_WIRE = LIGHT_ANCHORS.slice(1).reduce((d, b, i) => {
  const a = LIGHT_ANCHORS[i]
  const c: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9]
  return `${d}Q${p(c)} ${p(b)}`
}, `M${p(LIGHT_ANCHORS[0])}`)

const BULBS = LIGHT_ANCHORS.slice(1).flatMap((b, i) => {
  const a = LIGHT_ANCHORS[i]
  const c: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9]
  return [0.25, 0.5, 0.75].map((t, j) => {
    const u = 1 - t
    return {
      x: r2(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0]),
      y: r2(u * u * a[1] + 2 * u * t * c[1] + t * t * b[1] + 1.4),
      phase: (i + j) % 3,
    }
  })
})

const COLUMN_RING = { y: 175, top: 114, rx: 41, ry: 8.2 }
const column = (deg: number) => {
  const x = CX + COLUMN_RING.rx * Math.cos(rad(deg))
  const dy = COLUMN_RING.ry * Math.sin(rad(deg))
  return { x: r2(x), top: r2(COLUMN_RING.top + dy), base: r2(COLUMN_RING.y + dy) }
}
const BACK_COLUMNS = [240, 300].map(column)
const SIDE_COLUMNS = [180, 0].map(column)
const FRONT_COLUMNS = [120, 60].map(column)

function star(cx: number, cy: number, outer: number, inner: number) {
  const pts: Point[] = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner
    const a = rad(-90 + i * 36)
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
  return roundedPath(pts, 0.9)
}

const FINIAL_STAR = star(CX, 41, 7.4, 3.2)
const TREE_STAR = star(176, 107, 6.6, 2.8)

interface Tier {
  top: number
  bottom: number
  half: number
  scallops: number
}

const TREE_X = 176
const TIERS: Tier[] = [
  { top: 142, bottom: 188, half: 24, scallops: 5 },
  { top: 124, bottom: 165, half: 19.5, scallops: 4 },
  { top: 108, bottom: 144, half: 14.5, scallops: 3 },
]

function tierScallopPoints({ bottom, half, scallops }: Tier): Point[] {
  return Array.from({ length: scallops + 1 }, (_, i) => {
    const t = i / scallops
    return [TREE_X - half + 2 * half * t, bottom + 3.2 * Math.sin(Math.PI * t)]
  })
}

function tierPath(tier: Tier) {
  const { top, bottom, half } = tier
  const h = bottom - top
  const pts = tierScallopPoints(tier)
  let d = `M${TREE_X} ${top}C${r2(TREE_X - half * 0.25)} ${r2(top + h * 0.3)} ${r2(TREE_X - half * 0.8)} ${r2(bottom - h * 0.25)} ${p(pts[0])}`
  for (let i = 1; i < pts.length; i++) {
    const half2 = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 2
    d += `A${r2(half2 * 1.1)} ${r2(half2 * 1.1)} 0 0 0 ${p(pts[i])}`
  }
  return `${d}C${r2(TREE_X + half * 0.8)} ${r2(bottom - h * 0.25)} ${r2(TREE_X + half * 0.25)} ${r2(top + h * 0.3)} ${TREE_X} ${top}Z`
}

const TIER_PATHS = TIERS.map(tierPath)
const arcRadius = (a: Point, b: Point) => r2((Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) * 1.1)

/** Snow resting along each tier's scalloped hem, with a couple of soft drips. */
const TIER_SNOW = TIERS.map((tier) => {
  const pts = tierScallopPoints(tier)
  const up = pts.map(([x, y]): Point => [x, y - 3.4])
  const down = pts.map(([x, y]): Point => [x, y + 0.7])
  let d = `M${p([up[0][0] + 1, up[0][1]])}`
  for (let i = 1; i < up.length; i++) d += `A${arcRadius(up[i - 1], up[i])} ${arcRadius(up[i - 1], up[i])} 0 0 0 ${p(up[i])}`
  d += `L${p(down[down.length - 1])}`
  for (let i = down.length - 2; i >= 0; i--) d += `A${arcRadius(down[i], down[i + 1])} ${arcRadius(down[i], down[i + 1])} 0 0 1 ${p(down[i])}`
  const drips = [1, pts.length - 2].map((i) => {
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const x = (ax + bx) / 2
    const y = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * 0.32 + 0.4
    return `M${r2(x - 1.3)} ${r2(y)}C${r2(x - 1.3)} ${r2(y + 2.6)} ${r2(x + 1.3)} ${r2(y + 2.6)} ${r2(x + 1.3)} ${r2(y)}Z`
  })
  return `${d}Z${drips.join('')}`
})

const BAUBLES = [
  { x: 163, y: 181, r: 3, gold: false },
  { x: 181.5, y: 185, r: 2.8, gold: true },
  { x: 193, y: 179, r: 2.6, gold: false },
  { x: 169, y: 159, r: 2.7, gold: true },
  { x: 186, y: 158.5, r: 2.7, gold: false },
  { x: 172, y: 138.5, r: 2.4, gold: false },
  { x: 182, y: 135, r: 2.3, gold: true },
]

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .sxs-bulb-0 { animation: sxs-twinkle 2.8s ease-in-out infinite; }
  .sxs-bulb-1 { animation: sxs-twinkle 3.4s ease-in-out -1.1s infinite; }
  .sxs-bulb-2 { animation: sxs-twinkle 3s ease-in-out -2s infinite; }
  .sxs-lantern { animation: sxs-lantern 4s ease-in-out infinite; }
  .sxs-star { animation: sxs-lantern 5s ease-in-out -1.5s infinite; }
}
@keyframes sxs-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes sxs-lantern { 0%, 100% { opacity: 0.85; } 50% { opacity: 1; } }
`

export function CelebrationSquareMiniature({ className, title }: IllustrationProps) {
  const { id, url } = useSvgIds('sxs')
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 240"
      className={className}
      {...svgA11yProps(title, id('title'))}
    >
      {title ? <title id={id('title')}>{title}</title> : null}
      <defs>
        <style>{STYLE}</style>
        <radialGradient id={id('glow')} cx="112" cy="110" r="108" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.4" />
          <stop offset="0.42" stopColor="#E9A66B" stopOpacity="0.15" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('lanternGlow')} cx="100" cy="143" r="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.75" />
          <stop offset="0.35" stopColor="#E9A66B" stopOpacity="0.3" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('halo')}>
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="#E9A66B" stopOpacity="0.35" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <filter id={id('soften')} x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
        <radialGradient id={id('fade')}>
          <stop offset="0" stopColor="#071712" />
          <stop offset="0.45" stopColor="#071712" stopOpacity="0.62" />
          <stop offset="1" stopColor="#071712" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('fadeAmber')}>
          <stop offset="0" stopColor="#F5D8A4" />
          <stop offset="0.45" stopColor="#F5D8A4" stopOpacity="0.62" />
          <stop offset="1" stopColor="#F5D8A4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('stone')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D6C4AA" />
          <stop offset="0.16" stopColor="#FFF8EC" />
          <stop offset="0.4" stopColor="#F5EBDD" />
          <stop offset="0.74" stopColor="#D9C9B2" />
          <stop offset="0.92" stopColor="#BBA88E" />
          <stop offset="1" stopColor="#E7CB9C" />
        </linearGradient>
        <linearGradient id={id('stoneTop')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="1" stopColor="#E6D9C4" />
        </linearGradient>
        <linearGradient id={id('column')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E3D3BC" />
          <stop offset="0.3" stopColor="#FFF8EC" />
          <stop offset="0.65" stopColor="#E8DAC5" />
          <stop offset="1" stopColor="#BFAB8F" />
        </linearGradient>
        <linearGradient id={id('columnBack')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#BFAB8F" />
          <stop offset="0.5" stopColor="#D9C9B2" />
          <stop offset="1" stopColor="#A8957A" />
        </linearGradient>
        <linearGradient id={id('interior')} x1="0" y1="114" x2="0" y2="176" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#071712" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#071712" stopOpacity="0.2" />
          <stop offset="1" stopColor="#071712" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('roof')} cx="0.36" cy="0.25" r="0.9">
          <stop offset="0" stopColor="#D97A6E" />
          <stop offset="0.5" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <linearGradient id={id('fascia')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8F352F" />
          <stop offset="0.16" stopColor="#CF6A5F" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="0.82" stopColor="#8F352F" />
          <stop offset="0.95" stopColor="#702823" />
          <stop offset="1" stopColor="#B85A48" />
        </linearGradient>
        <linearGradient id={id('scallop')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7A2C27" />
          <stop offset="0.2" stopColor="#B84C43" />
          <stop offset="0.5" stopColor="#A8443C" />
          <stop offset="0.85" stopColor="#7A2C27" />
          <stop offset="1" stopColor="#9C4A3C" />
        </linearGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0D9A8" />
          <stop offset="0.5" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#A9844B" />
        </linearGradient>
        <linearGradient id={id('goldBand')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A9844B" />
          <stop offset="0.18" stopColor="#F0D9A8" />
          <stop offset="0.55" stopColor="#D9B77B" />
          <stop offset="0.9" stopColor="#8C6A38" />
          <stop offset="1" stopColor="#D9B77B" />
        </linearGradient>
        <linearGradient id={id('snow')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="0.6" stopColor="#F2F3EE" />
          <stop offset="1" stopColor="#C9D2CD" />
        </linearGradient>
        <linearGradient id={id('pine')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5E8C72" />
          <stop offset="0.35" stopColor="#3F6E57" />
          <stop offset="0.75" stopColor="#2E5A47" />
          <stop offset="1" stopColor="#1F4537" />
        </linearGradient>
        <radialGradient id={id('tierSheen')} cx="0.3" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('trunk')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A8754E" />
          <stop offset="0.5" stopColor="#8A5A3B" />
          <stop offset="1" stopColor="#6B4229" />
        </linearGradient>
        <radialGradient id={id('red')} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#E08376" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <radialGradient id={id('goldBall')} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#FFF2D6" />
          <stop offset="0.4" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#8C6A38" />
        </radialGradient>
        <clipPath id={id('roofClip')}>
          <path d={ROOF_SILHOUETTE} />
        </clipPath>
      </defs>

      <circle cx="112" cy="110" r="108" fill={url('glow')} />

      <SnowPlinth />

      {/* platform */}
      <ellipse cx="104" cy="199" rx="61" ry="10" fill={url('fade')} opacity="0.4" />
      <path d={cylinderBand(CX, 183, 54, 189.4, 54.4, 10.8)} fill={url('stone')} />
      <ellipse cx={CX} cy="183" rx="54" ry="10.8" fill={url('stoneTop')} />
      <ellipse cx={CX + 2} cy="184" rx="48" ry="10.4" fill={url('fade')} opacity="0.22" />
      <path d={cylinderBand(CX, 175, 46, 183, 46.3, 9.2)} fill={url('stone')} />
      <path d={cylinderBand(CX, 175, 46, 176.8, 46.05, 9.2)} fill={url('goldBand')} />
      <ellipse cx={CX} cy="175" rx="46" ry="9.2" fill={url('stoneTop')} />
      <ellipse cx={CX} cy="176" rx="39" ry="10" fill={url('fadeAmber')} opacity="0.55" />

      {/* shade under the roof and the far columns */}
      <path d="M53 115C53 140 58 165 59 175L141 175C142 165 147 140 147 115Z" fill={url('interior')} />
      {BACK_COLUMNS.map((c) => (
        <g key={`b${c.x}`}>
          <rect x={c.x - 2.7} y={c.top} width="5.4" height={c.base - c.top} fill={url('columnBack')} />
          <rect x={c.x - 3.8} y={c.base - 2.4} width="7.6" height="2.6" rx="1" fill="#BFAB8F" />
        </g>
      ))}

      {/* hanging lantern */}
      <circle cx="100" cy="143" r="38" fill={url('lanternGlow')} className="sxs-lantern" />
      <path d="M100 118V134" stroke="#A9844B" strokeWidth="0.8" />
      <path d="M96.4 136.6L97.6 133.6H102.4L103.6 136.6Z" fill={url('gold')} />
      <rect x="96.6" y="136.4" width="6.8" height="10" rx="1.4" fill="#F5D8A4" />
      <ellipse cx="100" cy="141.6" rx="1.4" ry="2.6" fill="#FFFDF7" />
      <path d="M96.6 138V145M103.4 138V145" stroke="#A9844B" strokeWidth="0.9" />
      <path d="M96 146.4H104L102.8 149H97.2Z" fill={url('gold')} />

      {SIDE_COLUMNS.concat(FRONT_COLUMNS).map((c) => (
        <g key={`f${c.x}`}>
          <rect x={c.x - 3.3} y={c.top} width="6.6" height={c.base - c.top} fill={url('column')} />
          <rect x={c.x - 3.3} y={c.top} width="6.6" height="14" fill="#3F1512" opacity="0.22" />
          <rect x={c.x - 4.6} y={c.base - 3} width="9.2" height="3.2" rx="1.2" fill={url('column')} />
        </g>
      ))}
      <rect x={FRONT_COLUMNS[1].x + 2.2} y="128" width="1.2" height="52" fill="#F5D8A4" opacity="0.5" />
      <rect x={SIDE_COLUMNS[1].x - 3.4} y="120" width="1.2" height="52" fill="#F5D8A4" opacity="0.35" />

      {/* roof */}
      <path d={cylinderBand(CX, 108.6, EAVE.rx, EAVE.y, EAVE.rx, EAVE.ry)} fill={url('fascia')} />
      <path d={SCALLOPS} fill={url('scallop')} />
      <path d={ROOF_SILHOUETTE} fill={url('roof')} />
      <g clipPath={url('roofClip')}>
        {ROOF_PANELS.map((d) => (
          <path key={d} d={d} fill="#FFFFFF" opacity="0.07" />
        ))}
        {RIBS.map((d) => (
          <path key={d} d={d} fill="none" stroke="#7A2C27" strokeOpacity="0.35" strokeWidth="0.9" />
        ))}
      </g>
      <path d={cylinderBand(CX, 108.6, EAVE.rx, 110.4, EAVE.rx, EAVE.ry)} fill={url('goldBand')} />
      <path d="M60 104.6C66 100.6 71 96 74.6 90.4" fill="none" stroke="#F0A196" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" filter={url('soften')} />

      {/* string lights */}
      <path d={LIGHT_WIRE} fill="none" stroke="#193D32" strokeWidth="0.7" />
      {BULBS.map((b) => (
        <g key={`${b.x}-${b.y}`} className={`sxs-bulb-${b.phase}`}>
          <circle cx={b.x} cy={b.y} r="5.6" fill={url('halo')} />
          <circle cx={b.x} cy={b.y} r="1.6" fill="#FFF3D9" />
        </g>
      ))}

      {/* snow cap and finial */}
      <path
        d="M80.6 74.6C83.6 65.6 90.6 56.4 100 55.8C109.4 56.4 116.4 65.6 119.4 74.6C119.6 76.2 118.4 77.2 117 77.6C116.2 77.8 116.2 78.8 115.8 79.6C115.2 80.8 113.6 80.6 113.4 79.4C113.2 78.6 112 78.4 110.6 78.6C109.6 78.8 109.4 80 109.2 81C108.8 82.6 106.6 82.6 106.4 81C106.2 79.8 105 79.2 103 79.2C101.4 79.2 100.4 79.4 100 80.2C99.6 81.4 99.6 83.4 98 83.6C96.2 83.8 96 82 95.8 80.6C95.6 79.4 94 78.8 92 78.6C90.4 78.4 89.4 79 89 80C88.6 81.4 86.6 81.6 86.4 80C86.2 78.8 85 78 83.4 77.4C81.6 76.8 80.6 76 80.6 74.6Z"
        fill={url('snow')}
      />
      <path d="M84.6 68C87.6 62 92.4 58.4 98.6 57.6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      <path d="M98.8 55.4L99.4 47H100.6L101.2 55.4Z" fill={url('gold')} />
      <circle cx={CX} cy="53.4" r="3.2" fill={url('goldBall')} />
      <circle cx={CX} cy="41" r="13" fill={url('halo')} className="sxs-star" />
      <path d={FINIAL_STAR} fill={url('gold')} />
      <path d="M98.2 37.6L100 34.6" stroke="#FFF6E0" strokeWidth="0.9" strokeLinecap="round" />

      {/* Christmas tree */}
      <ellipse cx="180" cy="201.5" rx="28" ry="7.4" fill={url('fade')} opacity="0.42" />
      <rect x="172.6" y="185" width="7" height="16" rx="1.6" fill={url('trunk')} />
      {TIER_PATHS.map((d, i) => (
        <g key={d}>
          {i > 0 ? <path d={d} transform="translate(1.4 3)" fill="#0B211C" opacity="0.45" filter={url('soften')} /> : null}
          <path d={d} fill={url('pine')} />
          <path d={d} fill={url('tierSheen')} />
          <path d={TIER_SNOW[i]} fill={url('snow')} />
        </g>
      ))}
      {BAUBLES.map((b) => (
        <g key={`${b.x}-${b.y}`}>
          <circle cx={b.x} cy={b.y} r={b.r} fill={b.gold ? url('goldBall') : url('red')} />
          <circle cx={b.x - b.r * 0.35} cy={b.y - b.r * 0.38} r={b.r * 0.28} fill="#FFFFFF" opacity="0.75" />
        </g>
      ))}
      <circle cx="176" cy="107" r="12" fill={url('halo')} className="sxs-star" />
      <path d={TREE_STAR} fill={url('gold')} />

      {/* snow drifts */}
      <path d="M164 201C164.4 198.4 169 197 174 197.4C179.6 197.8 184 199 184.6 201.2C185 203.2 178 204 172 203.8C167 203.6 163.8 202.8 164 201Z" fill={url('snow')} />
    </svg>
  )
}

export default CelebrationSquareMiniature
