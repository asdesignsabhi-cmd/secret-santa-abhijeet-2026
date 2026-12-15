import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createSnowflakeGeometry, createStarGeometry } from '../geometry'
import { Glow, LightPool } from '../Glow'
import { clay, materials } from '../materials'
import { palette } from '../palette'
import { WindowPane } from '../WindowPane'
import { StreetLamp } from '../StreetLamp'
import { useDestinationHighlight } from '../destinationHighlight'
import { useExperience } from '../../../state/experience'

const WALL_RADIUS = 1.2
const WALL_HEIGHT = 1.7
const DOME_BASE = 0.2 + WALL_HEIGHT + 0.14
const DOME_RADIUS = 1.08

const flakeGeometry = createSnowflakeGeometry(0.08, 0.05)
const finialStar = createStarGeometry(5, 0.16, 0.07, 0.05)

/** A little rotunda crowned with a glass dome — a giant snowflake glows inside. */
export function SnowflakeChamberBuilding() {
  const highlight = useDestinationHighlight()
  const flake = useRef<THREE.Mesh>(null)
  const flakeMaterial = useRef<THREE.MeshStandardMaterial>(null)

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const reduced = useExperience.getState().reducedMotion
    if (flake.current && !reduced) {
      flake.current.rotation.y += delta * 0.45
      flake.current.position.y = DOME_BASE + 0.5 + Math.sin(t * 0.8) * 0.05
    }
    if (flakeMaterial.current) {
      const lit = THREE.MathUtils.smoothstep(t, 1.2, 2.6)
      flakeMaterial.current.emissiveIntensity = lit * (1.3 + (highlight?.current ?? 0) * 1.4)
    }
  })

  const windows = useMemo(
    () => [-1.05, -0.52, 0.52, 1.05].map((angle, i) => ({ angle, delay: 1.7 + i * 0.22 })),
    [],
  )
  const pilasters = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2 + Math.PI / 10), [])

  return (
    <group>
      <mesh material={clay(palette.stone)} position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.6, 0.2, 48]} />
      </mesh>
      <mesh material={materials.snow} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.45]}>
        <torusGeometry args={[1.42, 0.12, 10, 48]} />
      </mesh>

      <mesh material={clay(palette.ivory)} position={[0, 0.2 + WALL_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[WALL_RADIUS, WALL_RADIUS, WALL_HEIGHT, 56]} />
      </mesh>
      {pilasters.map((angle) => (
        <mesh
          key={angle}
          material={clay(palette.cream)}
          position={[Math.sin(angle) * (WALL_RADIUS + 0.02), 0.2 + WALL_HEIGHT / 2, Math.cos(angle) * (WALL_RADIUS + 0.02)]}
          rotation={[0, angle, 0]}
          castShadow
        >
          <boxGeometry args={[0.12, WALL_HEIGHT, 0.06]} />
        </mesh>
      ))}

      {windows.map(({ angle, delay }) => (
        <group
          key={angle}
          position={[Math.sin(angle) * (WALL_RADIUS + 0.01), 0, Math.cos(angle) * (WALL_RADIUS + 0.01)]}
          rotation={[0, angle, 0]}
        >
          <WindowPane x={0} y={1.05} w={0.32} h={0.72} shape="arched" sill={false} trim={palette.goldLight} delay={delay} boost={highlight} />
        </group>
      ))}

      <group position={[0, 0, WALL_RADIUS + 0.02]}>
        <mesh material={clay(palette.goldLight, { roughness: 0.5, metalness: 0.3 })} position={[0, 0.62, 0]}>
          <boxGeometry args={[0.6, 0.98, 0.06]} />
        </mesh>
        <WindowPane x={0} y={0.62} w={0.44} h={0.86} shape="arched" sill={false} trim={palette.gold} delay={1.5} boost={highlight} />
        <mesh material={clay(palette.redDeep)} position={[0, 0.5, 0.05]}>
          <boxGeometry args={[0.36, 0.62, 0.04]} />
        </mesh>
        <group position={[0, 1.2, 0.08]}>
          <mesh material={materials.pine}>
            <torusGeometry args={[0.1, 0.036, 8, 20]} />
          </mesh>
          <mesh material={materials.red} position={[0, -0.09, 0.03]}>
            <sphereGeometry args={[0.035, 10, 10]} />
          </mesh>
        </group>
        <LightPool position={[0, 0.25, 0.9]} size={2.6} opacity={0.4} />
      </group>

      <mesh material={clay(palette.goldDeep, { roughness: 0.45, metalness: 0.5 })} position={[0, 0.2 + WALL_HEIGHT + 0.06, 0]} castShadow>
        <cylinderGeometry args={[WALL_RADIUS + 0.12, WALL_RADIUS + 0.05, 0.14, 56]} />
      </mesh>
      <mesh material={materials.snow} position={[0, DOME_BASE + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.55]}>
        <torusGeometry args={[WALL_RADIUS + 0.04, 0.1, 10, 56]} />
      </mesh>

      <mesh ref={flake} geometry={flakeGeometry} position={[0, DOME_BASE + 0.5, 0]} scale={0.6}>
        <meshStandardMaterial ref={flakeMaterial} color={palette.snow} emissive={palette.candle} emissiveIntensity={0} roughness={0.4} />
      </mesh>
      <Glow position={[0, DOME_BASE + 0.45, 0]} scale={3.4} opacity={0.42} color="#FFDCA6" />
      <pointLight position={[0, DOME_BASE + 0.3, 1.1]} color="#FFD29A" intensity={4.5} distance={6} decay={1.5} />

      <mesh position={[0, DOME_BASE, 0]} renderOrder={5}>
        <sphereGeometry args={[DOME_RADIUS, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          color="#EAF3EE"
          transparent
          opacity={0.22}
          roughness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.05}
          envMapIntensity={1.6}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].map((angle) => (
        <mesh key={angle} material={materials.gold} position={[0, DOME_BASE, 0]} rotation={[0, angle, 0]}>
          <torusGeometry args={[DOME_RADIUS + 0.012, 0.022, 6, 40, Math.PI]} />
        </mesh>
      ))}
      <mesh material={materials.gold} position={[0, DOME_BASE + DOME_RADIUS + 0.12, 0]}>
        <coneGeometry args={[0.07, 0.3, 12]} />
      </mesh>
      <mesh geometry={finialStar} position={[0, DOME_BASE + DOME_RADIUS + 0.42, 0]}>
        <meshStandardMaterial color={palette.goldLight} emissive="#E8B868" emissiveIntensity={1.4} metalness={0.5} roughness={0.3} />
      </mesh>

      <StreetLamp position={[-0.75, 0.2, WALL_RADIUS + 0.55]} height={1.05} wreath={false} pool={false} />
      <StreetLamp position={[0.75, 0.2, WALL_RADIUS + 0.55]} height={1.05} wreath={false} pool={false} />
    </group>
  )
}
