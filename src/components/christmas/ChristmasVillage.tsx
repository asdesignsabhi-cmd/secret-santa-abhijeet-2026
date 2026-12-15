import { useMemo } from 'react'
import { ChristmasHouse } from './ChristmasHouse'
import type { HouseProps } from './ChristmasHouse'
import { ChristmasLights } from './ChristmasLights'
import { Present } from './ChristmasTree'
import { Destination } from './Destination'
import { PineForest } from './PineForest'
import type { PineSpec } from './PineForest'
import { StreetLamp } from './StreetLamp'
import { Glow } from './Glow'
import { clay, materials } from './materials'
import { palette } from './palette'
import { terrainHeight } from './terrain'
import { SnowflakeChamberBuilding } from './landmarks/SnowflakeChamberBuilding'
import { GiftWorkshopBuilding } from './landmarks/GiftWorkshopBuilding'
import { PostOfficeBuilding } from './landmarks/PostOfficeBuilding'
import { CelebrationSquare } from './landmarks/CelebrationSquare'
import { createRandom, randomRange } from '../../lib/random'
import { useExperience } from '../../state/experience'
import type { Layout } from '../../types'

type Spot = [x: number, z: number, rotation: number]
type Placement = Record<Layout, Spot | null>

const ground = ([x, z]: Spot): [number, number, number] => [x, terrainHeight(x, z), z]

/** Where the four destinations live in each composition. */
const landmarkSpots = {
  chamber: { wide: [4.7, -2.4, -0.18], compact: [2.35, -1.6, -0.25] },
  celebration: { wide: [-4.9, -2.6, 0.1], compact: [-2.45, -3.0, 0.15] },
  workshop: { wide: [-10.4, -1.2, 0.42], compact: [-2.9, -8.6, 0.2] },
  'post-office': { wide: [10.2, -0.8, -0.45], compact: [3.2, -8.9, -0.2] },
} satisfies Record<string, Record<Layout, Spot>>

type HouseSpec = Omit<HouseProps, 'position' | 'rotation'> & { placement: Placement }

