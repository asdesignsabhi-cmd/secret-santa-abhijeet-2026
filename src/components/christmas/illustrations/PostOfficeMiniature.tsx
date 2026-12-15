import { SnowPlinth } from './SnowPlinth'
import { SPARKLE_PATH, cylinderBand } from './shapes'
import { SNOWFLAKE_PATH_SIMPLE } from './snowflakeGeometry'
import type { IllustrationProps } from './svgHelpers'
import { svgA11yProps, useSvgIds } from './svgHelpers'

const round = (n: number) => Math.round(n * 100) / 100

const WREATH = { x: 120, y: 150, r: 14.6 }
const LEAF = 'M-6 0C-3.2-3.3 3.2-3.3 6 0C3.2 3.3-3.2 3.3-6 0Z'
const LEAF_TONES = ['#5E8C72', '#4F7F66', '#3F6E57', '#2E5A47', '#24503F']

/** Evergreen sprigs arranged around the ring; lighter where the upper-left light hits. */
const WREATH_LEAVES = Array.from({ length: 26 }, (_, i) => {
  const outer = i % 2 === 0
  const a = (i / 26) * Math.PI * 2 + (outer ? 0 : 0.12)
  const radius = WREATH.r + (outer ? 2.4 : -2.6)
  const light = (Math.cos(a - (225 * Math.PI) / 180) + 1) / 2
  const tone = Math.min(4, Math.max(0, Math.round((1 - light) * 3.4 + (outer ? 0.6 : 0))))
  return {
    x: round(WREATH.x + Math.cos(a) * radius),
    y: round(WREATH.y + Math.sin(a) * radius),
    rotate: round((a * 180) / Math.PI + 90 + (outer ? 24 : -20)),
    fill: LEAF_TONES[tone],
  }
})

