import { Fragment } from 'react'
import type { ReactElement } from 'react'
import type { GiftCategory } from '../../../types'
import { HOLLY_LEAF_PATH, boxFaces, cylinderBand, roundedPath } from './shapes'
import type { Point } from './shapes'
import { SNOWFLAKE_PATH_SIMPLE } from './snowflakeGeometry'
import type { SvgIds } from './svgHelpers'
import { svgA11yProps, useSvgIds } from './svgHelpers'

export interface GiftVignetteProps {
  kind: GiftCategory
  className?: string
  title?: string
}

type Art = (ids: SvgIds) => ReactElement

const r2 = (n: number) => Math.round(n * 100) / 100

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .sxg-steam { animation: sxg-steam 4.2s ease-in-out infinite; }
  .sxg-steam-b { animation: sxg-steam 4.2s ease-in-out -1.4s infinite; }
  .sxg-steam-c { animation: sxg-steam 4.2s ease-in-out -2.8s infinite; }
  .sxg-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: sxg-flicker 2.6s ease-in-out infinite; }
  .sxg-halo { animation: sxg-pulse 3.2s ease-in-out infinite; }
  .sxg-note { animation: sxg-note 5s ease-in-out infinite; }
  .sxg-note-b { animation: sxg-note 5s ease-in-out -2.5s infinite; }
}
@keyframes sxg-steam { 0% { opacity: 0; transform: translateY(4px); } 35% { opacity: 0.75; } 100% { opacity: 0; transform: translateY(-7px); } }
@keyframes sxg-flicker { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(0.95, 1.06); } 55% { transform: scale(1.04, 0.95); } 80% { transform: scale(0.98, 1.03); } }
@keyframes sxg-pulse { 0%, 100% { opacity: 0.8; } 50% { opacity: 1; } }
@keyframes sxg-note { 0%, 100% { transform: translate(0, 0); opacity: 0.9; } 50% { transform: translate(1px, -3px); opacity: 0.55; } }
`

/* ── book ─────────────────────────────────────────────────────────────── */

interface BookSpec {
  x: number
  y: number
  w: number
  h: number
  dx: number
  dy: number
}

const BOOK_LOW: BookSpec = { x: 20, y: 76, w: 70, h: 15, dx: 12, dy: -11 }
const BOOK_HIGH: BookSpec = { x: 31, y: 61, w: 55, h: 13, dx: 10, dy: -9 }

/** Faces of a book lying flat, spine towards the viewer, plus its page block and hinge groove. */
function bookParts({ x, y, w, h, dx, dy }: BookSpec) {
  const faces = boxFaces(x, y, w, h, dx, dy, 2.8)
  const t = 1.7
  const slope = dy / dx
  const pages: Point[] = [
    [x + w + 0.6, y + t + 0.6 * slope],
    [x + w + dx - 0.5, y + dy + t - 0.5 * slope],
    [x + w + dx - 0.5, y + h + dy - t - 0.5 * slope],
    [x + w + 0.6, y + h - t + 0.6 * slope],
  ]
  const line = (f: number) => {
    const [ax, ay] = pages[0]
    const [, dy0] = pages[3]
    const yy = ay + (dy0 - ay) * f
    return `M${r2(ax)} ${r2(yy)}L${r2(pages[1][0])} ${r2(yy + (pages[1][1] - ay))}`
  }
  return {
    ...faces,
    pages: `M${pages.map(([px, py]) => `${r2(px)} ${r2(py)}`).join('L')}Z`,
    pageLines: line(0.36) + line(0.68),
    hinge: `M${r2(x + 2.4 + dx * 0.16)} ${r2(y + dy * 0.16)}H${r2(x + w - 1 + dx * 0.16)}`,
    gloss: `M${x + 3} ${y + 1.4}H${x + w - 3}`,
  }
}

const LOW = bookParts(BOOK_LOW)
const HIGH = bookParts(BOOK_HIGH)

const book: Art = ({ url }) => (
  <>
    <ellipse cx="63" cy="93.5" rx="49.5" ry="7.4" fill={url('fade')} opacity="0.34" />
    <path d={LOW.silhouette} fill="#702823" />
    <path d={LOW.side} fill="#8F352F" />
    <path d={LOW.pages} fill={url('pages')} />
    <path d={LOW.pageLines} stroke="#D9C9B2" strokeWidth="0.5" />
    <path d={LOW.front} fill={url('spineRed')} />
    <path d={LOW.top} fill={url('coverRed')} />
    <path d={LOW.gloss} stroke="#E7958A" strokeOpacity="0.7" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M20 80.6H90V82.4H20Z" fill="#FFFFFF" opacity="0.08" />
    <path d="M26 76.6H28V90.4H26ZM82 76.6H84V90.4H82Z" fill={url('goldBar')} />
    <path d="M55 79.4L58.8 83.5L55 87.6L51.2 83.5Z" fill={url('gold')} />
    <ellipse cx="60" cy="74.6" rx="28.5" ry="2.8" fill={url('fadeRed')} opacity="0.5" />

    <g transform="rotate(-4 58 74)">
      <path d={HIGH.silhouette} fill="#1F4537" />
      <path d={HIGH.side} fill="#2E5A47" />
      <path d={HIGH.pages} fill={url('pages')} />
      <path d={HIGH.pageLines} stroke="#D9C9B2" strokeWidth="0.5" />
      <path d={HIGH.front} fill={url('spineGreen')} />
      <path d={HIGH.top} fill={url('coverGreen')} />
      <path d={HIGH.hinge} stroke="#2E5A47" strokeOpacity="0.6" strokeWidth="0.8" strokeLinecap="round" />
      <path d={HIGH.gloss} stroke="#8FB59D" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M31 64.8H86V66.4H31Z" fill="#FFFFFF" opacity="0.08" />
      <path d="M37 61.6H38.8V73.4H37ZM78 61.6H79.8V73.4H78Z" fill={url('goldBar')} />
      <path d="M58.4 64.4L61.6 67.5L58.4 70.6L55.2 67.5Z" fill={url('gold')} />
    </g>
    <path
      d="M89.6 60.4C93.4 61.4 96 64.6 97 69.6C98 75 97.8 84 98.8 95L100.8 93L102.6 95.6C101.8 84.4 101.8 74.6 100.8 68.8C99.6 62.6 96.4 59.4 91.6 58.8Z"
      fill={url('goldRibbon')}
    />
    <path d="M93 61.4C95.6 63.2 97.2 66 97.8 69.6" fill="none" stroke="#FFF6E0" strokeOpacity="0.8" strokeWidth="0.7" strokeLinecap="round" />
  </>
)

/* ── mug ──────────────────────────────────────────────────────────────── */

const mug: Art = ({ url }) => (
  <>
    <ellipse cx="58" cy="95" rx="34.5" ry="7" fill={url('fade')} opacity="0.34" />
    <path
      d="M74 55C84 54.4 91 58.6 91 67.4C91 76.4 84 81 74 80.6L74 74.6C80.6 74.8 84.6 72 84.6 67.4C84.6 62.8 80.6 60.6 74 61Z"
      fill={url('redCyl')}
    />
    <path d="M77 57.4C83 57.6 87.6 60.6 88.6 65.6" fill="none" stroke="#E7958A" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
    <path d="M33 48V86C33 92 42 95.5 54 95.5C66 95.5 75 92 75 86V48A21 5.5 0 0 1 33 48Z" fill={url('redCyl')} />
    <path
      d="M33 48V59C35 61.6 37 62.4 38.4 64.4C39.6 66.6 39.8 70 42 70.2C44.2 70.4 44.2 67 45 65.6C46 64.4 49 65 52 65.4C54.6 65.8 56 66.4 56.6 68.6C57.2 71 57.4 74.4 59.8 74.4C62.2 74.4 62 70.6 62.6 68.4C63.2 66.4 65 65.2 67.6 64.2C69.6 63.4 70.2 64.8 70.8 66.2C71.4 67.8 73.6 67.6 74 65.6C74.4 63.6 75 61 75 59V48A21 5.5 0 0 1 33 48Z"
      fill={url('ivoryCyl')}
    />
    <path d="M37.6 52V60.4" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M38.4 74V86" stroke="#E7958A" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M33 48A21 5.5 0 1 0 75 48A21 5.5 0 1 0 33 48ZM36 48.4A18 4.3 0 1 1 72 48.4A18 4.3 0 1 1 36 48.4Z" fillRule="evenodd" fill="#FFF8EC" />
    <ellipse cx="54" cy="48.4" rx="18" ry="4.3" fill="#D9C9B2" />
    <ellipse cx="54" cy="49.6" rx="17" ry="3.3" fill={url('cocoa')} />
    <ellipse cx="50" cy="49" rx="6" ry="1.1" fill="#C9956A" opacity="0.6" />
    <rect x="44.6" y="46.8" width="5" height="3.6" rx="1.3" fill="#E6D8C2" transform="rotate(-12 47 48.6)" />
    <rect x="44.6" y="46.2" width="5" height="2.8" rx="1.2" fill="#FFFDF7" transform="rotate(-12 47 48.6)" />
    <rect x="56.4" y="47.6" width="4.6" height="3.4" rx="1.2" fill="#E6D8C2" transform="rotate(14 58.7 49.3)" />
    <rect x="56.4" y="47" width="4.6" height="2.6" rx="1.1" fill="#FFFDF7" transform="rotate(14 58.7 49.3)" />
    <g fill="none" stroke="#FFFDF7" strokeWidth="2.4" strokeLinecap="round">
      <path className="sxg-steam" d="M46 41C42.4 35.6 49.6 31.6 46 25.6" opacity="0.55" />
      <path className="sxg-steam-b" d="M55.6 39.4C51.6 32.6 60.4 28.4 56 21" opacity="0.6" />
      <path className="sxg-steam-c" d="M64.6 41C61.6 36 68.4 32.4 65.2 27" opacity="0.5" />
    </g>
  </>
)

/* ── candle ───────────────────────────────────────────────────────────── */

const candle: Art = ({ url }) => (
  <>
    <ellipse cx="60" cy="99" rx="34.5" ry="6.6" fill={url('fade')} opacity="0.34" />
    <circle cx="60" cy="38" r="34" fill={url('flameGlow')} className="sxg-halo" />
    <path d={cylinderBand(60, 93.4, 27, 96.4, 26.4, 6.2)} fill={url('goldCyl')} />
    <ellipse cx="60" cy="93.4" rx="27" ry="6.2" fill={url('gold')} />
    <ellipse cx="60" cy="93" rx="21.6" ry="4.4" fill="#C9A66B" />
    <ellipse cx="62" cy="93.6" rx="19.5" ry="4.2" fill={url('fade')} opacity="0.28" />
    <path d={cylinderBand(60, 48, 15, 92, 15, 3.8)} fill={url('ivoryCyl')} />
    <path d={cylinderBand(60, 48, 15, 92, 15, 3.8)} fill={url('waxGlow')} />
    <path d="M48.4 50.4C48.2 53.4 48.8 57 50.4 57.2C52 57.4 52.2 54 52 51.2Z" fill="#FFF8EC" />
    <path d="M65.6 51.6C65.4 55.4 66 60.4 67.8 60.6C69.6 60.8 69.8 56.4 69.4 51.2Z" fill="#F1E4D0" />
    <ellipse cx="60" cy="48" rx="15" ry="3.8" fill="#FFF8EC" />
    <ellipse cx="60" cy="48.5" rx="11.4" ry="2.5" fill={url('waxPool')} />
    <path d="M60 48.6C60 46.4 60.2 44.4 60.8 42.8" fill="none" stroke="#3F2515" strokeWidth="1.1" strokeLinecap="round" />
    <g className="sxg-flame">
      <path d="M60 21.6C62.6 27.4 64.8 31.8 64.8 36.6C64.8 40.8 62.8 43.6 60.2 43.6C57.6 43.6 55.4 40.8 55.4 36.6C55.4 31.8 57.6 27.4 60 21.6Z" fill={url('flame')} />
      <path d="M60.2 31C61.4 34 62.2 36.2 62.2 38.4C62.2 40.6 61.2 42 60.2 42C59.2 42 58.2 40.6 58.2 38.4C58.2 36.2 59 34 60.2 31Z" fill="#FFFDF7" />
    </g>
    <g transform="translate(36 95.4)">
      <path d={HOLLY_LEAF_PATH} transform="rotate(200) scale(0.62)" fill={url('holly')} />
      <path d={HOLLY_LEAF_PATH} transform="rotate(-22) scale(0.58)" fill={url('holly')} />
      <circle cx="-0.6" cy="-1.4" r="2.1" fill={url('redBall')} />
      <circle cx="2.8" cy="0.2" r="2" fill={url('redBall')} />
      <circle cx="-1.8" cy="-2.2" r="0.5" fill="#FFFFFF" opacity="0.8" />
    </g>
  </>
)

/* ── plant ────────────────────────────────────────────────────────────── */

const LEAVES: { base: number; w: number; tip: Point; tone: 'back' | 'mid' | 'front' }[] = [
  { base: 51, w: 9, tip: [40, 26], tone: 'back' },
  { base: 68.4, w: 9, tip: [80, 29], tone: 'back' },
  { base: 56, w: 10, tip: [50, 13], tone: 'mid' },
  { base: 63.6, w: 10, tip: [68.6, 16], tone: 'mid' },
  { base: 47, w: 8.6, tip: [34, 42], tone: 'front' },
  { base: 72.4, w: 8.6, tip: [86, 45], tone: 'front' },
  { base: 59.6, w: 10.6, tip: [59, 30], tone: 'front' },
]

const leafPath = ({ base, w, tip: [tx, ty] }: (typeof LEAVES)[number]) =>
  `M${base - w / 2} 68C${base - w / 2} 52 ${r2(tx - 1.6)} ${ty + 14} ${tx} ${ty}C${r2(tx + 1.6)} ${ty + 14} ${base + w / 2} 52 ${base + w / 2} 68Z`

const plant: Art = ({ url }) => (
  <>
    <ellipse cx="61" cy="98" rx="29.5" ry="6.8" fill={url('fade')} opacity="0.34" />
    {LEAVES.map((leaf) => (
      <g key={leaf.tip.join()}>
        <path d={leafPath(leaf)} fill={url(`leaf-${leaf.tone}`)} stroke="#D9B77B" strokeOpacity="0.5" strokeWidth="0.7" />
        <path d={leafPath(leaf)} fill={url('leafBands')} opacity="0.5" />
      </g>
    ))}
    <path d={cylinderBand(60, 74, 19, 96, 15, 4.4)} fill={url('terracotta')} />
    <path d={cylinderBand(60, 77.6, 18.7, 81.4, 18.4, 4.4)} fill={url('redCyl')} />
    <path d={cylinderBand(60, 66, 21, 74, 21, 5)} fill={url('terracotta')} />
    <path d={cylinderBand(60, 74, 21, 75.4, 20, 5)} fill="#7A3A2A" opacity="0.35" />
    <path d="M39 66A21 5 0 1 0 81 66A21 5 0 1 0 39 66ZM42 66.6A18 3.8 0 1 1 78 66.6A18 3.8 0 1 1 42 66.6Z" fillRule="evenodd" fill="#D99377" />
    <path d="M42 66.6A18 3.8 0 0 1 78 66.6" fill="none" stroke="#3F2515" strokeWidth="1.6" />
    <path d="M43.6 77.6L45.6 91" stroke="#E7A68F" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M60 84.4C56.2 80.4 49.4 79.6 49 82.8C48.6 85.6 51.4 87.6 54.6 86.6C56.8 86 58.6 85.2 60 84.4Z" fill={url('redBall')} />
    <path d="M60 84.4C63.8 80.4 70.6 79.6 71 82.8C71.4 85.6 68.6 87.6 65.4 86.6C63.2 86 61.4 85.2 60 84.4Z" fill={url('redBall')} />
    <path d="M58.6 86C57.6 88.6 56.2 91 54.6 93.4L57.2 92.6L58.4 94.8C59.4 92 60.2 89.2 60.6 86.4Z" fill="#8F352F" />
    <path d="M61.4 86C62.4 88.6 63.8 91 65.4 93.4L62.8 92.6L61.6 94.8C60.6 92 59.8 89.2 59.4 86.4Z" fill="#7A2C27" />
    <rect x="57.8" y="82.2" width="4.4" height="4.6" rx="1.6" fill={url('redBall')} />
  </>
)

/* ── music: kalimba ───────────────────────────────────────────────────── */

const KALIMBA = roundedPath([[34, 38], [86, 38], [92, 94], [28, 94]], 9)
const TINES = [62, 67, 72, 76.5, 80.5, 76.5, 72, 67, 62].map((end, i) => ({ x: 39.6 + i * 5.1, end }))

const noteShape = 'M0 0C0 1.8-1.6 3-3.4 3C-5 3-5.8 2-5.6 0.9C-5.3-0.8-3.5-1.8-1.8-1.7C-1.2-1.7-0.6-1.5-0.2-1.2V-13.6H1C1.4-11 3.2-9.8 4.6-8.6C6-7.3 6.6-5.6 6-3.8C5.6-5.6 4.2-7 1.2-7.6V0Z'

const music: Art = ({ url }) => (
  <>
    <ellipse cx="62" cy="97.5" rx="37.5" ry="6.8" fill={url('fade')} opacity="0.34" />
    <path d={KALIMBA} transform="translate(2.2 2.8)" fill="#5A3721" />
    <path d={KALIMBA} fill={url('woodFace')} />
    <path d={KALIMBA} fill={url('woodSheen')} />
    <circle cx="60" cy="86" r="7.2" fill="none" stroke="#C2946A" strokeWidth="1.2" />
    <circle cx="60" cy="86" r="5" fill="#3F2515" />
    <path d="M55.6 84.4A5 5 0 0 1 64.4 84.4" fill="none" stroke="#1E120A" strokeWidth="1.6" />
    <rect x="36" y="44" width="48" height="4.6" rx="2" fill="#6B4229" />
    {TINES.map((t) => (
      <rect key={t.x} x={t.x - 1.3} y="42" width="2.6" height={t.end - 42} rx="1.3" fill={url('goldCyl')} />
    ))}
    <rect x="33.6" y="49.4" width="52.8" height="3.6" rx="1.8" fill={url('goldCyl')} />
    <path d="M35.4 50.4H84.6" stroke="#FFF6E0" strokeOpacity="0.8" strokeWidth="0.8" strokeLinecap="round" />
    <circle cx="38" cy="51.2" r="1.1" fill="#8C6A38" />
    <circle cx="82" cy="51.2" r="1.1" fill="#8C6A38" />
    <path d="M37 41.6C42 40.2 52 39.6 60 39.6" stroke="#D9AE84" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" fill="none" />
    <g fill={url('gold')}>
      <g className="sxg-note">
        <path d={noteShape} transform="translate(96 32)" />
      </g>
      <g className="sxg-note-b">
        <path d={noteShape} transform="translate(22 30) scale(0.75)" />
      </g>
    </g>
  </>
)

/* ── scarf ────────────────────────────────────────────────────────────── */

const SPIRAL = (() => {
  const pts: string[] = []
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2 * 2.6
    const r = 2.2 + (i / 64) * 12.6
    pts.push(`${r2(37 + r * Math.cos(a) * 0.72)} ${r2(67 + r * Math.sin(a))}`)
  }
  return `M${pts.join('L')}`
})()

const FRINGE = [0, 1, 2, 3, 4, 5].map((i) => {
  const x = 90.6 + i * 1.3
  const y = 86.6 + i * 1.75
  return `M${r2(x)} ${r2(y)}l${r2(4.6 + (i % 2) * 1.2)} ${r2(0.6 + i * 0.15)}`
})

const scarf: Art = ({ url }) => (
  <>
    <ellipse cx="62" cy="95.5" rx="41.5" ry="7" fill={url('fade')} opacity="0.34" />
    <path d="M46 82C60 85.6 76 86.8 90 86L96.8 95.4C80 97.4 62 96.4 44 91.6Z" fill={url('knitTail')} />
    <path d="M46 82C60 85.6 76 86.8 90 86L96.8 95.4C80 97.4 62 96.4 44 91.6Z" fill={url('knit')} opacity="0.5" />
    <path d="M79.6 86.4L84.2 86.3L89.8 95.9L85 96.2Z" fill={url('ivoryFlat')} />
    <path d="M71.6 86.6L73.6 86.6L78.4 96.4L76.2 96.5Z" fill={url('ivoryFlat')} />
    <path d="M48 83C60 86.4 76 87.6 89 86.8" fill="none" stroke="#E7958A" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
    <ellipse cx="60" cy="86.4" rx="18.5" ry="3.2" fill={url('fadeRed')} opacity="0.45" />
    <g stroke="#B84C43" strokeWidth="1.9" strokeLinecap="round">
      {FRINGE.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
    <path d="M37 49H80C86.6 49 89.6 58 89.6 67S86.6 85 80 85H37Z" fill={url('knitRoll')} />
    <path d="M37 49H80C86.6 49 89.6 58 89.6 67S86.6 85 80 85H37Z" fill={url('knit')} opacity="0.55" />
    <path d="M58 49.2H64.4V84.8H58Z" fill={url('ivoryRoll')} />
    <path d="M42 52.6H84" stroke="#E7958A" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx="37" cy="67" rx="13" ry="18" fill={url('scarfEnd')} />
    <path d={SPIRAL} fill="none" stroke="#702823" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M28.6 57C31 52.4 34.4 50 38 49.6" fill="none" stroke="#E7958A" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
  </>
)

/* ── stationery: notebook and fountain pen ────────────────────────────── */

const NOTEBOOK_COVER = roundedPath([[20, 84], [38, 60], [98, 60], [80, 84]], 4)
const NOTEBOOK_EDGE = roundedPath([[20, 84], [80, 84], [98, 60], [98, 66], [80, 90], [20, 90]], 3)

const stationery: Art = ({ url, href }) => (
  <>
    <ellipse cx="60" cy="93" rx="47.5" ry="7.4" fill={url('fade')} opacity="0.34" />
    <path d={NOTEBOOK_EDGE} fill="#1F4537" />
    <path d="M21.6 85.4H79.4L96.8 62.4V65.6L79.6 88.6H21.6Z" fill={url('pages')} />
    <path d="M24 87H79M82 85.4L96.8 65.6" stroke="#D9C9B2" strokeWidth="0.5" />
    <path d={NOTEBOOK_COVER} fill={url('coverGreen')} />
    <use href={href('flake')} transform="matrix(0.13 0 -0.078 0.104 58.4 72.4)" fill="none" stroke="#6E9A80" strokeOpacity="0.55" strokeWidth="8" strokeLinecap="round" />
    <use href={href('flake')} transform="matrix(0.13 0 -0.078 0.104 58 72)" fill="none" stroke="#1F4537" strokeOpacity="0.6" strokeWidth="8" strokeLinecap="round" />
    <path d="M70.4 84L88.4 60H91.2L73.2 84Z" fill={url('redFace')} />
    <path d="M70.4 84H73.2V90H70.4Z" fill="#8F352F" />
    <path d="M38 84.6C38.4 88.6 38.2 93 37.6 97.4L39.6 95.6L41.4 98C42 93.6 42 88.8 41.4 84.6Z" fill={url('goldRibbon')} />
    <path d="M24 83.4L40 62" stroke="#8FB59D" strokeOpacity="0.5" strokeWidth="0.9" strokeLinecap="round" />
    <g transform="translate(36 82) rotate(-33)">
      <rect x="1" y="1.6" width="58" height="6.4" rx="3.2" fill="#0B211C" opacity="0.35" filter={url('soften')} />
      <path d="M0 0L9.6-2.7V2.7Z" fill={url('gold')} />
      <path d="M1.6 0H6.4" stroke="#8C6A38" strokeWidth="0.5" />
      <circle cx="6.8" cy="0" r="0.55" fill="#8C6A38" />
      <rect x="9" y="-2.8" width="7" height="5.6" rx="1.6" fill="#2E2014" />
      <rect x="15" y="-3.2" width="26" height="6.4" rx="2" fill={url('penBarrel')} />
      <rect x="40.4" y="-3.3" width="2.6" height="6.6" fill={url('gold')} />
      <rect x="42.6" y="-3.4" width="16" height="6.8" rx="3.2" fill={url('penBarrel')} />
      <rect x="44.4" y="-4.3" width="12.4" height="1.4" rx="0.7" fill={url('goldBar')} />
      <circle cx="45" cy="-3.4" r="1" fill="#D9B77B" />
      <path d="M17 -2H56" stroke="#F0A196" strokeOpacity="0.6" strokeWidth="0.8" strokeLinecap="round" />
    </g>
  </>
)

/* ── sweets: cookie tin and wrapped chocolates ────────────────────────── */

const SWEETS_STAR = (() => {
  const pts: Point[] = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 10 : 5.2
    const a = ((-90 + i * 36) * Math.PI) / 180
    return [52 + r * Math.cos(a), 56 + r * Math.sin(a) * 0.92]
  })
  return roundedPath(pts, 1.4)
})()

const LID_FLAKE = 'matrix(0.11 0.02 -0.03 0.15 85 64)'

const sweets: Art = ({ url, href }) => (
  <>
    <ellipse cx="60" cy="96" rx="45.5" ry="7.2" fill={url('fade')} opacity="0.34" />
    <g transform="rotate(14 84 64)">
      <ellipse cx="86" cy="64.6" rx="17" ry="22" fill="#702823" />
      <ellipse cx="84" cy="64" rx="17" ry="22" fill={url('redBall')} />
      <ellipse cx="84" cy="64" rx="17" ry="22" fill="none" stroke={url('gold')} strokeWidth="2.4" />
      <ellipse cx="84" cy="64" rx="12.6" ry="17.4" fill="none" stroke="#D9B77B" strokeOpacity="0.6" strokeWidth="0.8" />
    </g>
    <use href={href('flake')} transform={LID_FLAKE} fill="none" stroke="#F0D9A8" strokeWidth="7" strokeLinecap="round" />
    <ellipse cx="52" cy="62" rx="27" ry="7.4" fill="#5A1F1B" />
    <ellipse cx="52" cy="63" rx="25" ry="6.2" fill="#3F1512" />
    <g transform="rotate(-18 40 58)">
      <ellipse cx="40" cy="58" rx="9.4" ry="4.4" fill="#A86046" />
      <ellipse cx="40" cy="57.2" rx="9.4" ry="4" fill={url('cookie')} />
      <circle cx="37" cy="56.6" r="0.9" fill="#FFF8EC" />
      <circle cx="41.6" cy="55.8" r="0.9" fill="#FFF8EC" />
      <circle cx="43" cy="58.4" r="0.9" fill="#FFF8EC" />
    </g>
    <g transform="rotate(12 64 57)">
      <ellipse cx="64" cy="57.6" rx="9.6" ry="4.4" fill="#A86046" />
      <ellipse cx="64" cy="56.8" rx="9.6" ry="4" fill={url('cookie')} />
      <path d="M58 56.4C61 55 66 55 70 56.8" fill="none" stroke="#FFF8EC" strokeWidth="1" strokeLinecap="round" />
    </g>
    <path d={SWEETS_STAR} transform="translate(0.8 1)" fill="#8F4A35" />
    <path d={SWEETS_STAR} fill={url('cookie')} />
    <path d={SWEETS_STAR} fill="none" stroke="#FFF8EC" strokeWidth="0.9" transform="translate(52 56) scale(0.78) translate(-52 -56)" />
    <path d={cylinderBand(52, 62, 27, 90, 27, 7.4)} fill={url('redCyl')} />
    <path d={cylinderBand(52, 62, 27, 65.6, 27, 7.4)} fill={url('goldCyl')} />
    <path d={cylinderBand(52, 85.6, 27, 89, 27, 7.4)} fill={url('goldCyl')} />
    <path d="M25 62A27 7.4 0 0 1 79 62" fill="none" stroke={url('gold')} strokeWidth="1.6" />
    <use href={href('flake')} transform="translate(52 77.4) scale(0.1)" fill="none" stroke="#F0D9A8" strokeWidth="10" strokeLinecap="round" />
    <g fill="#F5EBDD" opacity="0.85">
      <circle cx="34" cy="76.6" r="1" />
      <circle cx="70" cy="76.6" r="1" />
      <circle cx="29" cy="75.4" r="0.8" />
      <circle cx="75" cy="75.4" r="0.8" />
    </g>
    <path d="M30.6 68V84" stroke="#E7958A" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
    <g transform="translate(91 92) rotate(-12)">
      <path d="M-5 0L-10.6-4.2L-9.6 0L-10.6 4.2Z" fill={url('gold')} />
      <path d="M5 0L10.6-4.2L9.6 0L10.6 4.2Z" fill="#A9844B" />
      <ellipse cx="0" cy="0" rx="6.4" ry="4.6" fill={url('goldBall')} />
      <ellipse cx="-1.8" cy="-1.6" rx="2" ry="1" fill="#FFF6E0" opacity="0.8" />
    </g>
    <g transform="translate(22 93) rotate(10)">
      <path d="M-4.6 0L-9.4-3.6L-8.6 0L-9.4 3.6Z" fill="#CF6A5F" />
      <path d="M4.6 0L9.4-3.6L8.6 0L9.4 3.6Z" fill="#8F352F" />
      <ellipse cx="0" cy="0" rx="5.8" ry="4.2" fill={url('redBall')} />
      <ellipse cx="-1.6" cy="-1.4" rx="1.8" ry="0.9" fill="#FFFFFF" opacity="0.6" />
    </g>
  </>
)

/* ── game: box, dice and a pawn ───────────────────────────────────────── */

const GAME_BOX = boxFaces(20, 68, 60, 12, 18, -16, 3)
const DIE_A = boxFaces(28, 84, 15, 13, 5.6, -4.8, 3.2)
const DIE_B = boxFaces(50, 81, 14, 12.4, 5.4, -4.6, 3)

/** Little checkerboard printed on the lid, following the lid's slant. */
const BOARD_CELLS = (() => {
  const o: Point = [20, 68]
  const u: Point = [60, 0]
  const v: Point = [18, -16]
  const at = (s: number, t: number): Point => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t]
  const cells: { d: string; dark: boolean }[] = []
  const n = 4
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const s0 = 0.3 + (i * 0.4) / n
      const s1 = 0.3 + ((i + 1) * 0.4) / n
      const t0 = 0.18 + (j * 0.64) / n
      const t1 = 0.18 + ((j + 1) * 0.64) / n
      const pts = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)]
      cells.push({ d: `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`, dark: (i + j) % 2 === 1 })
    }
  }
  return cells
})()

const BOARD_FRAME = (() => {
  const at = (s: number, t: number) => `${r2(20 + 60 * s + 18 * t)} ${r2(68 - 16 * t)}`
  return `M${at(0.27, 0.12)}L${at(0.73, 0.12)}L${at(0.73, 0.88)}L${at(0.27, 0.88)}Z`
})()

const pip = (cx: number, cy: number, rx = 1.3, ry = 1.3, rotate = 0) => (
  <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} transform={rotate ? `rotate(${rotate} ${cx} ${cy})` : undefined} />
)

const game: Art = ({ url }) => (
  <>
    <ellipse cx="60" cy="96" rx="47.5" ry="7.4" fill={url('fade')} opacity="0.34" />
    <path d={GAME_BOX.silhouette} fill="#4A2C1A" />
    <path d={GAME_BOX.side} fill="#6B4229" />
    <path d={GAME_BOX.front} fill={url('woodFront')} />
    <path d={GAME_BOX.top} fill={url('woodFace')} />
    <path d={BOARD_FRAME} fill={url('gold')} />
    {BOARD_CELLS.map((c) => (
      <path key={c.d} d={c.d} fill={c.dark ? '#B84C43' : '#F5EBDD'} />
    ))}
    <path d="M22.4 69.6H78" stroke="#D9AE84" strokeOpacity="0.7" strokeWidth="0.8" strokeLinecap="round" />
    <path d="M20.6 74.2H79.4M80.4 74.2L97.4 59.2" stroke="#4A2C1A" strokeOpacity="0.55" strokeWidth="0.8" />

    <ellipse cx="38" cy="97.6" rx="13.5" ry="3.6" fill={url('fade')} opacity="0.34" />
    <path d={DIE_A.silhouette} fill="#BFAB8F" />
    <path d={DIE_A.side} fill="#D9C9B2" />
    <path d={DIE_A.front} fill={url('ivoryFlat')} />
    <path d={DIE_A.top} fill="#FFFDF7" />
    <g fill="#193D32">
      {pip(31.8, 87.6)}
      {pip(35.5, 90.5)}
      {pip(39.2, 93.4)}
      {pip(45.6, 88.2, 0.7, 1.1, -40)}
      {pip(47.4, 92.6, 0.7, 1.1, -40)}
    </g>
    <ellipse cx="38.2" cy="81.6" rx="1.6" ry="0.8" fill="#B84C43" />

    <g transform="rotate(-8 57 93)">
      <ellipse cx="58" cy="94.4" rx="12.5" ry="3.4" fill={url('fade')} opacity="0.34" />
      <path d={DIE_B.silhouette} fill="#BFAB8F" />
      <path d={DIE_B.side} fill="#D9C9B2" />
      <path d={DIE_B.front} fill={url('ivoryFlat')} />
      <path d={DIE_B.top} fill="#FFFDF7" />
      <g fill="#193D32">
        {pip(53.6, 84.6)}
        {pip(60.4, 84.6)}
        {pip(53.6, 90.4)}
        {pip(60.4, 90.4)}
        {pip(56.8, 78.6, 1.2, 0.6)}
        {pip(60.8, 78.6, 1.2, 0.6)}
        {pip(66.7, 85.2, 0.7, 1.1, -40)}
      </g>
    </g>

    <ellipse cx="88" cy="95.4" rx="9.4" ry="3.2" fill={url('fade')} opacity="0.38" />
    <ellipse cx="87" cy="93.6" rx="6.4" ry="2.2" fill="#8F352F" />
    <path d="M80.6 93.4C80.6 91.6 83.4 90.6 87 90.6S93.4 91.6 93.4 93.4C93.4 94.6 90.6 95.4 87 95.4S80.6 94.6 80.6 93.4Z" fill={url('redCyl')} />
    <path d="M82.6 91.8C83.6 87 84.6 83.6 85 81H89C89.4 83.6 90.4 87 91.4 91.8C89 92.8 85 92.8 82.6 91.8Z" fill={url('redCyl')} />
    <circle cx="87" cy="78.4" r="4.4" fill={url('redBall')} />
    <circle cx="85.6" cy="76.8" r="1.1" fill="#FFFFFF" opacity="0.75" />
  </>
)

/* ── coffee: kraft bag and beans ──────────────────────────────────────── */

const BAG_FRONT = roundedPath([[34, 40], [76, 40], [80, 96], [30, 96]], 3)
const BAG_SIDE = roundedPath([[76, 40], [86, 35.6], [90, 91.6], [80, 96]], 2.4)
const BAG_TOP = roundedPath([[33, 30], [76.6, 30], [77, 42], [33.4, 42]], 2.4)
const BAG_TOP_SIDE = roundedPath([[76.6, 30], [86.4, 26.2], [86.2, 37.4], [77, 42]], 2)
const BEANS = [
  { x: 24, y: 97.4, r: 32 },
  { x: 33, y: 101.6, r: -24 },
  { x: 88, y: 99.4, r: 64 },
  { x: 97, y: 95, r: -10 },
  { x: 79, y: 102.2, r: 18 },
]

const coffee: Art = ({ url }) => (
  <>
    <ellipse cx="62" cy="98" rx="41.5" ry="7.4" fill={url('fade')} opacity="0.34" />
    <path d={BAG_SIDE} fill={url('kraftSide')} />
    <path d={BAG_FRONT} fill={url('kraft')} />
    <path d="M37 44C36 60 34.6 78 33.4 92" stroke="#E3BE95" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M78.2 42L82 94" stroke="#7E5235" strokeOpacity="0.35" strokeWidth="1" />
    <path d={BAG_TOP_SIDE} fill="#8A5A3B" />
    <path d={BAG_TOP} fill={url('kraftTop')} />
    <ellipse cx="55.3" cy="43" rx="23" ry="1.9" fill={url('fadeWarm')} opacity="0.5" />
    <rect x="29.4" y="34.2" width="59.6" height="2.6" rx="1.3" fill={url('goldBar')} />
    <path d="M30.4 35.6L28.8 39.6M88.2 35.4L89.8 31.4" stroke="#A9844B" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M34.6 31.4H76" stroke="#E3BE95" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round" />
    <path d="M44 54H67Q70 54 70 57V79Q70 82 67 82H44Q41 82 41 79V57Q41 54 44 54Z" fill={url('ivoryFlat')} />
    <path d="M44 55.6H67Q68.4 55.6 68.4 57V79Q68.4 80.4 67 80.4H44Q42.6 80.4 42.6 79V57Q42.6 55.6 44 55.6Z" fill="none" stroke="#D9B77B" strokeWidth="0.7" />
    <g transform="translate(55.5 66.6) rotate(-30)">
      <ellipse cx="0" cy="0" rx="5.6" ry="7.6" fill={url('bean')} />
      <path d="M0.4-6.6C-2.4-2.6 2.6 2 -0.4 6.6" fill="none" stroke="#F5EBDD" strokeWidth="1.1" strokeLinecap="round" />
    </g>
    <path d="M41 75.4H70V78.4H41Z" fill="#B84C43" />
    {BEANS.map((b) => (
      <g key={`${b.x}-${b.y}`} transform={`translate(${b.x} ${b.y}) rotate(${b.r})`}>
        <ellipse cx="0.5" cy="1.4" rx="5" ry="3.2" fill={url('fade')} opacity="0.4" />
        <ellipse cx="0" cy="0" rx="4" ry="2.8" fill={url('bean')} />
        <path d="M-3.2 0.4C-1.4-0.8 1.4 0.8 3.2-0.4" fill="none" stroke="#2A170C" strokeWidth="0.8" strokeLinecap="round" />
      </g>
    ))}
  </>
)

type IdFn = SvgIds['id']

/** Every gradient, pattern and filter a vignette may need; each kind only renders the ones it uses. */
const DEFS = {
  soften: (id: IdFn) => (
    <filter id={id('soften')} x="-50%" y="-100%" width="200%" height="300%">
      <feGaussianBlur stdDeviation="0.6" />
    </filter>
  ),
  fade: (id: IdFn) => (
    <radialGradient id={id('fade')}>
      <stop offset="0" stopColor="#071712" />
      <stop offset="0.45" stopColor="#071712" stopOpacity="0.62" />
      <stop offset="1" stopColor="#071712" stopOpacity="0" />
    </radialGradient>
  ),
  fadeWarm: (id: IdFn) => (
    <radialGradient id={id('fadeWarm')}>
      <stop offset="0" stopColor="#2A170C" />
      <stop offset="0.45" stopColor="#2A170C" stopOpacity="0.62" />
      <stop offset="1" stopColor="#2A170C" stopOpacity="0" />
    </radialGradient>
  ),
  fadeRed: (id: IdFn) => (
    <radialGradient id={id('fadeRed')}>
      <stop offset="0" stopColor="#3F1512" />
      <stop offset="0.45" stopColor="#3F1512" stopOpacity="0.62" />
      <stop offset="1" stopColor="#3F1512" stopOpacity="0" />
    </radialGradient>
  ),
  redFace: (id: IdFn) => (
    <linearGradient id={id('redFace')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#D2705F" />
      <stop offset="0.5" stopColor="#B84C43" />
      <stop offset="1" stopColor="#9C3D36" />
    </linearGradient>
  ),
  redCyl: (id: IdFn) => (
    <linearGradient id={id('redCyl')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#8F352F" />
      <stop offset="0.16" stopColor="#CF6A5F" />
      <stop offset="0.45" stopColor="#B84C43" />
      <stop offset="0.8" stopColor="#8F352F" />
      <stop offset="0.94" stopColor="#702823" />
      <stop offset="1" stopColor="#B85A48" />
    </linearGradient>
  ),
  redBall: (id: IdFn) => (
    <radialGradient id={id('redBall')} cx="0.35" cy="0.3" r="0.78">
      <stop offset="0" stopColor="#E08376" />
      <stop offset="0.45" stopColor="#B84C43" />
      <stop offset="1" stopColor="#7A2C27" />
    </radialGradient>
  ),
  gold: (id: IdFn) => (
    <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#F0D9A8" />
      <stop offset="0.5" stopColor="#D9B77B" />
      <stop offset="1" stopColor="#A9844B" />
    </linearGradient>
  ),
  goldCyl: (id: IdFn) => (
    <linearGradient id={id('goldCyl')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#A9844B" />
      <stop offset="0.2" stopColor="#F0D9A8" />
      <stop offset="0.55" stopColor="#D9B77B" />
      <stop offset="0.88" stopColor="#8C6A38" />
      <stop offset="1" stopColor="#C9A66B" />
    </linearGradient>
  ),
  goldBar: (id: IdFn) => (
    <linearGradient id={id('goldBar')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#F0D9A8" />
      <stop offset="1" stopColor="#A9844B" />
    </linearGradient>
  ),
  goldBall: (id: IdFn) => (
    <radialGradient id={id('goldBall')} cx="0.35" cy="0.3" r="0.78">
      <stop offset="0" stopColor="#FFF2D6" />
      <stop offset="0.4" stopColor="#D9B77B" />
      <stop offset="1" stopColor="#8C6A38" />
    </radialGradient>
  ),
  goldRibbon: (id: IdFn) => (
    <linearGradient id={id('goldRibbon')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#F0D9A8" />
      <stop offset="1" stopColor="#B8935A" />
    </linearGradient>
  ),
  ivoryCyl: (id: IdFn) => (
    <linearGradient id={id('ivoryCyl')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#D6C4AA" />
      <stop offset="0.18" stopColor="#FFF8EC" />
      <stop offset="0.42" stopColor="#F5EBDD" />
      <stop offset="0.76" stopColor="#D9C9B2" />
      <stop offset="0.93" stopColor="#BBA88E" />
      <stop offset="1" stopColor="#E7CB9C" />
    </linearGradient>
  ),
  ivoryFlat: (id: IdFn) => (
    <linearGradient id={id('ivoryFlat')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFDF7" />
      <stop offset="1" stopColor="#E6D8C2" />
    </linearGradient>
  ),
  pages: (id: IdFn) => (
    <linearGradient id={id('pages')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#FFF8EC" />
      <stop offset="1" stopColor="#E2D2BB" />
    </linearGradient>
  ),
  spineRed: (id: IdFn) => (
    <linearGradient id={id('spineRed')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D2705F" />
      <stop offset="0.4" stopColor="#B84C43" />
      <stop offset="1" stopColor="#8F352F" />
    </linearGradient>
  ),
  coverRed: (id: IdFn) => (
    <linearGradient id={id('coverRed')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#DC8073" />
      <stop offset="1" stopColor="#B84C43" />
    </linearGradient>
  ),
  spineGreen: (id: IdFn) => (
    <linearGradient id={id('spineGreen')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5E8C72" />
      <stop offset="0.4" stopColor="#3F6E57" />
      <stop offset="1" stopColor="#2E5A47" />
    </linearGradient>
  ),
  coverGreen: (id: IdFn) => (
    <linearGradient id={id('coverGreen')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#6E9A80" />
      <stop offset="0.55" stopColor="#4F7F66" />
      <stop offset="1" stopColor="#3F6E57" />
    </linearGradient>
  ),
  pineFace: (id: IdFn) => (
    <linearGradient id={id('pineFace')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#4F7F66" />
      <stop offset="0.5" stopColor="#3F6E57" />
      <stop offset="1" stopColor="#2E5A47" />
    </linearGradient>
  ),
  woodFace: (id: IdFn) => (
    <linearGradient id={id('woodFace')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#C2946A" />
      <stop offset="0.5" stopColor="#A8754E" />
      <stop offset="1" stopColor="#8A5A3B" />
    </linearGradient>
  ),
  woodFront: (id: IdFn) => (
    <linearGradient id={id('woodFront')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#9C6A45" />
      <stop offset="0.5" stopColor="#8A5A3B" />
      <stop offset="1" stopColor="#6B4229" />
    </linearGradient>
  ),
  woodSheen: (id: IdFn) => (
    <radialGradient id={id('woodSheen')} cx="0.3" cy="0.25" r="0.7">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
      <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
    </radialGradient>
  ),
  cocoa: (id: IdFn) => (
    <linearGradient id={id('cocoa')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#A8754E" />
      <stop offset="0.5" stopColor="#8A5A3B" />
      <stop offset="1" stopColor="#6B4229" />
    </linearGradient>
  ),
  flameGlow: (id: IdFn) => (
    <radialGradient id={id('flameGlow')}>
      <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.7" />
      <stop offset="0.35" stopColor="#E9A66B" stopOpacity="0.25" />
      <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
    </radialGradient>
  ),
  flame: (id: IdFn) => (
    <linearGradient id={id('flame')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E9A66B" />
      <stop offset="0.45" stopColor="#F5D8A4" />
      <stop offset="1" stopColor="#FFF6E4" />
    </linearGradient>
  ),
  waxGlow: (id: IdFn) => (
    <linearGradient id={id('waxGlow')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.75" />
      <stop offset="0.35" stopColor="#F5D8A4" stopOpacity="0.15" />
      <stop offset="1" stopColor="#F5D8A4" stopOpacity="0" />
    </linearGradient>
  ),
  waxPool: (id: IdFn) => (
    <radialGradient id={id('waxPool')} cx="0.5" cy="0.4" r="0.6">
      <stop offset="0" stopColor="#FFF6E4" />
      <stop offset="1" stopColor="#F0D9A8" />
    </radialGradient>
  ),
  holly: (id: IdFn) => (
    <linearGradient id={id('holly')} x1="0" y1="-6" x2="0" y2="6" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#4F7F66" />
      <stop offset="0.5" stopColor="#3F6E57" />
      <stop offset="0.52" stopColor="#2E5A47" />
      <stop offset="1" stopColor="#1F4537" />
    </linearGradient>
  ),
  terracotta: (id: IdFn) => (
    <linearGradient id={id('terracotta')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#A85F47" />
      <stop offset="0.18" stopColor="#E09A80" />
      <stop offset="0.45" stopColor="#C9795F" />
      <stop offset="0.82" stopColor="#A35A42" />
      <stop offset="0.95" stopColor="#8E4A36" />
      <stop offset="1" stopColor="#C9795F" />
    </linearGradient>
  ),
  'leaf-back': (id: IdFn) => (
    <linearGradient id={id('leaf-back')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#3F6E57" />
      <stop offset="1" stopColor="#1F4537" />
    </linearGradient>
  ),
  'leaf-mid': (id: IdFn) => (
    <linearGradient id={id('leaf-mid')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#5E8C72" />
      <stop offset="0.5" stopColor="#3F6E57" />
      <stop offset="1" stopColor="#2E5A47" />
    </linearGradient>
  ),
  'leaf-front': (id: IdFn) => (
    <linearGradient id={id('leaf-front')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#6E9A80" />
      <stop offset="0.5" stopColor="#4F7F66" />
      <stop offset="1" stopColor="#2E5A47" />
    </linearGradient>
  ),
  leafBands: (id: IdFn) => (
    <pattern id={id('leafBands')} width="9" height="6" patternUnits="userSpaceOnUse">
      <path d="M0 2.2C2.2 1 4.4 3.4 9 1.8" fill="none" stroke="#7FA68E" strokeWidth="1" />
    </pattern>
  ),
  knit: (id: IdFn) => (
    <pattern id={id('knit')} width="4.4" height="3.6" patternUnits="userSpaceOnUse">
      <path d="M0.4 0.6L2.2 2.8L4 0.6" fill="none" stroke="#702823" strokeWidth="0.8" strokeLinecap="round" />
    </pattern>
  ),
  knitRoll: (id: IdFn) => (
    <linearGradient id={id('knitRoll')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D2705F" />
      <stop offset="0.42" stopColor="#B84C43" />
      <stop offset="1" stopColor="#7A2C27" />
    </linearGradient>
  ),
  ivoryRoll: (id: IdFn) => (
    <linearGradient id={id('ivoryRoll')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#FFF8EC" />
      <stop offset="0.5" stopColor="#F0E4D2" />
      <stop offset="1" stopColor="#C4B297" />
    </linearGradient>
  ),
  knitTail: (id: IdFn) => (
    <linearGradient id={id('knitTail')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#9C3D36" />
      <stop offset="1" stopColor="#B84C43" />
    </linearGradient>
  ),
  scarfEnd: (id: IdFn) => (
    <radialGradient id={id('scarfEnd')} cx="0.4" cy="0.38" r="0.7">
      <stop offset="0" stopColor="#C55A4F" />
      <stop offset="0.7" stopColor="#B84C43" />
      <stop offset="1" stopColor="#8F352F" />
    </radialGradient>
  ),
  penBarrel: (id: IdFn) => (
    <linearGradient id={id('penBarrel')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E08376" />
      <stop offset="0.4" stopColor="#B84C43" />
      <stop offset="1" stopColor="#702823" />
    </linearGradient>
  ),
  cookie: (id: IdFn) => (
    <linearGradient id={id('cookie')} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#F0C08A" />
      <stop offset="0.6" stopColor="#E9A66B" />
      <stop offset="1" stopColor="#C9795F" />
    </linearGradient>
  ),
  kraft: (id: IdFn) => (
    <linearGradient id={id('kraft')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#D9AE84" />
      <stop offset="0.5" stopColor="#C8996D" />
      <stop offset="1" stopColor="#B07E55" />
    </linearGradient>
  ),
  kraftSide: (id: IdFn) => (
    <linearGradient id={id('kraftSide')} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#9A6A45" />
      <stop offset="0.8" stopColor="#8A5A3B" />
      <stop offset="1" stopColor="#B07E55" />
    </linearGradient>
  ),
  kraftTop: (id: IdFn) => (
    <linearGradient id={id('kraftTop')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D9AE84" />
      <stop offset="1" stopColor="#B8875E" />
    </linearGradient>
  ),
  bean: (id: IdFn) => (
    <radialGradient id={id('bean')} cx="0.35" cy="0.3" r="0.8">
      <stop offset="0" stopColor="#A8754E" />
      <stop offset="0.5" stopColor="#6B4229" />
      <stop offset="1" stopColor="#3F2515" />
    </radialGradient>
  ),
  flake: (id: IdFn) => (
    <path id={id('flake')} d={SNOWFLAKE_PATH_SIMPLE} />
  ),
}

type DefName = keyof typeof DEFS

interface Vignette {
  draw: Art
  uses: DefName[]
  animated?: boolean
}

const ART: Record<GiftCategory, Vignette> = {
  book: {
    draw: book,
    uses: ['fade', 'fadeRed', 'gold', 'goldBar', 'goldRibbon', 'pages', 'spineRed', 'coverRed', 'spineGreen', 'coverGreen'],
  },
  mug: { draw: mug, uses: ['fade', 'redCyl', 'ivoryCyl', 'cocoa'], animated: true },
  candle: {
    draw: candle,
    uses: ['fade', 'redBall', 'gold', 'goldCyl', 'ivoryCyl', 'flameGlow', 'flame', 'waxGlow', 'waxPool', 'holly'],
    animated: true,
  },
  plant: {
    draw: plant,
    uses: ['fade', 'redCyl', 'redBall', 'terracotta', 'leaf-back', 'leaf-mid', 'leaf-front', 'leafBands'],
  },
  music: { draw: music, uses: ['fade', 'gold', 'goldCyl', 'woodFace', 'woodSheen'], animated: true },
  scarf: { draw: scarf, uses: ['fade', 'fadeRed', 'ivoryFlat', 'knit', 'knitRoll', 'ivoryRoll', 'knitTail', 'scarfEnd'] },
  stationery: {
    draw: stationery,
    uses: ['soften', 'fade', 'redFace', 'gold', 'goldBar', 'goldRibbon', 'pages', 'coverGreen', 'penBarrel', 'flake'],
  },
  sweets: { draw: sweets, uses: ['fade', 'redCyl', 'redBall', 'gold', 'goldCyl', 'goldBall', 'cookie', 'flake'] },
  game: { draw: game, uses: ['fade', 'redCyl', 'redBall', 'gold', 'ivoryFlat', 'woodFace', 'woodFront'] },
  coffee: { draw: coffee, uses: ['fade', 'fadeWarm', 'goldBar', 'ivoryFlat', 'kraft', 'kraftSide', 'kraftTop', 'bean'] },
}

export function GiftVignette({ kind, className, title }: GiftVignetteProps) {
  const ids = useSvgIds('sxg')
  const { id } = ids
  const art = ART[kind] ?? ART.book
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      className={className}
      {...svgA11yProps(title, id('title'))}
    >
      {title ? <title id={id('title')}>{title}</title> : null}
      <defs>
        {art.animated ? <style>{STYLE}</style> : null}
        {art.uses.map((name) => (
          <Fragment key={name}>{DEFS[name](id)}</Fragment>
        ))}
      </defs>
      {art.draw(ids)}
    </svg>
  )
}

export default GiftVignette