const houses: HouseSpec[] = [
  {
    placement: { wide: [0.2, -4.4, 0], compact: [0.2, -5.4, 0] },
    width: 2.3,
    depth: 1.6,
    wallHeight: 1.9,
    roofHeight: 0.85,
    gable: 'side',
    wall: palette.cream,
    roof: palette.redDeep,
    windows: [
      { x: -0.45, y: 0.72, w: 0.82, h: 0.6, delay: 1.6 },
      { x: -0.6, y: 1.48, w: 0.3, h: 0.38, delay: 2.2, shutters: palette.pine },
      { x: 0.62, y: 1.48, w: 0.3, h: 0.38, delay: 2.5, shutters: palette.pine },
    ],
    door: { x: 0.65, color: palette.pine },
    awning: { stripes: [palette.red, palette.ivory], y: 1.13, x: -0.45, width: 1.04 },
    chimney: { x: -0.75, z: -0.35, height: 0.55 },
  },
  {
    placement: { wide: [-2.5, 1.2, 0.14], compact: [-2.6, 2.6, 0.18] },
    width: 1.7,
    depth: 1.5,
    wallHeight: 1.75,
    roofHeight: 1.0,
    gable: 'front',
    wall: palette.red,
    roof: palette.pineDark,
    windows: [
      { x: -0.36, y: 0.7, w: 0.6, h: 0.55, delay: 1.75 },
      { x: 0, y: 1.43, w: 0.34, h: 0.4, delay: 2.35 },
      { x: 0, y: 2.18, w: 0.28, h: 0.28, shape: 'round', delay: 2.8, sill: false },
    ],
    door: { x: 0.5, color: palette.pine, width: 0.32 },
    awning: { stripes: [palette.pine, palette.ivory], y: 1.08, x: -0.36, width: 0.8 },
    chimney: { x: 0.42, z: -0.3, height: 0.45 },
  },
  {
    placement: { wide: [2.9, 1.7, -0.14], compact: [2.7, 3.0, -0.2] },
    width: 1.45,
    depth: 1.5,
    wallHeight: 1.3,
    roofHeight: 0.92,
    gable: 'front',
    wall: palette.terracotta,
    roof: palette.slate,
    windows: [
      { x: -0.36, y: 0.7, w: 0.3, h: 0.38, delay: 2.05 },
      { x: 0, y: 1.72, w: 0.26, h: 0.26, shape: 'round', delay: 2.6, sill: false },
    ],
    door: { x: 0.3, color: palette.ivory, width: 0.3, height: 0.58 },
    chimney: { x: -0.4, z: -0.25, height: 0.5 },
  },
  {
    placement: { wide: [-7.5, 2.5, 0.28], compact: null },
    width: 1.9,
    depth: 1.4,
    wallHeight: 1.22,
    roofHeight: 0.85,
    gable: 'side',
    wall: palette.ivory,
    roof: palette.red,
    windows: [
      { x: -0.6, y: 0.7, w: 0.32, h: 0.38, delay: 1.95, shutters: palette.pine },
      { x: 0.6, y: 0.7, w: 0.32, h: 0.38, delay: 2.4, shutters: palette.pine },
    ],
    door: { x: 0, color: palette.redDeep, width: 0.32, height: 0.6 },
    chimney: { x: 0.55, z: -0.32, height: 0.5 },
  },
  {
    placement: { wide: [8.1, 2.9, -0.32], compact: null },
    width: 1.5,
    depth: 1.5,
    wallHeight: 1.35,
    roofHeight: 0.95,
    gable: 'front',
    wall: palette.butter,
    roof: palette.red,
    windows: [
      { x: -0.38, y: 0.72, w: 0.3, h: 0.38, delay: 2.2 },
      { x: 0, y: 1.78, w: 0.26, h: 0.26, shape: 'round', delay: 2.7, sill: false },
    ],
    door: { x: 0.32, color: palette.pine, width: 0.3, height: 0.58 },
    chimney: { x: 0.4, z: -0.25, height: 0.45 },
  },
  {
    placement: { wide: [-6.1, -7.6, 0.16], compact: [-1.2, -11.6, 0.05] },
    width: 1.4,
    depth: 1.4,
    wallHeight: 2.4,
    roofHeight: 1.0,
    gable: 'front',
    wall: palette.butter,
    roof: palette.redDeep,
    windows: [
      { x: 0.33, y: 0.72, w: 0.28, h: 0.36, delay: 2.1 },
      { x: -0.33, y: 1.45, w: 0.28, h: 0.36, delay: 2.45 },
      { x: 0.33, y: 1.45, w: 0.28, h: 0.36, delay: 1.85 },
      { x: 0, y: 2.82, w: 0.26, h: 0.26, shape: 'round', delay: 2.9, sill: false },
    ],
    door: { x: -0.33, color: palette.redDeep, width: 0.3, height: 0.58 },
    chimney: { x: -0.38, z: -0.3, height: 0.5 },
  },
  {
    placement: { wide: [5.2, -8.1, -0.12], compact: [1.6, -12, -0.05] },
    width: 2.0,
    depth: 1.4,
    wallHeight: 2.1,
    roofHeight: 0.85,
    gable: 'side',
    wall: palette.ivory,
    roof: palette.woodDark,
    windows: [
      { x: -0.62, y: 0.74, w: 0.3, h: 0.38, delay: 2.3 },
      { x: 0.62, y: 0.74, w: 0.3, h: 0.38, delay: 1.9 },
      { x: -0.62, y: 1.5, w: 0.3, h: 0.38, delay: 2.65 },
      { x: 0, y: 1.5, w: 0.3, h: 0.38, delay: 2.0 },
      { x: 0.62, y: 1.5, w: 0.3, h: 0.38, delay: 2.4 },
    ],
    door: { x: 0, color: palette.pine, width: 0.32, height: 0.6 },
    chimney: { x: 0.6, z: -0.3, height: 0.55 },
  },
  {
    placement: { wide: [-9.8, -5.0, 0.32], compact: null },
    width: 1.8,
    depth: 1.4,
    wallHeight: 1.3,
    roofHeight: 0.9,
    gable: 'side',
    wall: palette.red,
    roof: palette.slate,
    windows: [
      { x: -0.5, y: 0.72, w: 0.3, h: 0.38, delay: 2.5 },
      { x: 0.5, y: 0.72, w: 0.3, h: 0.38, delay: 2.15 },
    ],
    door: { x: 0, color: palette.ivory, width: 0.3, height: 0.58 },
    chimney: { x: -0.5, z: -0.3, height: 0.5 },
  },
  {
    placement: { wide: [-12.9, 4.2, 0.55], compact: null },
    width: 1.9,
    depth: 1.5,
    wallHeight: 1.3,
    roofHeight: 0.95,
    gable: 'side',
    wall: palette.cream,
    roof: palette.pineDark,
    windows: [
      { x: -0.55, y: 0.72, w: 0.32, h: 0.38, delay: 2.6 },
      { x: 0.55, y: 0.72, w: 0.32, h: 0.38, delay: 2.0 },
    ],
    door: { x: 0, color: palette.red, width: 0.3, height: 0.58 },
    chimney: { x: 0.5, z: -0.3, height: 0.5 },
  },
  {
    placement: { wide: [13.4, 4.4, -0.6], compact: null },
    width: 1.6,
    depth: 1.5,
    wallHeight: 1.45,
    roofHeight: 1.0,
    gable: 'front',
    wall: palette.red,
    roof: palette.slate,
    windows: [
      { x: -0.4, y: 0.72, w: 0.3, h: 0.38, delay: 2.35 },
      { x: 0, y: 1.9, w: 0.26, h: 0.26, shape: 'round', delay: 2.75, sill: false },
    ],
    door: { x: 0.36, color: palette.ivory, width: 0.3, height: 0.58 },
    chimney: { x: -0.4, z: -0.25, height: 0.45 },
  },
]

