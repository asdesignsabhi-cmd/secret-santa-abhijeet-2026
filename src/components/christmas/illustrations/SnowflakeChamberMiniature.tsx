import { SnowPlinth } from './SnowPlinth'
import { HOLLY_LEAF_PATH, SPARKLE_PATH, cylinderBand } from './shapes'
import { SNOWFLAKE_PATH, SNOWFLAKE_PATH_SIMPLE } from './snowflakeGeometry'
import type { IllustrationProps } from './svgHelpers'
import { svgA11yProps, useSvgIds } from './svgHelpers'

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .sxc-drift-a { animation: sxc-drift 7s ease-in-out infinite; }
  .sxc-drift-b { animation: sxc-drift 9s ease-in-out -3s infinite reverse; }
  .sxc-drift-c { animation: sxc-drift 8s ease-in-out -5.5s infinite; }
  .sxc-hero { animation: sxc-hero 6s ease-in-out infinite; }
  .sxc-twinkle { animation: sxc-twinkle 3.6s ease-in-out infinite; }
  .sxc-twinkle-b { animation: sxc-twinkle 4.4s ease-in-out -2s infinite; }
}
@keyframes sxc-drift { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(1.4px, -3px); } }
@keyframes sxc-hero { 0%, 100% { transform: translate(0, 0); opacity: 0.94; } 50% { transform: translate(0, -2.2px); opacity: 1; } }
@keyframes sxc-twinkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
`

interface Flake {
  x: number
  y: number
  scale: number
  rotate: number
  simple?: boolean
  opacity: number
  drift: 'a' | 'b' | 'c'
}

const FLAKES: Flake[] = [
  { x: 92, y: 80, scale: 0.15, rotate: 18, opacity: 0.95, drift: 'a' },
  { x: 146, y: 75, scale: 0.12, rotate: -14, simple: true, opacity: 0.8, drift: 'b' },
  { x: 151, y: 114, scale: 0.14, rotate: 32, opacity: 0.92, drift: 'c' },
  { x: 86, y: 119, scale: 0.105, rotate: 6, simple: true, opacity: 0.85, drift: 'b' },
  { x: 133, y: 130, scale: 0.085, rotate: 24, simple: true, opacity: 0.75, drift: 'a' },
  { x: 106, y: 67, scale: 0.085, rotate: 40, simple: true, opacity: 0.7, drift: 'c' },
  { x: 163, y: 95, scale: 0.075, rotate: 12, simple: true, opacity: 0.7, drift: 'a' },
]

export function SnowflakeChamberMiniature({ className, title }: IllustrationProps) {
  const { id, url, href } = useSvgIds('sxc')
  const bowl = 'M84.67 55A58 58 0 1 0 155.33 55A35.33 7.5 0 0 0 84.67 55Z'
  const band = (y1: number, r1: number, y2: number, r2: number, ry: number) => cylinderBand(120, y1, r1, y2, r2, ry)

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
        <radialGradient id={id('glow')} cx="120" cy="100" r="108" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.5" />
          <stop offset="0.38" stopColor="#E9A66B" stopOpacity="0.2" />
          <stop offset="0.72" stopColor="#E9A66B" stopOpacity="0.05" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <filter id={id('soften')} x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="0.7" />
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
        <linearGradient id={id('ivory')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D6C4AA" />
          <stop offset="0.16" stopColor="#FFF8EC" />
          <stop offset="0.4" stopColor="#F5EBDD" />
          <stop offset="0.72" stopColor="#D9C9B2" />
          <stop offset="0.9" stopColor="#BBA88E" />
          <stop offset="1" stopColor="#E7CB9C" />
        </linearGradient>
        <linearGradient id={id('ivoryTop')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="1" stopColor="#E8DCC8" />
        </linearGradient>
        <linearGradient id={id('drumShade')} x1="0" y1="160" x2="0" y2="198" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0B211C" stopOpacity="0" />
          <stop offset="0.7" stopColor="#0B211C" stopOpacity="0.05" />
          <stop offset="1" stopColor="#0B211C" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A9844B" />
          <stop offset="0.14" stopColor="#F0D9A8" />
          <stop offset="0.3" stopColor="#E4C68E" />
          <stop offset="0.56" stopColor="#D9B77B" />
          <stop offset="0.8" stopColor="#A9844B" />
          <stop offset="0.93" stopColor="#8C6A38" />
          <stop offset="1" stopColor="#E2C48C" />
        </linearGradient>
        <linearGradient id={id('rimShade')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8C6A38" />
          <stop offset="0.5" stopColor="#A9844B" />
          <stop offset="1" stopColor="#7E5E31" />
        </linearGradient>
        <linearGradient id={id('opening')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B211C" stopOpacity="0.42" />
          <stop offset="0.7" stopColor="#0B211C" stopOpacity="0.16" />
          <stop offset="1" stopColor="#FFFDF7" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={id('goldTop')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0D9A8" />
          <stop offset="0.5" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#A9844B" />
        </linearGradient>
        <radialGradient id={id('snowSheen')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('goldFace')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8C6A38" />
          <stop offset="0.16" stopColor="#E4C68E" />
          <stop offset="0.36" stopColor="#D9B77B" />
          <stop offset="0.7" stopColor="#A9844B" />
          <stop offset="0.92" stopColor="#7E5E31" />
          <stop offset="1" stopColor="#C9A66B" />
        </linearGradient>
        <linearGradient id={id('velvet')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7A2C27" />
          <stop offset="0.16" stopColor="#CF6A5F" />
          <stop offset="0.42" stopColor="#B84C43" />
          <stop offset="0.78" stopColor="#8F352F" />
          <stop offset="0.93" stopColor="#702823" />
          <stop offset="1" stopColor="#B85A48" />
        </linearGradient>
        <radialGradient id={id('loop')} cx="0.34" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#D97A6E" />
          <stop offset="0.42" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <linearGradient id={id('tail')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C55A4F" />
          <stop offset="0.6" stopColor="#9C3B34" />
          <stop offset="1" stopColor="#702823" />
        </linearGradient>
        <radialGradient id={id('glass')} cx="120" cy="101" r="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFDF7" stopOpacity="0.03" />
          <stop offset="0.7" stopColor="#FFFDF7" stopOpacity="0.05" />
          <stop offset="0.86" stopColor="#FFFDF7" stopOpacity="0.09" />
          <stop offset="0.92" stopColor="#0B211C" stopOpacity="0.1" />
          <stop offset="0.965" stopColor="#FFFDF7" stopOpacity="0.24" />
          <stop offset="1" stopColor="#FFFDF7" stopOpacity="0.55" />
        </radialGradient>
        <radialGradient id={id('heroGlow')}>
          <stop offset="0" stopColor="#F0D9A8" stopOpacity="0.85" />
          <stop offset="0.4" stopColor="#E9A66B" stopOpacity="0.32" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('innerSnow')} x1="0" y1="134" x2="0" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBFAF5" />
          <stop offset="0.35" stopColor="#E6EAE5" />
          <stop offset="1" stopColor="#B4C1BB" />
        </linearGradient>
        <linearGradient id={id('spec')} x1="70" y1="95" x2="87" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={id('leaf')} x1="0" y1="-6" x2="0" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4F7F66" />
          <stop offset="0.5" stopColor="#3F6E57" />
          <stop offset="0.52" stopColor="#2E5A47" />
          <stop offset="1" stopColor="#1F4537" />
        </linearGradient>
        <radialGradient id={id('berry')} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#E08376" />
          <stop offset="0.45" stopColor="#B84C43" />
          <stop offset="1" stopColor="#7A2C27" />
        </radialGradient>
        <clipPath id={id('inside')}>
          <circle cx="120" cy="101" r="56.2" />
        </clipPath>
        <path id={id('flake')} d={SNOWFLAKE_PATH} />
        <path id={id('flakeSimple')} d={SNOWFLAKE_PATH_SIMPLE} />
        <path id={id('spark')} d={SPARKLE_PATH} />
      </defs>

      <circle cx="120" cy="100" r="108" fill={url('glow')} />

      <SnowPlinth />

      {/* pedestal */}
      <ellipse cx="120" cy="198.5" rx="54" ry="12" fill={url('fade')} opacity="0.45" />
      <path d={band(190, 40, 197.6, 41, 8)} fill={url('goldFace')} />
      <ellipse cx="120" cy="190" rx="40" ry="8" fill={url('goldTop')} />
      <path d={band(160, 32, 190, 34.5, 6.8)} fill={url('ivory')} />
      <path d={band(160, 32, 190, 34.5, 6.8)} fill={url('drumShade')} />
      <ellipse cx="120" cy="160" rx="32" ry="6.8" fill={url('ivoryTop')} />
      <path d={band(160, 32, 164.4, 32.4, 6.8)} fill={url('gold')} />
      <path d={band(168.8, 32.7, 176.6, 33.4, 6.8)} fill={url('velvet')} />
      <path d="M90.6 172.6A33 6.8 0 0 0 98.6 176" fill="none" stroke="#E08376" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      <path d="M86.4 192.2A40 8 0 0 0 96 196.4" fill="none" stroke="#FFF6E0" strokeOpacity="0.75" strokeWidth="1.1" strokeLinecap="round" />

      {/* bowl collar, back */}
      <path d="M99.6 155.4A20.4 4.4 0 0 1 140.4 155.4" fill="none" stroke="#A9844B" strokeWidth="2.2" />

      {/* glass bowl */}
      <path d={bowl} fill="#FFFDF7" fillOpacity="0.035" />
      <ellipse cx="120" cy="55.4" rx="34" ry="7.2" fill={url('opening')} />
      <g clipPath={url('inside')}>
        <path
          d="M62 151C70 143 83 138.4 97 139.6C105 135 118 134 128 137.2C139 134.2 155 136.4 178 149L178 166L62 166Z"
          fill={url('innerSnow')}
          opacity="0.9"
        />
        <ellipse cx="97" cy="142" rx="16" ry="3.6" fill={url('snowSheen')} />
        <ellipse cx="127" cy="139.4" rx="13" ry="3" fill={url('snowSheen')} />
        <g fill="none" stroke="#F5EBDD" strokeLinecap="round" strokeLinejoin="round" opacity="0.8">
          <use href={href('flakeSimple')} transform="translate(104 141.5) rotate(20) scale(0.07 0.035)" strokeWidth="16" />
          <use href={href('flakeSimple')} transform="translate(141 141) rotate(-10) scale(0.065 0.033)" strokeWidth="17" />
        </g>
      </g>

      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {FLAKES.map((f) => (
          <g key={`${f.x}-${f.y}`} className={`sxc-drift-${f.drift}`}>
            <use
              href={href(f.simple ? 'flakeSimple' : 'flake')}
              transform={`translate(${f.x} ${f.y}) rotate(${f.rotate}) scale(${f.scale})`}
              stroke="#F5EBDD"
              strokeWidth={(f.simple ? 1.15 : 0.95) / f.scale}
              opacity={f.opacity}
            />
          </g>
        ))}
        <g className="sxc-hero">
          <circle cx="118" cy="102" r="25" fill={url('heroGlow')} />
          <use
            href={href('flake')}
            transform="translate(118 102) rotate(8) scale(0.3)"
            stroke="#FFF7E8"
            strokeWidth={4.6}
          />
        </g>
      </g>
      <g fill="#F0D9A8">
        <circle cx="103" cy="91" r="0.9" className="sxc-twinkle" />
        <circle cx="134" cy="95" r="0.8" className="sxc-twinkle-b" />
        <circle cx="127" cy="118" r="1" className="sxc-twinkle" />
        <circle cx="107" cy="115" r="0.7" className="sxc-twinkle-b" />
        <circle cx="140" cy="84" r="0.7" className="sxc-twinkle" />
      </g>

      <path d={bowl} fill={url('glass')} />
      <path d="M86 143C96 152 108 155.5 120 155.5C132 155.5 144 152 154 143C146 154 134 158.4 120 158.4C106 158.4 94 154 86 143Z" fill="#FFFFFF" opacity="0.3" />
      <ellipse cx="120" cy="153.5" rx="22" ry="6.6" fill={url('fadeAmber')} opacity="0.6" />
      <path d="M70.3 94.8A50 50 0 0 1 86.5 62.8" fill="none" stroke={url('spec')} strokeWidth="4.4" strokeLinecap="round" filter={url('soften')} />
      <path d="M76.6 99.2A44 44 0 0 1 80.6 82.4" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="96.4" cy="63.6" r="2" fill="#FFFFFF" opacity="0.92" />
      <ellipse cx="84" cy="96" rx="9" ry="20" transform="rotate(22 84 96)" fill="#FFFFFF" opacity="0.07" />
      <path d="M150.6 68.8A49 49 0 0 1 165.2 88.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="3" strokeLinecap="round" />
      <path d="M172.6 84A55 55 0 0 1 166 132.5A58 58 0 0 0 172.6 84Z" fill="#F5D8A4" opacity="0.7" filter={url('soften')} />
      <path d="M79 140A56 56 0 0 0 97 153A60 60 0 0 1 79 140Z" fill="#FFFFFF" opacity="0.3" />

      {/* collar, front */}
      <path d={band(155.4, 20.4, 160.4, 21.4, 4.4)} fill={url('gold')} />

      {/* gold rim */}
      <path d={band(59, 36.4, 62.6, 35.8, 7.7)} fill="#FFFFFF" opacity="0.28" />
      <path d="M90.4 55.6A31.6 5.6 0 0 1 149.6 55.6" fill="none" stroke="#FFFDF7" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="120" cy="56.4" rx="35.4" ry="7.7" fill="none" stroke="#5E4423" strokeOpacity="0.45" strokeWidth="4.6" filter={url('soften')} />
      <ellipse cx="120" cy="55.4" rx="35.4" ry="7.7" fill="none" stroke={url('rimShade')} strokeWidth="5" />
      <ellipse cx="120" cy="54.8" rx="35.4" ry="7.7" fill="none" stroke={url('gold')} strokeWidth="3.6" />
      <path d="M87 52.6A35.4 7.7 0 0 1 106.2 47.6" fill="none" stroke="#FFF6E0" strokeWidth="1.3" strokeLinecap="round" opacity="0.95" />
      <path d="M139.7 47.8A35.4 7.7 0 0 1 151.1 50.6" fill="none" stroke="#FFF6E0" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
      <path d="M88.9 59.6A35.4 7.7 0 0 0 100.3 62.8" fill="none" stroke="#FFF6E0" strokeWidth="1" strokeLinecap="round" opacity="0.7" />

      {/* velvet bow */}
      <path d="M117.5 175.8C115 182 111.5 188.5 107.5 195L112.6 193.2L115.4 197.6C118 190.6 120.4 183.6 121.6 176.6Z" fill={url('tail')} />
      <path d="M122.5 175.8C125 182 128.5 188.5 132.5 195L127.4 193.2L124.6 197.6C122 190.6 119.6 183.6 118.4 176.6Z" fill={url('tail')} />
      <path d="M120 172.8C112.5 162.9 96.5 159.8 95.6 167.7C94.8 174.5 100.4 180.1 107.6 177.9C112.4 176.5 116.8 174.7 120 172.8Z" fill={url('loop')} />
      <path d="M120 172.8C127.5 162.9 143.5 159.8 144.4 167.7C145.2 174.5 139.6 180.1 132.4 177.9C127.6 176.5 123.2 174.7 120 172.8Z" fill={url('loop')} />
      <path d="M120 172.9C114.6 168.7 106 166.5 102.6 168.9C104.8 171.9 113.4 173.7 120 172.9Z" fill="#702823" opacity="0.75" />
      <path d="M120 172.9C125.4 168.7 134 166.5 137.4 168.9C135.2 171.9 126.6 173.7 120 172.9Z" fill="#702823" opacity="0.75" />
      <path d="M98 164.8C100.5 161.9 106 162.3 110.5 164.9" fill="none" stroke="#E08376" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M131 163.6C134.6 162 139 162.2 141.6 164" fill="none" stroke="#E08376" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
      <rect x="115.2" y="167.7" width="9.6" height="10.4" rx="3.4" fill={url('loop')} />

      {/* holly sprig */}
      <g transform="translate(78 199)">
        <ellipse cx="0" cy="3" rx="17.5" ry="5.4" fill={url('fade')} opacity="0.3" />
        <path d={HOLLY_LEAF_PATH} transform="rotate(196)" fill={url('leaf')} />
        <path d={HOLLY_LEAF_PATH} transform="rotate(238)" fill={url('leaf')} />
        <path d={HOLLY_LEAF_PATH} transform="rotate(-28) scale(0.9)" fill={url('leaf')} />
        <g fill="none" stroke="#6E9A80" strokeOpacity="0.55" strokeWidth="0.7" strokeLinecap="round">
          <path d="M1 0L21 0" transform="rotate(196)" />
          <path d="M1 0L21 0" transform="rotate(238)" />
          <path d="M1 0L19 0" transform="rotate(-28)" />
        </g>
        <circle cx="-1" cy="-2" r="3.3" fill={url('berry')} />
        <circle cx="4.2" cy="0.4" r="3.1" fill={url('berry')} />
        <circle cx="0.6" cy="3.6" r="3" fill={url('berry')} />
        <g fill="#FFFFFF" opacity="0.8">
          <circle cx="-2.1" cy="-3.1" r="0.8" />
          <circle cx="3.2" cy="-0.6" r="0.7" />
          <circle cx="-0.4" cy="2.6" r="0.7" />
        </g>
      </g>

      {/* sparkles */}
      <g fill="#F5D8A4">
        <use href={href('spark')} transform="translate(60 54) scale(0.9)" className="sxc-twinkle" />
        <use href={href('spark')} transform="translate(184 46) scale(1.1)" className="sxc-twinkle-b" />
        <use href={href('spark')} transform="translate(190 134) scale(0.7)" className="sxc-twinkle" />
      </g>
    </svg>
  )
}

export default SnowflakeChamberMiniature