const BERRIES = [24, 70, 128, 196, 250, 304].map((deg, i) => {
  const a = (deg * Math.PI) / 180
  const radius = WREATH.r + (i % 2 ? 1.6 : -0.6)
  return { x: round(WREATH.x + Math.cos(a) * radius), y: round(WREATH.y + Math.sin(a) * radius) }
})

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .sxp-slot { animation: sxp-slot 5s ease-in-out infinite; }
  .sxp-glint { animation: sxp-glint 4.2s ease-in-out infinite; }
  .sxp-glint-b { animation: sxp-glint 5.2s ease-in-out -2s infinite; }
}
@keyframes sxp-slot { 0%, 100% { opacity: 0.75; } 50% { opacity: 1; } }
@keyframes sxp-glint { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
`

export function PostOfficeMiniature({ className, title }: IllustrationProps) {
  const { id, url, href } = useSvgIds('sxp')
  const dome = 'M89 72C89 57 102 46 120 46C138 46 151 57 151 72A31 6.7 0 0 1 89 72Z'
  const envelope = 'M-13.2-10H13.2Q15-10 15-8.2V8.2Q15 10 13.2 10H-13.2Q-15 10-15 8.2V-8.2Q-15-10-13.2-10Z'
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
        <radialGradient id={id('glow')} cx="120" cy="104" r="104" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.4" />
          <stop offset="0.42" stopColor="#E9A66B" stopOpacity="0.15" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('slotGlow')} cx="120" cy="106" r="26" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#E9A66B" stopOpacity="0.18" />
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
        <radialGradient id={id('streak')}>
          <stop offset="0" stopColor="#E7958A" stopOpacity="0.42" />
          <stop offset="1" stopColor="#E7958A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('ringShade')}>
          <stop offset="0.3" stopColor="#3F1512" stopOpacity="0" />
          <stop offset="0.46" stopColor="#3F1512" stopOpacity="0.55" />
          <stop offset="0.62" stopColor="#3F1512" />
          <stop offset="0.8" stopColor="#3F1512" stopOpacity="0.5" />
          <stop offset="1" stopColor="#3F1512" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('body')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8F352F" />
          <stop offset="0.12" stopColor="#B84C43" />
          <stop offset="0.27" stopColor="#CF6A5F" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="0.76" stopColor="#8F352F" />
          <stop offset="0.93" stopColor="#6E2722" />
          <stop offset="1" stopColor="#B85A48" />
        </linearGradient>
        <linearGradient id={id('bodyShade')} x1="0" y1="84" x2="0" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3F1512" stopOpacity="0.55" />
          <stop offset="0.08" stopColor="#3F1512" stopOpacity="0" />
          <stop offset="0.8" stopColor="#3F1512" stopOpacity="0" />
          <stop offset="1" stopColor="#3F1512" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={id('panel')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C55A4F" />
          <stop offset="0.5" stopColor="#B04840" />
          <stop offset="1" stopColor="#933730" />
        </linearGradient>
        <linearGradient id={id('base')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#702823" />
          <stop offset="0.25" stopColor="#9C3D36" />
          <stop offset="0.75" stopColor="#6E2722" />
          <stop offset="0.94" stopColor="#5A1F1B" />
          <stop offset="1" stopColor="#9C4A3C" />
        </linearGradient>
        <linearGradient id={id('capTop')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D97A6E" />
          <stop offset="1" stopColor="#A8443C" />
        </linearGradient>
        <radialGradient id={id('dome')} cx="0.34" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#DC8073" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A9844B" />
          <stop offset="0.16" stopColor="#F0D9A8" />
          <stop offset="0.34" stopColor="#E4C68E" />
          <stop offset="0.6" stopColor="#D9B77B" />
          <stop offset="0.85" stopColor="#A9844B" />
          <stop offset="1" stopColor="#D9B77B" />
        </linearGradient>
        <linearGradient id={id('goldFlat')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0D9A8" />
          <stop offset="0.55" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#A9844B" />
        </linearGradient>
        <linearGradient id={id('slot')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A0B08" />
          <stop offset="0.4" stopColor="#3F1F12" />
          <stop offset="0.8" stopColor="#E9A66B" />
          <stop offset="1" stopColor="#F5D8A4" />
        </linearGradient>
        <linearGradient id={id('snow')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="0.6" stopColor="#F2F3EE" />
          <stop offset="1" stopColor="#C9D2CD" />
        </linearGradient>
        <radialGradient id={id('berry')} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#E08376" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <radialGradient id={id('loop')} cx="0.34" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#D97A6E" />
          <stop offset="0.42" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <linearGradient id={id('paper')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFBF2" />
          <stop offset="0.6" stopColor="#F5EBDD" />
          <stop offset="1" stopColor="#E2D2BB" />
        </linearGradient>
        <path id={id('spark')} d={SPARKLE_PATH} />
        <path id={id('envelope')} d={envelope} />
        <path id={id('leaf')} d={LEAF} />
        <path id={id('snowflake')} d={SNOWFLAKE_PATH_SIMPLE} />
      </defs>

      <circle cx="120" cy="104" r="104" fill={url('glow')} />

      <SnowPlinth />

      <ellipse cx="124" cy="199" rx="51" ry="10.5" fill={url('fade')} opacity="0.45" />

      {/* base */}
      <path d={cylinderBand(120, 186, 34, 196, 34.6, 7)} fill={url('base')} />
      <ellipse cx="120" cy="186" rx="34" ry="7" fill="#8F352F" />

      {/* body */}
      <path d={cylinderBand(120, 84, 30, 187.5, 30, 6.5)} fill={url('body')} />
      <path d={cylinderBand(120, 84, 30, 187.5, 30, 6.5)} fill={url('bodyShade')} />
      <ellipse cx="99.4" cy="140" rx="2.8" ry="45" fill={url('streak')} />
      <path d={cylinderBand(120, 88.6, 30.1, 93, 30.1, 6.5)} fill={url('gold')} />
      <path d="M93 95.4A30 6.5 0 0 0 101 98.4" fill="none" stroke="#FFF6E0" strokeOpacity="0.7" strokeWidth="0.9" strokeLinecap="round" />

      {/* cap and dome */}
      <path d={cylinderBand(120, 72, 34.5, 81.5, 34.5, 7.5)} fill={url('body')} />
      <path d={cylinderBand(120, 72, 34.5, 81.5, 34.5, 7.5)} fill={url('bodyShade')} opacity="0.4" />
      <ellipse cx="120" cy="72" rx="34.5" ry="7.5" fill={url('capTop')} />
      <path d={dome} fill={url('dome')} />
      <path d="M93.6 66C94.6 58 101 51.6 109 49" fill="none" stroke="#F0A196" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M87.6 82.6A34.5 7.5 0 0 0 98 87.4" fill="none" stroke="#E7958A" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />

      {/* snow cap */}
      <path
        d="M90.4 59C89.6 50.4 102 42.6 120 42.6C138 42.6 150.4 50.4 149.6 59C149.4 61 147.6 62.4 145.4 63C143.4 63.6 142.4 64.6 142 66.4C141.6 68.6 138.8 68.8 138.6 66.4C138.4 64.8 136.8 64.4 134.6 64.8C131 65.4 129 65.6 127.6 66.6C126.6 67.6 126.8 70.6 124.6 71C122.6 71.4 122 69.4 121.6 67.6C121.2 66 119.4 65.6 116 65.4C110 65 105 64.6 102.6 65.6C101 66.4 101.2 69.4 99 69.6C96.8 69.8 96.8 67 96.4 65.4C96 63.8 93.6 63.2 92.2 62.4C90.8 61.6 90.4 60.6 90.4 59Z"
        fill={url('snow')}
      />
      <path d="M97 52.4C103 47.2 112 45 121 45.2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path d="M86 72.6C86.4 70.4 88.6 69.8 90.2 70.8C91.4 71.6 92.6 73.6 94.6 74.6C96 75.4 95.4 77.2 93.4 77.2C90.6 77.2 85.6 75.6 86 72.6Z" fill={url('snow')} />
      <path d="M154 72.6C153.6 70.4 151.4 69.8 149.8 70.8C148.6 71.6 147.4 73.6 145.4 74.6C144 75.4 144.6 77.2 146.6 77.2C149.4 77.2 154.4 75.6 154 72.6Z" fill={url('snow')} />

      {/* door panel relief */}
      <path d="M106.6 114.4H133.4Q138.4 114.4 138.4 119.4V173.4Q138.4 178.4 133.4 178.4H106.6Q101.6 178.4 101.6 173.4V119.4Q101.6 114.4 106.6 114.4Z" fill="#3F1512" opacity="0.32" transform="translate(0.9 1.1)" filter={url('soften')} />
      <path d="M106.6 114.4H133.4Q138.4 114.4 138.4 119.4V173.4Q138.4 178.4 133.4 178.4H106.6Q101.6 178.4 101.6 173.4V119.4Q101.6 114.4 106.6 114.4Z" fill={url('panel')} />
      <path d="M102.4 172V119.4Q102.4 115.2 106.6 115.2H133" fill="none" stroke="#E7958A" strokeOpacity="0.55" strokeWidth="0.9" strokeLinecap="round" />

      {/* letter slot with a warm glow inside */}
      <circle cx="120" cy="106" r="26" fill={url('slotGlow')} className="sxp-slot" />
      <path d="M99.4 102.8Q120 105.6 140.6 102.8L140.6 104.4Q120 107.4 99.4 104.4Z" fill="#3F1512" opacity="0.5" filter={url('soften')} />
      <path d="M102.8 104.2Q120 106.4 137.2 104.2Q139.4 104 139.4 106.4Q139.4 108.8 137.2 109Q120 111.4 102.8 109Q100.6 108.8 100.6 106.4Q100.6 104 102.8 104.2Z" fill={url('slot')} className="sxp-slot" />
      <path d="M100.6 99.2Q120 101.8 139.4 99.2Q141.4 99.1 141.4 101.1Q141.4 103 139.4 103.2Q120 105.8 100.6 103.2Q98.6 103 98.6 101.1Q98.6 99.1 100.6 99.2Z" fill={url('body')} />
      <path d="M101.4 99.9Q120 102.4 138.6 99.9" fill="none" stroke="#E7958A" strokeOpacity="0.8" strokeWidth="0.9" strokeLinecap="round" />

      {/* crown-like emblem */}
      <path
        d="M111.4 125.2L110.8 116.6L115.4 120.4L120 114.2L124.6 120.4L129.2 116.6L128.6 125.2Q120 126.6 111.4 125.2Z"
        fill={url('goldFlat')}
      />
      <path d="M111.2 124.4Q120 125.8 128.8 124.4L128.6 127.6Q120 129 111.4 127.6Z" fill={url('gold')} />
      <g fill="#F0D9A8">
        <circle cx="110.8" cy="115.8" r="1.4" />
        <circle cx="120" cy="113.2" r="1.5" />
        <circle cx="129.2" cy="115.8" r="1.4" />
      </g>
      <g fill="#B84C43">
        <circle cx="115.4" cy="126.2" r="0.8" />
        <circle cx="120" cy="126.6" r="0.9" />
        <circle cx="124.6" cy="126.2" r="0.8" />
      </g>

      {/* wreath */}
      <circle cx={WREATH.x + 1.6} cy={WREATH.y + 2.4} r="24" fill={url('ringShade')} opacity="0.5" />
      <circle cx={WREATH.x} cy={WREATH.y} r={WREATH.r} fill="none" stroke="#1F4537" strokeWidth="9" />
      {WREATH_LEAVES.map((leaf) => (
        <use
          key={`${leaf.x}-${leaf.y}`}
          href={href('leaf')}
          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate})`}
          fill={leaf.fill}
        />
      ))}
      <circle cx={WREATH.x} cy={WREATH.y} r={WREATH.r + 5.2} fill="none" stroke="#F5D8A4" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="10 60" transform={`rotate(185 ${WREATH.x} ${WREATH.y})`} />
      {BERRIES.map((b) => (
        <g key={`${b.x}-${b.y}`}>
          <circle cx={b.x} cy={b.y} r="2.1" fill={url('berry')} />
          <circle cx={b.x - 0.6} cy={b.y - 0.7} r="0.55" fill="#FFFFFF" opacity="0.8" />
        </g>
      ))}

      {/* wreath bow */}
      <path d="M118.2 167.4C116.6 171.4 114.6 175 112.4 178.6L115.8 177.4L117.6 180.4C119 176 120.2 172 120.8 168Z" fill="#8F352F" />
      <path d="M121.8 167.4C123.4 171.4 125.4 175 127.6 178.6L124.2 177.4L122.4 180.4C121 176 119.8 172 119.2 168Z" fill="#7A2C27" />
      <path d="M120 165.6C115.4 159.6 106 158.2 105.6 162.8C105.2 166.8 108.6 170 112.8 168.8C115.8 168 118.2 166.8 120 165.6Z" fill={url('loop')} />
      <path d="M120 165.6C124.6 159.6 134 158.2 134.4 162.8C134.8 166.8 131.4 170 127.2 168.8C124.2 168 121.8 166.8 120 165.6Z" fill={url('loop')} />
      <path d="M120 165.7C116.6 163.2 111.6 162 109.6 163.4C111 165.2 116 166.2 120 165.7Z" fill="#702823" opacity="0.75" />
      <path d="M120 165.7C123.4 163.2 128.4 162 130.4 163.4C129 165.2 124 166.2 120 165.7Z" fill="#702823" opacity="0.75" />
      <rect x="117.1" y="162.6" width="5.8" height="6.2" rx="2" fill={url('loop')} />

      {/* envelopes */}
      <g transform="translate(84 191) rotate(13)">
        <ellipse cx="6" cy="10.6" rx="18.5" ry="3.8" fill={url('fade')} opacity="0.38" />
        <use href={href('envelope')} transform="translate(0.8 0.9)" fill="#C4B297" />
        <use href={href('envelope')} fill={url('paper')} />
        <path d="M-14.4 9.2L0 0.6L14.4 9.2Z" fill="#EADCC6" opacity="0.7" />
        <path d="M-14.6-9.4L0 3.4L14.6-9.4Z" fill="#3F2A1A" opacity="0.18" filter={url('soften')} />
        <path d="M-14.6-9.6L0 2.4L14.6-9.6Z" fill={url('paper')} />
        <path d="M-13.2-8.6L0 2" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="0.7" strokeLinecap="round" />
      </g>
      <ellipse cx="168.6" cy="199.4" rx="10.5" ry="3.2" fill={url('fade')} opacity="0.34" transform="rotate(-10 168.6 199.4)" />
      <g transform="translate(157 191.4) rotate(-11)">
        <use href={href('envelope')} transform="translate(0.8 0.9) scale(0.92)" fill="#C4B297" />
        <use href={href('envelope')} transform="scale(0.92)" fill={url('paper')} />
        <path d="M-13.2 8.4L0 0.6L13.2 8.4Z" fill="#EADCC6" opacity="0.7" />
        <path d="M-13.4-8.6L0 3.8L13.4-8.6Z" fill="#3F2A1A" opacity="0.18" filter={url('soften')} />
        <path d="M-13.4-8.8L0 2.8L13.4-8.8Z" fill={url('paper')} />
        <path d="M-12.2-7.9L0 2.4" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="0.7" strokeLinecap="round" />
        <path
          d="M0-1.4C1.2-1.6 2.2-1.2 2.8-0.2C3.8 0.3 4 1.4 3.6 2.4C3.8 3.6 3.2 4.6 2 5C1.2 5.8 0 6 -1 5.6C-2.2 5.6-3.2 4.8-3.4 3.6C-4.2 2.8-4.2 1.6-3.4 0.8C-3.2-0.4-2.2-1.2-1 -1.2C-0.6-1.4-0.3-1.4 0-1.4Z"
          fill={url('berry')}
        />
        <circle cx="0.1" cy="2.2" r="2.3" fill="#9C3D36" />
        <use
          href={href('snowflake')}
          transform="translate(0.1 2.2) scale(0.036)"
          fill="none"
          stroke="#D97A6E"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <circle cx="-1.6" cy="0.2" r="0.6" fill="#FFFFFF" opacity="0.7" />
      </g>

      <g fill="#F5D8A4">
        <use href={href('spark')} transform="translate(66 60) scale(0.8)" className="sxp-glint" />
        <use href={href('spark')} transform="translate(176 44) scale(1)" className="sxp-glint-b" />
        <use href={href('spark')} transform="translate(184 128) scale(0.6)" className="sxp-glint" />
      </g>
    </svg>
  )
}

export default PostOfficeMiniature
