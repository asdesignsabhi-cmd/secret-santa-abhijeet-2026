import { RoundedBox } from '@react-three/drei'
import { ChristmasHouse } from '../ChristmasHouse'
import { LightPool } from '../Glow'
import { clay, materials } from '../materials'
import { palette } from '../palette'
import { useDestinationHighlight } from '../destinationHighlight'

const DEPTH = 1.6

/** The village post office, with a classic red pillar box out front. */
export function PostOfficeBuilding() {
  const highlight = useDestinationHighlight()
  return (
    <ChristmasHouse
      position={[0, 0, 0]}
      width={1.9}
      depth={DEPTH}
      wallHeight={1.95}
      roofHeight={0.95}
      gable="front"
      wall={palette.sage}
      roof={palette.slate}
      trim={palette.ivory}
      windows={[
        { x: -0.42, y: 0.68, w: 0.56, h: 0.6, delay: 1.8 },
        { x: -0.42, y: 1.5, w: 0.3, h: 0.38, delay: 2.3 },
        { x: 0.48, y: 1.5, w: 0.3, h: 0.38, delay: 2.0 },
        { x: 0, y: 2.33, w: 0.3, h: 0.3, shape: 'round', delay: 2.6, sill: false },
      ]}
      door={{ x: 0.48, color: palette.redDeep }}
      chimney={{ x: -0.5, z: -0.3, height: 0.5 }}
      highlight={highlight}
    >
      <group position={[0.48, 1.05, DEPTH / 2 + 0.05]}>
        <mesh material={materials.gold} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.04, 28]} />
        </mesh>
        <mesh material={clay(palette.ivory)} position={[0, 0, 0.03]}>
          <boxGeometry args={[0.15, 0.1, 0.02]} />
        </mesh>
        <mesh material={materials.red} position={[0, -0.01, 0.045]}>
          <sphereGeometry args={[0.022, 10, 10]} />
        </mesh>
      </group>
      <PillarBox position={[-1.25, 0.06, DEPTH / 2 + 0.45]} />
      <LightPool position={[0, 0.22, DEPTH / 2 + 0.8]} size={2.4} opacity={0.32} />
    </ChristmasHouse>
  )
}

export function PillarBox({ position }: { position: [number, number, number] }) {
  const red = clay(palette.red, { roughness: 0.55 })
  return (
    <group position={position}>
      <mesh material={materials.iron} position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.21, 0.22, 0.06, 24]} />
      </mesh>
      <mesh material={red} position={[0, 0.41, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.18, 0.72, 28]} />
      </mesh>
      <mesh material={red} position={[0, 0.77, 0]} castShadow>
        <sphereGeometry args={[0.18, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.18, 0.012, 6, 32]} />
      </mesh>
      <mesh material={materials.iron} position={[0, 0.58, 0.165]}>
        <boxGeometry args={[0.14, 0.025, 0.02]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 0.44, 0.175]}>
        <sphereGeometry args={[0.03, 10, 10]} />
      </mesh>
      <mesh material={materials.snow} position={[0, 0.9, 0]} scale={[1, 0.38, 1]}>
        <sphereGeometry args={[0.16, 20, 12]} />
      </mesh>
      <RoundedBox args={[0.2, 0.14, 0.02]} radius={0.01} smoothness={2} position={[0.2, 0.1, 0.12]} rotation={[-0.25, -0.6, 0.1]} material={clay(palette.ivory)} />
    </group>
  )
}