const lampSpots: Placement[] = [
  { wide: [-1.05, 4.6, 0], compact: [-1.0, 5.4, 0] },
  { wide: [1.15, 2.8, 0], compact: [1.1, 0.2, 0] },
  { wide: [-1.0, -1.0, 0], compact: [-0.4, -6.4, 0] },
  { wide: [6.4, 0.4, 0], compact: null },
  { wide: [-5.6, 1.2, 0], compact: null },
]

const footprints: Record<Layout, [number, number, number][]> = { wide: [], compact: [] }
for (const layout of ['wide', 'compact'] as const) {
  for (const house of houses) {
    const spot = house.placement[layout]
    if (spot) footprints[layout].push([spot[0], spot[1], Math.max(house.width, house.depth) * 0.8 + 0.6])
  }
  footprints[layout].push(
    [landmarkSpots.chamber[layout][0], landmarkSpots.chamber[layout][1], 2.6],
    [landmarkSpots.celebration[layout][0], landmarkSpots.celebration[layout][1], 3.4],
    [landmarkSpots.workshop[layout][0], landmarkSpots.workshop[layout][1], 2.6],
    [landmarkSpots['post-office'][layout][0], landmarkSpots['post-office'][layout][1], 2.2],
    [layout === 'wide' ? 9.2 : 0, layout === 'wide' ? -6.6 : -14, 1.4],
    [0, 3, 1.6],
    [0, 7, 2.4],
  )
}

