import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ChristmasLights } from '../ChristmasLights'
import { Glow } from '../Glow'
import { GoldenStars } from '../GoldenStars'
import { clay, materials } from '../materials'
import { palette } from '../palette'
import { SnowflakeBowl, BOWL_RADIUS } from '../SnowflakeBowl'
import { worldSignals } from '../worldSignals'
import { createRandom, randomRange } from '../../../lib/random'

const PEDESTAL_TOP = 0.95
const BOWL_Y = PEDESTAL_TOP + BOWL_RADIUS - 0.06

const sparkleIntensity = { current: 0 }

/** A round evergreen room with moonlit windows — home of the snowflake bowl. */
export function ChamberSet({ visible }: { visible: boolean }) {
  const spot = useRef<THREE.SpotLight>(null)
  const rimLeft = useRef<THREE.PointLight>(null)
  const rimRight = useRef<THREE.PointLight>(null)

  useFrame((state) => {
    const e = worldSignals.energy
    sparkleIntensity.current = 0.3 + e * 1.5
    const t = state.clock.elapsedTime
    if (spot.current) spot.current.intensity = 34 + e * 40 + Math.sin(t * 1.3) * 1.5
    if (rimLeft.current) rimLeft.current.intensity = 5 + e * 9
    if (rimRight.current) rimRight.current.intensity = 4 + e * 8
  })

  const bokeh = useMemo(() => {
    const random = createRandom('chamber-bokeh')
    return Array.from({ length: 18 }, () => ({
      position: [randomRange(random, -6.5, 6.5), randomRange(random, 0.8, 5.5), randomRange(random, -6.5, -3.2)] as [number, number, number],
      scale: randomRange(random, 0.7, 1.9),
      opacity: randomRange(random, 0.12, 0.32),
      color: random() > 0.25 ? '#FFD49A' : '#F0C3A0',
    }))
  }, [])

  return (
    <group visible={visible}>
      <hemisphereLight args={['#5D7A72', '#1C140E', 0.55]} />
      <spotLight
        ref={spot}
        position={[0.6, 7.5, 3]}
        angle={0.42}
        penumbra={0.85}
        intensity={34}
        distance={16}
        decay={1.6}
        color="#FFD9A6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        target-position={[0, BOWL_Y - 0.6, 0]}
      />
      <pointLight ref={rimLeft} position={[-3.2, 3.2, -1.5]} color="#F2A65A" intensity={5} distance={9} decay={1.5} />
      <pointLight ref={rimRight} position={[3.4, 2.6, -1.2]} color="#C9DCE6" intensity={4} distance={9} decay={1.5} />
      <pointLight position={[0, 1.6, 4]} color="#FFE2B8" intensity={3} distance={10} decay={1.5} />

      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[8.5, 8.5, 9, 64, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
        <meshStandardMaterial color="#13342B" roughness={0.95} side={THREE.BackSide} />
      </mesh>
      {[-0.62, 0, 0.62].map((angle) => (
        <ArchedWindow key={angle} angle={angle} />
      ))}
      {[-0.95, -0.31, 0.31, 0.95].map((angle) => (
        <mesh
          key={angle}
          material={clay(palette.goldDeep, { roughness: 0.5, metalness: 0.45 })}
          position={[Math.sin(angle) * 8.3, 3.5, -Math.cos(angle) * 8.3]}
          rotation={[0, -angle, 0]}
        >
          <boxGeometry args={[0.22, 7, 0.12]} />
        </mesh>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <meshStandardMaterial color="#2A1D14" roughness={0.75} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[2.6, 64]} />
        <meshPhysicalMaterial color="#6E2621" roughness={0.9} sheen={1} sheenColor="#B8574D" sheenRoughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[2.42, 2.5, 64]} />
        <meshStandardMaterial color={palette.gold} metalness={0.6} roughness={0.4} />
      </mesh>

      <Pedestal />
      <SnowflakeBowl position={[0, BOWL_Y, 0]} />
      <Garland />

      {bokeh.map((b, index) => (
        <Glow key={index} position={b.position} scale={b.scale} opacity={b.opacity} color={b.color} />
      ))}
      <GoldenStars
        count={38}
        bounds={[
          [-2.8, 2.8],
          [0.9, 4.6],
          [-1.6, 1.8],
        ]}
        size={0.17}
        seed="chamber-stars"
        intensity={sparkleIntensity}
      />
    </group>
  )
}

function ArchedWindow({ angle }: { angle: number }) {
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    const w = 0.75
    const h = 3.2
    s.moveTo(-w, 0)
    s.lineTo(w, 0)
    s.lineTo(w, h - w)
    s.absarc(0, h - w, w, 0, Math.PI, false)
    s.lineTo(-w, 0)
    return s
  }, [])
  const radius = 8.35
  return (
    <group position={[Math.sin(angle) * radius, 1.4, -Math.cos(angle) * radius]} rotation={[0, -angle, 0]}>
      <mesh position={[0, 0, -0.02]}>
        <shapeGeometry args={[shape, 24]} />
        <meshStandardMaterial color="#9DB8C2" emissive="#AFC8D2" emissiveIntensity={0.32} roughness={0.4} />
      </mesh>
      <mesh material={clay(palette.forest950)} position={[0, 1.4, 0.01]}>
        <boxGeometry args={[0.06, 3.2, 0.04]} />
      </mesh>
      <mesh material={clay(palette.forest950)} position={[0, 1.6, 0.01]}>
        <boxGeometry args={[1.5, 0.06, 0.04]} />
      </mesh>
      <mesh material={materials.snow} position={[0, 0.06, 0.12]} scale={[1, 0.35, 1]}>
        <boxGeometry args={[1.6, 0.2, 0.3]} />
      </mesh>
      <Glow position={[0, 1.6, 0.4]} scale={3.4} opacity={0.12} color="#CFE3EA" />
    </group>
  )
}

