import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { createStarGeometry } from './geometry'
import { Glow } from './Glow'
import { clay, materials } from './materials'
import { bulbColors, palette } from './palette'
import { useExperience } from '../../state/experience'

interface Tier {
  base: number
  height: number
  radius: number
}

const tiers: Tier[] = Array.from({ length: 6 }, (_, i) => ({
  base: 0.35 + i * 0.66,
  height: 1.28 - i * 0.07,
  radius: 1.78 - i * 0.26,
}))

const TOP = tiers[tiers.length - 1].base + tiers[tiers.length - 1].height

function envelopeRadius(y: number): number {
  let radius = 0
  for (const tier of tiers) {
    if (y >= tier.base && y <= tier.base + tier.height) {
      radius = Math.max(radius, tier.radius * (1 - (y - tier.base) / tier.height))
    }
  }
  return radius
}

const unitCone = new THREE.ConeGeometry(1, 1, 20, 1)
const unitSphere = new THREE.SphereGeometry(1, 16, 12)
const starGeometry = createStarGeometry(5, 0.34, 0.15, 0.09)

const ornaments = (() => {
  const ceramicSet: { p: THREE.Vector3; s: number; c: string }[] = []
  const goldSet: { p: THREE.Vector3; s: number }[] = []
  const colors = [palette.red, palette.ivory, palette.redLight, palette.terracotta]
  tiers.forEach((tier, t) => {
    const count = Math.round(tier.radius * 5.5)
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + t * 0.7
      const y = tier.base + tier.height * 0.16
      const r = tier.radius * 0.84 + 0.04
      const p = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r)
      const size = 0.075 + ((k * 7 + t * 3) % 4) * 0.012
      if ((k + t) % 3 === 0) goldSet.push({ p, s: size })
      else ceramicSet.push({ p, s: size, c: colors[(k + t) % colors.length] })
    }
  })
  return { ceramicSet, goldSet }
})()

const lights = (() => {
  const count = 84
  return Array.from({ length: count }, (_, i) => {
    const t = i / count
    const y = 0.55 + t * (TOP - 0.85)
    const angle = t * Math.PI * 2 * 6.5
    const r = envelopeRadius(y) + 0.035
    return {
      p: new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r),
      c: new THREE.Color(bulbColors[i % bulbColors.length]),
    }
  })
})()