function plantForest(layout: Layout): PineSpec[] {
  const random = createRandom(`forest-${layout}`)
  const trees: PineSpec[] = []
  const free = (x: number, z: number, r: number) =>
    footprints[layout].every(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) > fr + r) &&
    trees.every((tree) => Math.hypot(x - tree.x, z - tree.z) > (tree.scale + r) * 0.75)

  const scatter = (
    count: number,
    xRange: [number, number],
    zRange: [number, number],
    scaleRange: [number, number],
    valley = 0,
  ) => {
    let attempts = 0
    let planted = 0
    while (planted < count && attempts < count * 30) {
      attempts++
      const x = randomRange(random, ...xRange)
      const z = randomRange(random, ...zRange)
      const centre = 1 - Math.min(1, Math.max(0, (Math.abs(x) - 2) / 12))
      const scale = randomRange(random, ...scaleRange) * (1 - valley * centre)
      if (!free(x, z, scale * 0.8)) continue
      trees.push({ x, z, y: terrainHeight(x, z), scale, tint: random() * 0.6 })
      planted++
    }
  }

  if (layout === 'wide') {
    scatter(50, [-24, 24], [-17, -8.5], [1.1, 2.2], 0.5)
    scatter(18, [-22, -11.5], [-7, 9], [1.2, 2.3])
    scatter(18, [11.5, 22], [-7, 9], [1.2, 2.3])
    scatter(14, [-11, 11], [-8, 7], [0.45, 0.85])
  } else {
    scatter(34, [-12, 12], [-20, -13], [1.1, 2.0], 0.35)
    scatter(12, [-9, -4.2], [-12, 8], [0.9, 1.9])
    scatter(12, [4.2, 9], [-12, 8], [0.9, 1.9])
    scatter(10, [-4.5, 4.5], [-11, 6], [0.4, 0.8])
  }
  return trees
}

/** The whole miniature village: landmarks, cottages, lamps, lights and forest. */
export function ChristmasVillage() {
  const layout = useExperience((state) => state.layout)
  const quality = useExperience((state) => state.quality)
  const forest = useMemo(() => plantForest(layout), [layout])
  const spot = (key: keyof typeof landmarkSpots) => landmarkSpots[key][layout]

  return (
    <group>
      <Destination id="chamber" position={ground(spot('chamber'))} rotation={spot('chamber')[2]} radius={1.8} height={4}>
        <SnowflakeChamberBuilding />
      </Destination>
      <Destination id="celebration" position={ground(spot('celebration'))} rotation={spot('celebration')[2]} radius={2.6} height={5}>
        <CelebrationSquare />
      </Destination>
      <Destination id="workshop" position={ground(spot('workshop'))} rotation={spot('workshop')[2]} radius={2.1} height={2.8}>
        <GiftWorkshopBuilding />
      </Destination>
      <Destination id="post-office" position={ground(spot('post-office'))} rotation={spot('post-office')[2]} radius={1.6} height={3.2}>
        <PostOfficeBuilding />
      </Destination>

      {houses.map(({ placement, ...house }, index) => {
        const at = placement[layout]
        if (!at) return null
        return <ChristmasHouse key={index} {...house} position={ground(at)} rotation={at[2]} />
      })}

      <ClockTower position={layout === 'wide' ? ground([9.2, -6.6, -0.25]) : ground([0, -14, 0])} />

      {lampSpots.map((placement, index) => {
        const at = placement[layout]
        return at ? <StreetLamp key={index} position={ground(at)} light={index === 0} /> : null
      })}

      {layout === 'wide' && (
        <ChristmasLights
          points={[
            [-1.75, terrainHeight(-1.75, 2) + 1.9, 2.05],
            [2.25, terrainHeight(2.25, 2.5) + 1.45, 2.5],
          ]}
          sag={0.32}
          bulbsPerSpan={16}
        />
      )}

      <Snowman position={layout === 'wide' ? ground([-4.4, 4.9, 0.4]) : ground([-1.9, 6.4, 0.4])} />
      <Sled position={layout === 'wide' ? ground([4.9, 5.2, -0.5]) : ground([1.8, 7.2, -0.5])} />

      <PineForest trees={forest} castShadow={quality !== 'low'} />
    </group>
  )
}

