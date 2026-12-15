import { useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createSnowflakeGeometry, createStarGeometry } from './geometry'
import { palette } from './palette'
import { useExperience } from '../../state/experience'
import type { Layout } from '../../types'

type Finish = 'ceramic' | 'gold' | 'matte' | 'pearl'
type Kind = 'bauble' | 'drop' | 'star' | 'snowflake'

interface OrnamentSpec {
  kind: Kind
  position: Record<Layout, [number, number, number]>
  size: number
  color: string
  finish: Finish
  /** Length of the gold thread it hangs from; omitted for free-floating ornaments. */
  thread?: number
  band?: string
}

const ornaments: OrnamentSpec[] = [
  { kind: 'bauble', position: { wide: [-7.6, 6.2, 1], compact: [-4.7, 13.2, 2] }, size: 0.5, color: palette.red, finish: 'ceramic', band: palette.goldLight, thread: 3.4 },
  { kind: 'drop', position: { wide: [-5.6, 8.5, 1.5], compact: [-3.6, 15.6, 2] }, size: 0.3, color: palette.gold, finish: 'gold', thread: 2.6 },
  { kind: 'bauble', position: { wide: [7.6, 6.8, 1], compact: [4.6, 12.6, 2] }, size: 0.52, color: palette.ivory, finish: 'pearl', band: palette.red, thread: 3.6 },
  { kind: 'star', position: { wide: [5.4, 8.9, 1.5], compact: [3.5, 15.4, 2] }, size: 0.32, color: palette.gold, finish: 'gold', thread: 2.2 },
  { kind: 'bauble', position: { wide: [-11.4, 8.6, -5], compact: [-6.2, 6.2, -6] }, size: 0.42, color: palette.pine, finish: 'ceramic', band: palette.gold },
  { kind: 'snowflake', position: { wide: [11.8, 8.1, -6], compact: [6.4, 7.0, -7] }, size: 0.5, color: palette.ivory, finish: 'pearl' },
  { kind: 'bauble', position: { wide: [-4.5, 3.1, 12], compact: [-2.6, 2.4, 13] }, size: 0.28, color: palette.gold, finish: 'gold' },
  { kind: 'bauble', position: { wide: [4.5, 3.4, 12], compact: [2.7, 2.8, 13] }, size: 0.24, color: palette.terracotta, finish: 'matte', band: palette.ivory },
  { kind: 'star', position: { wide: [-8.2, 4.6, 4], compact: [-4.4, 4.2, 6] }, size: 0.24, color: palette.gold, finish: 'gold' },
  { kind: 'drop', position: { wide: [8.4, 4.9, 4], compact: [4.5, 4.6, 5] }, size: 0.26, color: palette.red, finish: 'ceramic' },
]

const sphere = new THREE.SphereGeometry(1, 40, 28)
const capGeometry = new THREE.CylinderGeometry(0.2, 0.24, 0.22, 16)
const loopGeometry = new THREE.TorusGeometry(0.12, 0.035, 8, 16)
const bandGeometry = new THREE.TorusGeometry(1.002, 0.045, 10, 48)
const starGeometry = createStarGeometry(5, 1, 0.46, 0.32)
const flakeGeometry = createSnowflakeGeometry(0.075, 0.06)
const dropGeometry = (() => {
  const points: THREE.Vector2[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const y = -1.7 + t * 2.6
    const bulb = Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.72
    const neck = t > 0.8 ? 0.2 + (1 - t) * 0.9 : bulb
    points.push(new THREE.Vector2(Math.max(0.001, Math.min(bulb, neck)) * (t < 0.08 ? t / 0.08 : 1), y))
  }
  return new THREE.LatheGeometry(points, 32)
})()
const threadGeometry = new THREE.CylinderGeometry(0.006, 0.006, 1, 4)