/** The tall decorated tree at the heart of Celebration Square. */
export function ChristmasTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const ceramic = useRef<THREE.InstancedMesh>(null)
  const gilded = useRef<THREE.InstancedMesh>(null)
  const bulbs = useRef<THREE.InstancedMesh>(null)
  const star = useRef<THREE.Group>(null)
  const twinkle = useRef(new THREE.Color())



  const bulbMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4()
    const color = new THREE.Color()
    const place = (mesh: THREE.InstancedMesh | null, items: { p: THREE.Vector3; s: number }[]) => {
      if (!mesh) return
      items.forEach((item, i) => mesh.setMatrixAt(i, matrix.makeScale(item.s, item.s, item.s).setPosition(item.p)))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    place(ceramic.current, ornaments.ceramicSet)
    place(gilded.current, ornaments.goldSet)
    ornaments.ceramicSet.forEach((item, i) => ceramic.current?.setColorAt(i, color.set(item.c)))
    if (ceramic.current?.instanceColor) ceramic.current.instanceColor.needsUpdate = true

    const bulbMesh = bulbs.current
    if (bulbMesh) {
      lights.forEach((light, i) => {
        bulbMesh.setMatrixAt(i, matrix.makeScale(0.038, 0.038, 0.038).setPosition(light.p))
        bulbMesh.setColorAt(i, light.c)
      })
      bulbMesh.instanceMatrix.needsUpdate = true
      bulbMesh.computeBoundingSphere()
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const reduced = useExperience.getState().reducedMotion
    if (star.current && !reduced) star.current.rotation.y = Math.sin(t * 0.5) * 0.45
    const bulbMesh = bulbs.current
    if (!bulbMesh) return
    const fadeIn = THREE.MathUtils.smoothstep(t, 0.9, 2.4)
    lights.forEach((light, i) => {
      const shimmer = reduced ? 1 : 0.65 + 0.35 * Math.sin(t * (1.1 + (i % 7) * 0.31) + i * 2.3)
      bulbMesh.setColorAt(i, twinkle.current.copy(light.c).multiplyScalar(fadeIn * shimmer * 2.6))
    })
    if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true
  })

  return (
    <group position={position} scale={scale}>
      <mesh material={materials.woodDark} position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 0.5, 10]} />
      </mesh>

      {tiers.map((tier, i) => (
        <group key={i}>
          <mesh
            geometry={unitCone}
            material={clay(i % 2 === 0 ? '#244D3C' : '#2A5643', { roughness: 0.9 })}
            position={[0, tier.base + tier.height / 2, 0]}
            scale={[tier.radius, tier.height, tier.radius]}
            rotation={[0, i * 0.4, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={unitCone}
            material={materials.snow}
            position={[0, tier.base + tier.height * 0.79, 0]}
            scale={[tier.radius * 0.56, tier.height * 0.44, tier.radius * 0.56]}
            rotation={[0, i * 0.4, 0]}
          />
        </group>
      ))}

      <instancedMesh ref={ceramic} args={[unitSphere, undefined, ornaments.ceramicSet.length]} castShadow>
        <meshPhysicalMaterial roughness={0.32} clearcoat={0.8} clearcoatRoughness={0.2} />
      </instancedMesh>
      <instancedMesh
        ref={gilded}
        args={[unitSphere, materials.gold, ornaments.goldSet.length]}
        castShadow
      />
      <instancedMesh ref={bulbs} args={[unitSphere, bulbMaterial, lights.length]} />

      <group ref={star} position={[0, TOP + 0.22, 0]}>
        <mesh geometry={starGeometry}>
          <meshStandardMaterial
            color={palette.goldLight}
            emissive="#E8B868"
            emissiveIntensity={1.9}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      </group>
      <Glow position={[0, TOP + 0.22, 0]} scale={1.7} opacity={0.6} color="#FFD79C" />
      <pointLight position={[0, TOP - 0.3, 0.6]} color="#FFC27A" intensity={7} distance={9} decay={1.4} />
      <pointLight position={[0, 1.4, 1.6]} color="#FFB36A" intensity={4} distance={6} decay={1.6} />

      <mesh material={materials.snow} position={[0, 0.02, 0]} scale={[2.1, 0.22, 2.1]} receiveShadow>
        <sphereGeometry args={[1, 28, 14]} />
      </mesh>

      <Present position={[0.9, 0.17, 1.15]} size={[0.34, 0.3, 0.34]} paper={palette.red} ribbon={palette.goldLight} rotation={0.3} />
      <Present position={[1.35, 0.13, 0.55]} size={[0.26, 0.22, 0.26]} paper={palette.ivory} ribbon={palette.red} rotation={-0.4} />
      <Present position={[-1.0, 0.15, 1.05]} size={[0.3, 0.26, 0.3]} paper={palette.pine} ribbon={palette.ivory} rotation={0.6} />
      <Present position={[-0.4, 0.11, 1.45]} size={[0.22, 0.18, 0.22]} paper={palette.gold} ribbon={palette.redDeep} rotation={0.1} />
    </group>
  )
}

interface PresentProps {
  position: [number, number, number]
  size: [number, number, number]
  paper: string
  ribbon: string
  rotation?: number
}

export function Present({ position, size, paper, ribbon, rotation = 0 }: PresentProps) {
  const [w, h, d] = size
  const ribbonMaterial = clay(ribbon, { roughness: 0.5 })
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={size} radius={Math.min(w, h, d) * 0.12} smoothness={2} material={clay(paper, { roughness: 0.7 })} castShadow />
      <mesh material={ribbonMaterial}>
        <boxGeometry args={[w * 0.16, h + 0.012, d + 0.012]} />
      </mesh>
      <mesh material={ribbonMaterial}>
        <boxGeometry args={[w + 0.012, h + 0.012, d * 0.16]} />
      </mesh>
      <mesh material={ribbonMaterial} position={[-w * 0.12, h / 2 + 0.03, 0]} rotation={[0, 0, 0.6]}>
        <torusGeometry args={[w * 0.12, w * 0.035, 6, 12]} />
      </mesh>
      <mesh material={ribbonMaterial} position={[w * 0.12, h / 2 + 0.03, 0]} rotation={[0, 0, -0.6]}>
        <torusGeometry args={[w * 0.12, w * 0.035, 6, 12]} />
      </mesh>
    </group>
  )
}