function Pedestal() {
  const holly = useMemo(() => {
    const random = createRandom('holly')
    return Array.from({ length: 22 }, (_, i) => ({
      angle: (i / 22) * Math.PI * 2 + random() * 0.2,
      tilt: randomRange(random, -0.6, 0.6),
      berry: i % 3 === 0,
    }))
  }, [])
  const velvet = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: palette.red,
        roughness: 0.8,
        sheen: 1,
        sheenColor: new THREE.Color('#E7766A'),
        sheenRoughness: 0.45,
      }),
    [],
  )

  return (
    <group>
      <mesh material={clay(palette.woodDark, { roughness: 0.6 })} position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.02, 1.08, 0.2, 48]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.028, 10, 64]} />
      </mesh>
      <mesh material={clay(palette.ivory, { roughness: 0.5 })} position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.66, 0.78, 0.56, 48]} />
      </mesh>
      <mesh material={velvet} position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.735, 0.745, 0.12, 48]} />
      </mesh>
      <mesh material={clay(palette.woodDark, { roughness: 0.6 })} position={[0, 0.83, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.82, 0.14, 48]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.88, 0.026, 10, 64]} />
      </mesh>
      <mesh material={materials.gold} position={[0, PEDESTAL_TOP, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.07, 14, 48]} />
      </mesh>

      {holly.map(({ angle, tilt, berry }, index) => (
        <group key={index} position={[Math.cos(angle) * 0.8, 0.93, Math.sin(angle) * 0.8]} rotation={[0, -angle, tilt]}>
          <mesh material={materials.pineDark} scale={[0.16, 0.022, 0.075]} castShadow>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          {berry && (
            <mesh material={materials.red} position={[0.02, 0.05, 0.03]}>
              <sphereGeometry args={[0.035, 10, 8]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

const garlandPoints: [number, number, number][] = [
  [-5.2, 5.6, -4.6],
  [-1.8, 5.2, -5.2],
  [1.8, 5.2, -5.2],
  [5.2, 5.6, -4.6],
]

function Garland() {
  const curve = useMemo(() => {
    const samples: THREE.Vector3[] = []
    for (let i = 0; i < garlandPoints.length - 1; i++) {
      const a = new THREE.Vector3(...garlandPoints[i])
      const b = new THREE.Vector3(...garlandPoints[i + 1])
      for (let s = i === 0 ? 0 : 1; s <= 12; s++) {
        const p = a.clone().lerp(b, s / 12)
        p.y -= Math.sin((Math.PI * s) / 12) * 0.7
        samples.push(p)
      }
    }
    return new THREE.CatmullRomCurve3(samples)
  }, [])

  return (
    <group>
      <mesh material={materials.pineDark}>
        <tubeGeometry args={[curve, 96, 0.11, 8, false]} />
      </mesh>
      <ChristmasLights points={garlandPoints} sag={0.7} bulbsPerSpan={12} bulbSize={0.06} />
    </group>
  )
}
