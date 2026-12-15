import { useMemo } from 'react'
import type { ReactNode, RefObject } from 'react'
import { RoundedBox } from '@react-three/drei'
import { chevronLift, createChevronGeometry, createHouseBodyGeometry } from './geometry'
import { clay, materials } from './materials'
import { palette } from './palette'
import { WindowPane } from './WindowPane'
import type { WindowSpec } from './WindowPane'
import { ChimneySmoke } from './ChimneySmoke'

export interface DoorSpec {
  x?: number
  color: string
  width?: number
  height?: number
  wreath?: boolean
}

export interface AwningSpec {
  stripes: [string, string]
  y: number
  x?: number
  width: number
}

export interface HouseProps {
  position: [number, number, number]
  rotation?: number
  width: number
  depth: number
  wallHeight: number
  roofHeight: number
  /** 'front' shows the triangular gable to the street, 'side' shows the roof slope. */
  gable?: 'front' | 'side'
  wall: string
  roof: string
  trim?: string
  windows?: WindowSpec[]
  sideWindows?: WindowSpec[]
  door?: DoorSpec
  chimney?: { x: number; z?: number; height?: number }
  smoke?: boolean
  awning?: AwningSpec
  highlight?: RefObject<number>
  children?: ReactNode
}

const ROOF_THICKNESS = 0.11
const SNOW_THICKNESS = 0.1

export function ChristmasHouse({
  position,
  rotation = 0,
  width,
  depth,
  wallHeight,
  roofHeight,
  gable = 'side',
  wall,
  roof,
  trim = palette.ivory,
  windows = [],
  sideWindows = [],
  door,
  chimney,
  smoke = true,
  awning,
  highlight,
  children,
}: HouseProps) {
  const span = gable === 'front' ? width : depth
  const length = gable === 'front' ? depth : width

  const { body, roofSlab, snowSlab } = useMemo(() => {
    const bodyGeometry = createHouseBodyGeometry({ span, wallHeight, roofHeight, length })
    const roofGeometry = createChevronGeometry({
      halfSpan: span / 2,
      baseY: wallHeight,
      rise: roofHeight,
      overhang: 0.16,
      thickness: ROOF_THICKNESS,
      length: length + 0.22,
      bevel: 0.025,
    })
    const snowGeometry = createChevronGeometry({
      halfSpan: span / 2,
      baseY: wallHeight + chevronLift(span / 2, roofHeight, ROOF_THICKNESS),
      rise: roofHeight,
      overhang: 0.12,
      thickness: SNOW_THICKNESS,
      length: length + 0.16,
      bevel: 0.05,
      bevelSegments: 4,
    })
    if (gable === 'side') {
      for (const geometry of [bodyGeometry, roofGeometry, snowGeometry]) geometry.rotateY(Math.PI / 2)
    }
    return { body: bodyGeometry, roofSlab: roofGeometry, snowSlab: snowGeometry }
  }, [span, length, wallHeight, roofHeight, gable])

  const front = depth / 2
  const chimneyY = useMemo(() => {
    if (!chimney) return 0
    const across = gable === 'side' ? Math.abs(chimney.z ?? 0) : Math.abs(chimney.x)
    return wallHeight + roofHeight * (1 - across / (span / 2))
  }, [chimney, gable, wallHeight, roofHeight, span])

  const chimneyHeight = chimney?.height ?? 0.55

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={body} material={clay(wall)} castShadow receiveShadow />
      <mesh geometry={roofSlab} material={clay(roof, { roughness: 0.78 })} castShadow receiveShadow />
      <mesh geometry={snowSlab} material={materials.snow} castShadow receiveShadow />

      <RoundedBox
        args={[width + 0.34, 0.2, depth + 0.34]}
        radius={0.09}
        smoothness={3}
        position={[0, 0.02, 0]}
        material={materials.snow}
        receiveShadow
      />

      <group position={[0, 0, front]}>
        {windows.map((spec, index) => (
          <WindowPane key={index} {...spec} trim={trim} boost={highlight} />
        ))}
        {door && <Door {...door} trim={trim} />}
        {awning && <Awning {...awning} />}
      </group>

      {sideWindows.length > 0 && (
        <group position={[width / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          {sideWindows.map((spec, index) => (
            <WindowPane key={index} {...spec} trim={trim} boost={highlight} />
          ))}
        </group>
      )}

      {chimney && (
        <group position={[chimney.x, chimneyY, chimney.z ?? 0]}>
          <mesh material={clay(palette.terracottaDeep)} position={[0, chimneyHeight / 2 - 0.1, 0]} castShadow>
            <boxGeometry args={[0.26, chimneyHeight + 0.2, 0.26]} />
          </mesh>
          <mesh material={clay(palette.woodDark)} position={[0, chimneyHeight, 0]} castShadow>
            <boxGeometry args={[0.33, 0.07, 0.33]} />
          </mesh>
          <RoundedBox
            args={[0.36, 0.09, 0.36]}
            radius={0.04}
            smoothness={2}
            position={[0, chimneyHeight + 0.07, 0]}
            material={materials.snow}
          />
          {smoke && <ChimneySmoke position={[0, chimneyHeight + 0.1, 0]} />}
        </group>
      )}

      {children}
    </group>
  )
}

function Door({ x = 0, color, width = 0.36, height = 0.64, wreath = true, trim }: DoorSpec & { trim: string }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh material={clay(trim)} position={[0, height / 2 + 0.06, 0.005]}>
        <boxGeometry args={[width + 0.1, height + 0.08, 0.05]} />
      </mesh>
      <RoundedBox
        args={[width, height, 0.07]}
        radius={0.025}
        smoothness={2}
        position={[0, height / 2 + 0.05, 0.03]}
        material={clay(color, { roughness: 0.72 })}
      />
      <mesh material={materials.gold} position={[width * 0.3, height * 0.5, 0.075]}>
        <sphereGeometry args={[0.022, 12, 12]} />
      </mesh>
      {wreath && (
        <group position={[0, height * 0.72 + 0.05, 0.08]}>
          <mesh material={materials.pine}>
            <torusGeometry args={[0.085, 0.032, 8, 20]} />
          </mesh>
          <mesh material={materials.red} position={[0, -0.075, 0.025]}>
            <sphereGeometry args={[0.03, 10, 10]} />
          </mesh>
        </group>
      )}
      <RoundedBox
        args={[width + 0.24, 0.07, 0.22]}
        radius={0.03}
        smoothness={2}
        position={[0, 0.07, 0.12]}
        material={clay(palette.stone)}
      />
    </group>
  )
}

function Awning({ stripes, y, x = 0, width }: AwningSpec) {
  const count = Math.max(4, Math.round(width / 0.14))
  const stripeWidth = width / count
  return (
    <group position={[x, y, 0.02]} rotation={[0.55, 0, 0]}>
      {Array.from({ length: count }, (_, index) => (
        <mesh
          key={index}
          material={clay(stripes[index % 2], { roughness: 0.75 })}
          position={[-width / 2 + stripeWidth * (index + 0.5), 0, 0.2]}
          castShadow
        >
          <boxGeometry args={[stripeWidth, 0.03, 0.42]} />
        </mesh>
      ))}
      <mesh material={materials.snow} position={[0, 0.035, 0.18]} scale={[1, 0.4, 1]}>
        <boxGeometry args={[width - 0.04, 0.08, 0.34]} />
      </mesh>
    </group>
  )
}
