import { SnowPlinth } from './SnowPlinth'
import { SPARKLE_PATH, boxFaces, cylinderBand, roundedPath } from './shapes'
import type { IllustrationProps } from './svgHelpers'
import { svgA11yProps, useSvgIds } from './svgHelpers'

const BOTTOM = boxFaces(76, 106, 64, 41, 10, -8, 3.2)
const MIDDLE = boxFaces(86, 70, 48, 34, 8, -6.4, 3)
const TOP = boxFaces(96, 43, 30, 25, 6.5, -5.2, 2.6)

const BENCH_TOP = roundedPath([[50, 150], [58, 139.5], [182, 139.5], [190, 150]], 3)
const BENCH_FRONT = roundedPath([[49, 149.4], [191, 149.4], [191, 159.6], [49, 159.6]], 3)
const LEG_LEFT = roundedPath([[57, 158], [67, 158], [66.3, 200.5], [57.7, 200.5]], 2.2)
const LEG_RIGHT = roundedPath([[173, 158], [183, 158], [182.3, 200.5], [173.7, 200.5]], 2.2)
const BACK_LEG_LEFT = roundedPath([[64, 148], [71, 148], [70.6, 192], [64.4, 192]], 2)
const BACK_LEG_RIGHT = roundedPath([[169, 148], [176, 148], [175.6, 192], [169.4, 192]], 2)
const STRETCHER = roundedPath([[64, 180.6], [176, 180.6], [176, 186.2], [64, 186.2]], 2.4)

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .sxw-glint { animation: sxw-glint 4.8s ease-in-out infinite; }
  .sxw-glint-b { animation: sxw-glint 5.6s ease-in-out -2.4s infinite; }
}
@keyframes sxw-glint { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
`

export function GiftWorkshopMiniature({ className, title }: IllustrationProps) {
  const { id, url, href } = useSvgIds('sxw')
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
        <radialGradient id={id('glow')} cx="116" cy="96" r="106" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5D8A4" stopOpacity="0.42" />
          <stop offset="0.4" stopColor="#E9A66B" stopOpacity="0.16" />
          <stop offset="1" stopColor="#E9A66B" stopOpacity="0" />
        </radialGradient>
        <filter id={id('soften')} x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="1" />
        </filter>
        <radialGradient id={id('fade')}>
          <stop offset="0" stopColor="#071712" />
          <stop offset="0.45" stopColor="#071712" stopOpacity="0.62" />
          <stop offset="1" stopColor="#071712" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('fadeWarm')}>
          <stop offset="0" stopColor="#2A170C" />
          <stop offset="0.45" stopColor="#2A170C" stopOpacity="0.62" />
          <stop offset="1" stopColor="#2A170C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('fadeRed')}>
          <stop offset="0" stopColor="#3F1512" />
          <stop offset="0.45" stopColor="#3F1512" stopOpacity="0.62" />
          <stop offset="1" stopColor="#3F1512" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('woodTop')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C2946A" />
          <stop offset="0.5" stopColor="#A8754E" />
          <stop offset="1" stopColor="#93623F" />
        </linearGradient>
        <linearGradient id={id('woodFront')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9C6A45" />
          <stop offset="0.3" stopColor="#8A5A3B" />
          <stop offset="0.85" stopColor="#6B4229" />
          <stop offset="1" stopColor="#8F5F3E" />
        </linearGradient>
        <linearGradient id={id('woodLeg')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A8754E" />
          <stop offset="0.45" stopColor="#8A5A3B" />
          <stop offset="0.9" stopColor="#6B4229" />
          <stop offset="1" stopColor="#8F5F3E" />
        </linearGradient>
        <linearGradient id={id('legShade')} x1="0" y1="158" x2="0" y2="201" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0B211C" stopOpacity="0.35" />
          <stop offset="0.25" stopColor="#0B211C" stopOpacity="0" />
          <stop offset="1" stopColor="#0B211C" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={id('redFront')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#CF6A5F" />
          <stop offset="0.4" stopColor="#B84C43" />
          <stop offset="1" stopColor="#9C3D36" />
        </linearGradient>
        <linearGradient id={id('redTop')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#DC8073" />
          <stop offset="1" stopColor="#C55A4F" />
        </linearGradient>
        <linearGradient id={id('redSide')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8F352F" />
          <stop offset="0.75" stopColor="#7A2C27" />
          <stop offset="1" stopColor="#B85A48" />
        </linearGradient>
        <linearGradient id={id('boxShade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="0.6" stopColor="#0B211C" stopOpacity="0" />
          <stop offset="1" stopColor="#0B211C" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={id('ivoryFront')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF8EC" />
          <stop offset="0.45" stopColor="#F5EBDD" />
          <stop offset="1" stopColor="#E2D2BB" />
        </linearGradient>
        <linearGradient id={id('ivoryTop')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="1" stopColor="#F2E7D6" />
        </linearGradient>
        <linearGradient id={id('ivorySide')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D2C0A6" />
          <stop offset="0.75" stopColor="#BFAB8F" />
          <stop offset="1" stopColor="#E7CB9C" />
        </linearGradient>
        <linearGradient id={id('greenFront')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4F7F66" />
          <stop offset="0.45" stopColor="#3F6E57" />
          <stop offset="1" stopColor="#2E5A47" />
        </linearGradient>
        <linearGradient id={id('greenSide')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#24503F" />
          <stop offset="0.75" stopColor="#1F4537" />
          <stop offset="1" stopColor="#557A5A" />
        </linearGradient>
        <linearGradient id={id('goldBand')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F0D9A8" />
          <stop offset="0.5" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#A9844B" />
        </linearGradient>
        <linearGradient id={id('ribbonIvory')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFBF2" />
          <stop offset="1" stopColor="#E9DBC5" />
        </linearGradient>
        <linearGradient id={id('velvet')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#CF6A5F" />
          <stop offset="0.5" stopColor="#B84C43" />
          <stop offset="1" stopColor="#8F352F" />
        </linearGradient>
        <linearGradient id={id('velvetRoll')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7A2C27" />
          <stop offset="0.2" stopColor="#CF6A5F" />
          <stop offset="0.5" stopColor="#B84C43" />
          <stop offset="0.88" stopColor="#7A2C27" />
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
        <linearGradient id={id('snowCap')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset="0.55" stopColor="#F3F4EF" />
          <stop offset="1" stopColor="#C9D2CD" />
        </linearGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0D9A8" />
          <stop offset="0.5" stopColor="#D9B77B" />
          <stop offset="1" stopColor="#A9844B" />
        </linearGradient>
        <linearGradient id={id('flange')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A8754E" />
          <stop offset="0.5" stopColor="#8A5A3B" />
          <stop offset="1" stopColor="#6B4229" />
        </linearGradient>
        <pattern id={id('dots')} x="86" y="70" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.75" cy="1.75" r="0.85" fill="#D9B77B" />
          <circle cx="5.25" cy="5.25" r="0.85" fill="#D9B77B" />
        </pattern>
        <path id={id('spark')} d={SPARKLE_PATH} />
      </defs>

      <circle cx="116" cy="96" r="106" fill={url('glow')} />

      <SnowPlinth />

      {/* workbench */}
      <ellipse cx="120" cy="199.5" rx="75" ry="9.5" fill={url('fade')} opacity="0.36" />
      <path d={BACK_LEG_LEFT} fill="#5A3721" />
      <path d={BACK_LEG_RIGHT} fill="#5A3721" />
      <path d={STRETCHER} fill={url('woodFront')} />
      <path d="M66 181.6L174 181.6" stroke="#B8875E" strokeOpacity="0.5" strokeWidth="0.9" strokeLinecap="round" />
      <path d={LEG_LEFT} fill={url('woodLeg')} />
      <path d={LEG_RIGHT} fill={url('woodLeg')} />
      <path d={LEG_LEFT} fill={url('legShade')} />
      <path d={LEG_RIGHT} fill={url('legShade')} />
      <path d="M52.4 201.6C52.8 198.6 56.6 196.8 62 196.8C67.4 196.8 71.2 198.6 71.6 201.6C70 203.4 54 203.4 52.4 201.6Z" fill={url('snowCap')} />
      <path d="M168.4 201.6C168.8 198.6 172.6 196.8 178 196.8C183.4 196.8 187.2 198.6 187.6 201.6C186 203.4 170 203.4 168.4 201.6Z" fill={url('snowCap')} />
      <path d={BENCH_FRONT} fill={url('woodFront')} />
      <path d={BENCH_TOP} fill={url('woodTop')} />
      <g fill="none" stroke="#7A4C30" strokeOpacity="0.4" strokeWidth="0.7" strokeLinecap="round">
        <path d="M60 143.2C80 142.4 96 144.2 118 143.4C140 142.6 160 144 180 143" />
        <path d="M55 147.2C74 146.4 92 147.8 108 147C128 146 150 147.6 186 146.8" />
        <path d="M58 155C76 154.2 98 155.6 120 154.8C140 154 162 155.4 184 154.6" />
      </g>
      <path d="M52.4 149.6L187.6 149.6" stroke="#D3A77A" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round" />

      {/* shadows on the bench */}
      <ellipse cx="116" cy="147.6" rx="42" ry="4.6" fill={url('fadeWarm')} opacity="0.55" />
      <path d="M150 146L158 139.8L170 139.8L160 148Z" fill="#2A170C" opacity="0.22" filter={url('soften')} />

      {/* bottom gift: muted red, ivory ribbon */}
      <path d={BOTTOM.silhouette} fill="#702823" />
      <path d={BOTTOM.side} fill={url('redSide')} />
      <path d={BOTTOM.front} fill={url('redFront')} />
      <path d={BOTTOM.top} fill={url('redTop')} />
      <path d="M104 106L112 106L112 147L104 147Z" fill={url('ribbonIvory')} />
      <path d="M76 123.5L140 123.5L140 130.5L76 130.5Z" fill={url('ribbonIvory')} />
      <path d="M140 123.5L150 115.5L150 122.5L140 130.5Z" fill="#D2C3AD" />
      <path d="M80 102.8L144 102.8L146 101.2L82 101.2Z" fill="#FFFBF2" />
      <path d="M104 106L114 98L122 98L112 106Z" fill="#FFFBF2" />
      <path d="M79 108.6L79 142" stroke="#E08376" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M80 106.8L101 106.8M115 106.8L137 106.8" stroke="#E7958A" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      <path d={BOTTOM.front} fill={url('boxShade')} />

      {/* middle gift: ivory paper, gold dots, velvet ribbon */}
      <ellipse cx="114" cy="104" rx="30" ry="3.8" fill={url('fadeRed')} opacity="0.5" />
      <path d={MIDDLE.silhouette} fill="#BFAB8F" />
      <path d={MIDDLE.side} fill={url('ivorySide')} />
      <path d={MIDDLE.front} fill={url('ivoryFront')} />
      <path d={MIDDLE.front} fill={url('dots')} opacity="0.9" />
      <path d={MIDDLE.top} fill={url('ivoryTop')} />
      <path d="M106 70L114 70L114 104L106 104Z" fill={url('velvet')} />
      <path d="M86 83.5L134 83.5L134 90.5L86 90.5Z" fill={url('velvet')} />
      <path d="M134 83.5L142 77.1L142 84.1L134 90.5Z" fill="#7A2C27" />
      <path d="M106 70L112.4 63.6L120.4 63.6L114 70Z" fill="#C55A4F" />
      <path d="M89 72.6L89 101" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.1" strokeLinecap="round" />
      <path d={MIDDLE.front} fill={url('boxShade')} />

      {/* top gift: pine green, gold ribbon, snow cap */}
      <g transform="rotate(-4 111 68)">
      <ellipse cx="114" cy="67.8" rx="19" ry="3.2" fill={url('fadeWarm')} opacity="0.4" />
      <path d={TOP.silhouette} fill="#1F4537" />
      <path d={TOP.side} fill={url('greenSide')} />
      <path d={TOP.front} fill={url('greenFront')} />
      <path d={TOP.top} fill="#5E8C72" />
      <path d="M108.5 43L113.5 43L113.5 68L108.5 68Z" fill={url('goldBand')} />
      <path d="M96 54L126 54L126 58L96 58Z" fill={url('goldBand')} />
      <path d="M126 54L132.5 48.8L132.5 52.8L126 58Z" fill="#A9844B" />
      <path d="M98.6 45.6L98.6 65.6" stroke="#7FA68E" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      <path
        d="M94.4 43.4C93.6 40.2 97 37.4 101.8 36C108.2 34.2 122.6 34 129.6 35.2C133.8 36 135.4 37.8 134.6 40.6C134.1 42.6 132.6 44.6 131.2 45.8C130 46.9 128.7 46.6 128.2 45.4C127.7 44.3 126.8 44 125.7 44.5C124.4 45.2 124.3 47.2 123.4 49.2C122.6 50.9 120.6 51 120 49.2C119.5 47.8 119.3 46.6 117.9 46.3C116.4 46 115.6 47.3 114.5 47.5C113 47.7 112.5 46.5 111.7 45.6C110.6 44.6 108.7 44.8 107.5 46.3C106.5 47.7 106.1 50.2 104.4 50.6C102.6 51 102.2 49 101.8 47.6C101.4 46.3 100.3 45.5 98.8 45.9C96.8 46.3 95 45.4 94.4 43.4Z"
        fill={url('snowCap')}
      />
      <ellipse cx="110" cy="37.8" rx="11" ry="2" fill="#FFFFFF" opacity="0.8" />
      <circle cx="104.4" cy="49.6" r="0.6" fill="#FFFFFF" opacity="0.8" />
      </g>

      {/* velvet bow on the middle gift */}
      <path d="M108 88.8C106 93.6 103.6 98.4 100.6 103L104.8 101.6L107 105.2C109 99.6 110.6 94.6 111.4 89.4Z" fill={url('tail')} />
      <path d="M112 88.8C114 93.6 116.4 98.4 119.4 103L115.2 101.6L113 105.2C111 99.6 109.4 94.6 108.6 89.4Z" fill={url('tail')} />
      <path d="M110 86.5C104 78.5 91.5 76.6 91 82.8C90.6 88 95 92.2 100.6 90.6C104.4 89.6 107.6 88 110 86.5Z" fill={url('loop')} />
      <path d="M110 86.5C116 78.5 128.5 76.6 129 82.8C129.4 88 125 92.2 119.4 90.6C115.6 89.6 112.4 88 110 86.5Z" fill={url('loop')} />
      <path d="M110 86.6C105.6 83.4 99 81.8 96.4 83.6C98.2 86 104.8 87.2 110 86.6Z" fill="#702823" opacity="0.75" />
      <path d="M110 86.6C114.4 83.4 121 81.8 123.6 83.6C121.8 86 115.2 87.2 110 86.6Z" fill="#702823" opacity="0.75" />
      <path d="M93 80.6C95 78.4 99 78.6 102.6 80.6" fill="none" stroke="#E08376" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
      <rect x="106.2" y="82.6" width="7.6" height="8" rx="2.6" fill={url('loop')} />

      {/* ribbon spool */}
      <ellipse cx="168" cy="148.6" rx="14" ry="4" fill={url('fadeWarm')} opacity="0.5" />
      <path d={cylinderBand(167, 143.6, 11, 146.4, 11, 3.4)} fill={url('flange')} />
      <ellipse cx="167" cy="143.6" rx="11" ry="3.4" fill="#B8875E" />
      <path d={cylinderBand(167, 127.6, 8.6, 143.6, 8.6, 2.8)} fill={url('velvetRoll')} />
      <g fill="none" stroke="#702823" strokeOpacity="0.35" strokeWidth="0.5">
        <path d="M158.4 131.6A8.6 2.8 0 0 0 175.6 131.6" />
        <path d="M158.4 135.6A8.6 2.8 0 0 0 175.6 135.6" />
        <path d="M158.4 139.6A8.6 2.8 0 0 0 175.6 139.6" />
      </g>
      <path d={cylinderBand(167, 124.6, 11, 127.6, 11, 3.4)} fill={url('flange')} />
      <ellipse cx="167" cy="124.6" rx="11" ry="3.4" fill={url('woodTop')} />
      <ellipse cx="167" cy="124.6" rx="2.4" ry="0.9" fill="#4A2C1A" />
      <path
        d="M156.8 137C153.8 141 153.4 147 157.8 151.4C159.4 154.6 159.4 158.6 158.8 161.6C158 165.6 156.4 169.6 159.6 174.4L162.6 172.2L165.4 175.6C162.6 170.2 162.8 165.8 163.4 161.8C164 157.6 163.6 153.4 162.2 150.6C158.6 146.6 158.2 141.6 161.6 138.4Z"
        fill={url('velvet')}
      />
      <path d="M155.6 143.6C155.4 146.4 156.4 148.8 158.4 150.6" fill="none" stroke="#E08376" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />

      {/* golden scissors */}
      <g transform="translate(62 145.4) scale(1.15 0.7) rotate(-12)">
        <ellipse cx="2" cy="3" rx="15" ry="5.8" fill={url('fadeWarm')} opacity="0.38" />
        <path d="M-2 -1.4C4 -2.4 10 -1.8 14.6 0.4C10 0.4 4 0.6 -2 0.8Z" fill={url('gold')} />
        <path d="M-2 1.6C4 2.4 10 1.6 14.6 -0.2C10 -0.4 4 -0.8 -2 -1Z" fill="#C9A66B" />
        <path
          d="M-6.6-7.4A4.4 3.5 0 1 0-6.6 0.4A4.4 3.5 0 1 0-6.6-7.4ZM-6.6-5.4A2.5 1.7 0 1 1-6.6-1.6A2.5 1.7 0 1 1-6.6-5.4Z"
          fillRule="evenodd"
          fill={url('gold')}
        />
        <path
          d="M-6.6-0.4A4.4 3.5 0 1 0-6.6 7.4A4.4 3.5 0 1 0-6.6-0.4ZM-6.6 1.6A2.5 1.7 0 1 1-6.6 5.4A2.5 1.7 0 1 1-6.6 1.6Z"
          fillRule="evenodd"
          fill={url('gold')}
        />
        <circle cx="0" cy="0" r="1.1" fill="#F0D9A8" />
      </g>

      {/* snow on the bench */}
      <path
        d="M175.6 149.4C175.2 146.6 178.6 144.8 183 144.8C187.4 144.8 190.8 146.2 191.3 148.8C191.6 150.6 191.1 152.2 190.2 153.2C189.4 154 188.4 153.8 188 152.8C187.6 151.8 186.6 151.4 185.6 151.8C184.6 152.2 184.4 153.6 183.4 154.6C182.4 155.6 181 155.2 180.8 154C180.6 152.8 179.8 152 178.4 151.6C177 151.2 175.8 150.8 175.6 149.4Z"
        fill={url('snowCap')}
      />
      <ellipse cx="182.4" cy="146.6" rx="5" ry="1.2" fill="#FFFFFF" opacity="0.9" />

      <g fill="#F5D8A4">
        <use href={href('spark')} transform="translate(64 66) scale(0.8)" className="sxw-glint" />
        <use href={href('spark')} transform="translate(170 52) scale(1)" className="sxw-glint-b" />
        <use href={href('spark')} transform="translate(186 108) scale(0.6)" className="sxw-glint" />
      </g>
    </svg>
  )
}

export default GiftWorkshopMiniature
