import { RoundedBox } from '@react-three/drei'
import { ChristmasTree } from '../ChristmasTree'
import { ChristmasLights } from '../ChristmasLights'
import { StreetLamp } from '../StreetLamp'
import { clay } from '../materials'
import { palette } from '../palette'

const TREE_TOP = 4.55

/** The plaza around the big Christmas tree, strung with lights. */
export function CelebrationSquare() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[2.9, 56]} />
        <meshStandardMaterial color="#E4DACB" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow>
        <ringGeometry args={[2.55, 2.75, 56]} />
        <meshStandardMaterial color="#CDBFAB" roughness={0.95} />
      </mesh>

      <ChristmasTree position={[0, 0, 0]} />

      <StreetLamp position={[-2.35, 0, 1.55]} height={1.55} light />
      <StreetLamp position={[2.4, 0, 1.4]} height={1.55} />
      <ChristmasLights points={[[0, TREE_TOP, 0], [-2.35, 1.72, 1.55]]} sag={0.55} bulbsPerSpan={14} />
      <ChristmasLights points={[[0, TREE_TOP, 0], [2.4, 1.72, 1.4]]} sag={0.55} bulbsPerSpan={14} />

      <Bench position={[-1.75, 0, -1.65]} rotation={0.85} />
      <Bench position={[1.9, 0, -1.45]} rotation={-0.9} />
    </group>
  )
}

function Bench({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  const wood = clay(palette.wood)
  const iron = clay(palette.iron, { roughness: 0.55, metalness: 0.35 })
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[0.9, 0.05, 0.3]} radius={0.015} smoothness={2} position={[0, 0.3, 0]} material={wood} castShadow />
      <RoundedBox args={[0.9, 0.22, 0.04]} radius={0.015} smoothness={2} position={[0, 0.48, -0.14]} material={wood} castShadow />
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} material={iron} position={[x, 0.15, 0]}>
          <boxGeometry args={[0.04, 0.3, 0.28]} />
        </mesh>
      ))}
      <mesh material={clay(palette.snow, { roughness: 0.94 })} position={[0.1, 0.34, 0.02]} scale={[1, 0.3, 0.8]}>
        <sphereGeometry args={[0.2, 14, 10]} />
      </mesh>
    </group>
  )
}