const materialCache = new Map<string, THREE.Material>()
function ornamentMaterial(color: string, finish: Finish): THREE.Material {
  const key = `${color}|${finish}`
  let material = materialCache.get(key)
  if (!material) {
    if (finish === 'gold') material = new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness: 0.24 })
    else if (finish === 'matte') material = new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    else if (finish === 'pearl')
      material = new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        sheen: 1,
        sheenColor: new THREE.Color(palette.goldLight),
        sheenRoughness: 0.4,
      })
    else material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.16 })
    materialCache.set(key, material)
  }
  return material
}

const goldThread = new THREE.MeshBasicMaterial({ color: palette.goldLight, transparent: true, opacity: 0.55 })

const OPEN_SKY_STAGES = new Set(['landing', 'village', 'finale'])

function Ornament({ spec, index, presence }: { spec: OrnamentSpec; index: number; presence: RefObject<number> }) {
  const layout = useExperience((state) => state.layout)
  const pivot = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const phase = index * 1.37
  const [x, y, z] = spec.position[layout]
  const thread = spec.thread ?? 0

  useFrame((state, delta) => {
    if (pivot.current) {
      const shown = presence.current ?? 1
      pivot.current.scale.setScalar(Math.max(0.0001, shown))
      pivot.current.visible = shown > 0.01
    }
    if (useExperience.getState().reducedMotion) return
    const t = state.clock.elapsedTime
    if (pivot.current) {
      pivot.current.rotation.z = Math.sin(t * 0.55 + phase) * (thread ? 0.035 : 0)
      pivot.current.rotation.x = Math.cos(t * 0.43 + phase) * (thread ? 0.025 : 0)
      pivot.current.position.y = y + thread + (thread ? 0 : Math.sin(t * 0.6 + phase) * 0.16)
    }
    if (body.current) body.current.rotation.y += delta * (spec.kind === 'snowflake' || spec.kind === 'star' ? 0.35 : 0.18)
  })

  const material = ornamentMaterial(spec.color, spec.finish)
  const cap = spec.kind === 'bauble' || spec.kind === 'drop'

  return (
    <group ref={pivot} position={[x, y + thread, z]}>
      {thread > 0 && (
        <mesh geometry={threadGeometry} material={goldThread} position={[0, -thread / 2 + 0.6, 0]} scale={[1, thread + 1.2, 1]} />
      )}
      <group position={[0, -thread, 0]} scale={spec.size}>
        <group ref={body}>
          {spec.kind === 'bauble' && <mesh geometry={sphere} material={material} castShadow />}
          {spec.kind === 'drop' && <mesh geometry={dropGeometry} material={material} castShadow />}
          {spec.kind === 'star' && <mesh geometry={starGeometry} material={material} castShadow />}
          {spec.kind === 'snowflake' && <mesh geometry={flakeGeometry} material={material} scale={1.4} />}
          {spec.band && spec.kind === 'bauble' && (
            <mesh geometry={bandGeometry} material={ornamentMaterial(spec.band, spec.band === palette.red ? 'ceramic' : 'gold')} rotation={[Math.PI / 2, 0, 0]} />
          )}
        </group>
        {cap && (
          <group position={[0, spec.kind === 'drop' ? 0.98 : 1.02, 0]}>
            <mesh geometry={capGeometry} material={ornamentMaterial(palette.gold, 'gold')} />
            <mesh geometry={loopGeometry} material={ornamentMaterial(palette.gold, 'gold')} position={[0, 0.17, 0]} />
          </group>
        )}
      </group>
    </group>
  )
}

/** Christmas ornaments drifting around the village — a few hang on long gold threads. */
export function FloatingOrnaments() {
  const presence = useRef(1)
  useFrame((_, delta) => {
    const open = OPEN_SKY_STAGES.has(useExperience.getState().stage)
    presence.current = THREE.MathUtils.damp(presence.current, open ? 1 : 0, 3, delta)
  })
  return (
    <group>
      {ornaments.map((spec, index) => (
        <Ornament key={index} spec={spec} index={index} presence={presence} />
      ))}
    </group>
  )
}
