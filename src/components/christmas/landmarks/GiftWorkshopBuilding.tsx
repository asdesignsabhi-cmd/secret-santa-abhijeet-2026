import { RoundedBox } from '@react-three/drei'
import { ChristmasHouse } from '../ChristmasHouse'
import { Present } from '../ChristmasTree'
import { Glow, LightPool } from '../Glow'
import { clay, materials } from '../materials'
import { palette, windowGlow } from '../palette'
import { useDestinationHighlight } from '../destinationHighlight'

const WIDTH = 3
const DEPTH = 1.9

/** A timber workshop with its big doors flung open and presents piled outside. */
export function GiftWorkshopBuilding() {
  const highlight = useDestinationHighlight()
  const front = DEPTH / 2

  return (
    <ChristmasHouse
      position={[0, 0, 0]}
      width={WIDTH}
      depth={DEPTH}
      wallHeight={1.45}
      roofHeight={1.0}
      gable="side"
      wall={palette.woodLight}
      roof={palette.redDeep}
      trim={palette.ivory}
      windows={[
        { x: -1.08, y: 0.88, w: 0.34, h: 0.42, delay: 1.9, shutters: palette.pine },
        { x: 1.08, y: 0.88, w: 0.34, h: 0.42, delay: 2.15, shutters: palette.pine },
      ]}
      sideWindows={[{ x: 0, y: 0.9, w: 0.32, h: 0.4, delay: 2.4 }]}
      chimney={{ x: 0.95, z: -0.45, height: 0.6 }}
      highlight={highlight}
    >
      {[-1.35, -0.55, 0.55, 1.35].map((x) => (
        <mesh key={x} material={clay(palette.wood)} position={[x, 0.75, front + 0.005]}>
          <boxGeometry args={[0.035, 1.4, 0.02]} />
        </mesh>
      ))}

      <group position={[0, 0, front]}>
        <mesh material={clay(palette.ivory)} position={[0, 0.62, 0.005]}>
          <boxGeometry args={[0.98, 1.08, 0.05]} />
        </mesh>
        <mesh position={[0, 0.6, 0.035]}>
          <planeGeometry args={[0.84, 0.98]} />
          <meshStandardMaterial color={windowGlow.color} emissive={windowGlow.emissive} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <group position={[-0.43, 0.6, 0.05]} rotation={[0, -1.15, 0]}>
          <RoundedBox args={[0.43, 0.98, 0.05]} radius={0.02} smoothness={2} position={[-0.215, 0, 0]} material={clay(palette.red)} castShadow />
        </group>
        <group position={[0.43, 0.6, 0.05]} rotation={[0, 1.15, 0]}>
          <RoundedBox args={[0.43, 0.98, 0.05]} radius={0.02} smoothness={2} position={[0.215, 0, 0]} material={clay(palette.red)} castShadow />
        </group>
        <mesh material={materials.pine} position={[0, 1.24, 0.06]} scale={[1, 0.6, 1]}>
          <torusGeometry args={[0.52, 0.05, 8, 32, Math.PI]} />
        </mesh>

        <group position={[1.05, 1.32, 0.1]}>
          <mesh material={materials.iron} position={[0, 0.06, 0.1]}>
            <boxGeometry args={[0.03, 0.03, 0.28]} />
          </mesh>
          <RoundedBox args={[0.42, 0.26, 0.04]} radius={0.03} smoothness={2} position={[0, -0.12, 0.22]} material={clay(palette.woodDark)} />
          <mesh material={materials.gold} position={[-0.06, -0.11, 0.25]} rotation={[0, 0, 0.5]}>
            <torusGeometry args={[0.055, 0.018, 6, 14]} />
          </mesh>
          <mesh material={materials.gold} position={[0.06, -0.11, 0.25]} rotation={[0, 0, -0.5]}>
            <torusGeometry args={[0.055, 0.018, 6, 14]} />
          </mesh>
        </group>

        <Present position={[-0.95, 0.17, 0.45]} size={[0.36, 0.3, 0.32]} paper={palette.red} ribbon={palette.goldLight} rotation={0.25} />
        <Present position={[-0.86, 0.43, 0.43]} size={[0.24, 0.2, 0.22]} paper={palette.ivory} ribbon={palette.red} rotation={-0.2} />
        <Present position={[-0.55, 0.12, 0.62]} size={[0.22, 0.2, 0.22]} paper={palette.pine} ribbon={palette.goldLight} rotation={0.6} />
        <Present position={[0.78, 0.14, 0.55]} size={[0.3, 0.24, 0.28]} paper={palette.gold} ribbon={palette.redDeep} rotation={-0.35} />

        <LightPool position={[0, 0.22, 0.85]} size={2.8} opacity={0.42} />
        <Glow position={[0, 0.7, 0.3]} scale={2.4} opacity={0.35} />
        <pointLight position={[0, 0.8, 0.9]} color="#FFB468" intensity={3.5} distance={4.5} decay={1.6} />
      </group>
    </ChristmasHouse>
  )
}
