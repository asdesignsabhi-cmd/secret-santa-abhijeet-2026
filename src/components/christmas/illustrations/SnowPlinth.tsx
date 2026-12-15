import { useSvgIds } from './svgHelpers'

/**
 * The soft snow mound every village miniature stands on (240×240 artboard).
 * Objects should rest on its top surface around y≈198 so the set shares one baseline.
 */
export function SnowPlinth() {
  const { id, url } = useSvgIds('plinth')
  const mound =
    'M36 206C35.4 198 48 191.6 64 189C74 184 89 181.6 102 182.2C111 179.4 128 179 139 181.6C153 180.6 168 184 178 188.6C194 191.6 204.6 198.6 204 206C203.4 213.4 170 219 120 219C70 219 36.6 213.6 36 206Z'
  return (
    <g>
      <defs>
        <filter id={id('soft')} x="10" y="192" width="220" height="48" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={id('tight')} x="34" y="204" width="172" height="24" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <filter id={id('rim')} x="188" y="190" width="22" height="30" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <radialGradient
          id={id('snow')}
          cx="104"
          cy="188"
          r="100"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(0 188) scale(1 0.4) translate(0 -188)"
        >
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="0.38" stopColor="#FAF9F4" />
          <stop offset="0.66" stopColor="#E6EAE5" />
          <stop offset="0.86" stopColor="#D2D9D4" />
          <stop offset="1" stopColor="#BCC7C2" />
        </radialGradient>
        <linearGradient id={id('base')} x1="0" y1="200" x2="0" y2="219" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#AEBBB5" stopOpacity="0" />
          <stop offset="0.45" stopColor="#AEBBB5" stopOpacity="0.2" />
          <stop offset="1" stopColor="#7F918A" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient
          id={id('sheen')}
          cx="98"
          cy="189"
          r="54"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(0 189) scale(1 0.16) translate(0 -189)"
        >
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('clip')}>
          <path d={mound} />
        </clipPath>
        <linearGradient id={id('lip')} x1="50" y1="0" x2="186" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="0.7" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="216" rx="90" ry="7" fill="#071712" opacity="0.66" filter={url('soft')} />
      <ellipse cx="120" cy="215.5" rx="78" ry="4" fill="#071712" opacity="0.6" filter={url('tight')} />
      <path d={mound} fill={url('snow')} />
      <path d={mound} fill={url('base')} />
      <g clipPath={url('clip')}>
        <ellipse cx="98" cy="189" rx="54" ry="9" fill={url('sheen')} />
        <path d="M50 208.6C72 213.4 104 215 132 214.4C152 214 170 212 186 208.6" fill="none" stroke={url('lip')} strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <path d="M196 195C202.4 198.6 205 202.6 204.2 207C203.2 211 199 213.6 193 215.4C198.6 212 201.4 209 201.4 205.6C201.4 202 199.4 198.4 196 195Z" fill="#F5D8A4" opacity="0.55" filter={url('rim')} />
      <path d="M45 199.6C40.4 202 39.6 205.6 42.4 208.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.3" strokeLinecap="round" />
      <g fill="#FFFFFF">
        <circle cx="64" cy="195" r="0.9" opacity="0.95" />
        <circle cx="158" cy="188" r="0.8" opacity="0.85" />
        <circle cx="181" cy="199" r="0.7" opacity="0.7" />
        <circle cx="90" cy="211.5" r="0.7" opacity="0.55" />
        <circle cx="148" cy="212" r="0.6" opacity="0.5" />
      </g>
    </g>
  )
}