function ClockTower({ position }: { position: [number, number, number] }) {
  const height = 3.3
  return (
    <group position={position}>
      <mesh material={clay(palette.stone)} position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, height, 1.05]} />
      </mesh>
      <mesh material={clay(palette.cream)} position={[0, height + 0.06, 0]} castShadow>
        <boxGeometry args={[1.22, 0.12, 1.22]} />
      </mesh>
      <mesh material={materials.snow} position={[0, height + 0.15, 0]} scale={[1, 0.25, 1]}>
        <boxGeometry args={[1.18, 0.3, 1.18]} />
      </mesh>
      <group position={[0, height - 0.75, 0.535]}>
        <mesh material={materials.gold} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.04, 36]} />
        </mesh>
        <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.02, 36]} />
          <meshStandardMaterial color={palette.candle} emissive={palette.amber} emissiveIntensity={0.9} />
        </mesh>
        <mesh material={materials.iron} position={[0, 0.07, 0.045]}>
          <boxGeometry args={[0.025, 0.16, 0.01]} />
        </mesh>
        <mesh material={materials.iron} position={[0.08, -0.03, 0.045]} rotation={[0, 0, -1.1]}>
          <boxGeometry args={[0.025, 0.2, 0.01]} />
        </mesh>
        <Glow position={[0, 0, 0.1]} scale={1.4} opacity={0.35} />
      </group>
      <mesh material={clay(palette.redDeep, { roughness: 0.75 })} position={[0, height + 0.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.86, 1.3, 4]} />
      </mesh>
      <mesh material={materials.snow} position={[0, height + 0.62, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 0.55, 1]}>
        <coneGeometry args={[0.7, 1.1, 4]} />
      </mesh>
      <mesh material={materials.gold} position={[0, height + 1.55, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
      </mesh>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 1.1, 0.53]}>
          <planeGeometry args={[0.18, 0.42]} />
          <meshStandardMaterial color="#FFD9A0" emissive="#F2A65A" emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  )
}

function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, 0.4, 0]}>
      <mesh material={materials.snow} position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.34, 24, 18]} />
      </mesh>
      <mesh material={materials.snow} position={[0, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.24, 24, 18]} />
      </mesh>
      <mesh material={materials.snow} position={[0, 1.13, 0]} castShadow>
        <sphereGeometry args={[0.17, 24, 18]} />
      </mesh>
      <mesh material={clay(palette.red)} position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.045, 8, 20]} />
      </mesh>
      <mesh material={clay(palette.red)} position={[0.1, 0.86, 0.13]} rotation={[0.3, 0, -0.2]}>
        <boxGeometry args={[0.07, 0.2, 0.03]} />
      </mesh>
      <mesh material={clay(palette.terracotta)} position={[0, 1.13, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.03, 0.16, 8]} />
      </mesh>
      <mesh material={materials.iron} position={[0, 1.33, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.18, 16]} />
      </mesh>
      <mesh material={materials.iron} position={[0, 1.24, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.025, 20]} />
      </mesh>
      {[-0.05, 0.05].map((x) => (
        <mesh key={x} material={materials.iron} position={[x, 1.18, 0.15]}>
          <sphereGeometry args={[0.018, 8, 8]} />
        </mesh>
      ))}
    </group>
  )
}

function Sled({ position }: { position: [number, number, number] }) {
  const wood = clay(palette.red, { roughness: 0.6 })
  return (
    <group position={position} rotation={[0, -0.5, 0]}>
      <mesh material={wood} position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.9, 0.06, 0.48]} />
      </mesh>
      {[-0.2, 0.2].map((z) => (
        <mesh key={z} material={materials.gold} position={[0, 0.06, z]} rotation={[0, 0, 0]}>
          <boxGeometry args={[1.0, 0.035, 0.035]} />
        </mesh>
      ))}
      {[-0.2, 0.2].map((z) => (
        <mesh key={`curl-${z}`} material={materials.gold} position={[0.5, 0.13, z]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.08, 0.018, 6, 14, Math.PI * 1.3]} />
        </mesh>
      ))}
      {[-0.3, 0.3].map((x) => (
        <mesh key={`leg-${x}`} material={materials.woodDark} position={[x, 0.12, 0]}>
          <boxGeometry args={[0.04, 0.14, 0.42]} />
        </mesh>
      ))}
      <Present position={[-0.15, 0.36, 0]} size={[0.3, 0.26, 0.3]} paper={palette.ivory} ribbon={palette.red} rotation={0.3} />
      <Present position={[0.2, 0.33, 0.05]} size={[0.24, 0.2, 0.24]} paper={palette.pine} ribbon={palette.goldLight} rotation={-0.2} />
    </group>
  )
}
