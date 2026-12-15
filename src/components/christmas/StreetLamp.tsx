import { RoundedBox } from '@react-three/drei'
import { Glow, LightPool } from './Glow'
import { materials } from './materials'

interface StreetLampProps {
  position: [number, number, number]
  height?: number
  wreath?: boolean
  pool?: boolean
  light?: boolean
}

/** A Victorian street lamp with a warm lantern and a little wreath. */
export function StreetLamp({ position, height = 1.5, wreath = true, pool = true, light = false }: StreetLampProps) {
  return (
    <group position={position}>
      <mesh material={materials.iron} position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.12, 12]} />
      </mesh>
      <mesh material={materials.iron} position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, height, 10]} />
      </mesh>
      <group position={[0, height + 0.12, 0]}>
        <mesh material={materials.lampGlass}>
          <boxGeometry args={[0.15, 0.2, 0.15]} />
        </mesh>
        <mesh material={materials.iron} position={[0, -0.11, 0]}>
          <boxGeometry args={[0.18, 0.03, 0.18]} />
        </mesh>
        <mesh material={materials.iron} position={[0, 0.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.15, 0.12, 4]} />
        </mesh>
        <RoundedBox args={[0.17, 0.045, 0.17]} radius={0.02} smoothness={2} position={[0, 0.13, 0]} material={materials.snow} />
        <mesh material={materials.gold} position={[0, 0.24, 0]}>
          <sphereGeometry args={[0.025, 10, 10]} />
        </mesh>
        <Glow position={[0, 0, 0]} scale={0.95} opacity={0.75} />
        {light && <pointLight color="#FFB46E" intensity={2.4} distance={3.2} decay={1.6} />}
      </group>
      {wreath && (
        <group position={[0, height * 0.62, 0.05]}>
          <mesh material={materials.pine}>
            <torusGeometry args={[0.075, 0.03, 8, 18]} />
          </mesh>
          <mesh material={materials.red} position={[0, -0.07, 0.02]}>
            <sphereGeometry args={[0.028, 10, 10]} />
          </mesh>
        </group>
      )}
      {pool && <LightPool position={[0, 0.03, 0]} size={2.2} opacity={0.28} />}
    </group>
  )
}
