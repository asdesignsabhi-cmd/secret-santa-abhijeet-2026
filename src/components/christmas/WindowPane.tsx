import { useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clay, materials } from './materials'
import { palette, windowGlow } from './palette'
import { useExperience } from '../../state/experience'

export interface WindowSpec {
  /** Horizontal position along the facade. */
  x: number
  /** Height of the window centre above the ground. */
  y: number
  w?: number
  h?: number
  shape?: 'square' | 'arched' | 'round'
  /** Seconds after the world appears when this window lights up. */
  delay?: number
  shutters?: string
  sill?: boolean
}

interface WindowPaneProps extends WindowSpec {
  trim?: string
  /** 0–1 extra brightness while the building is highlighted. */
  boost?: RefObject<number>
}

const paneGeometries = new Map<string, THREE.BufferGeometry>()

function getPaneGeometry(shape: WindowSpec['shape'], w: number, h: number): THREE.BufferGeometry {
  const key = `${shape}|${w}|${h}`
  let geometry = paneGeometries.get(key)
  if (geometry) return geometry

  if (shape === 'round') {
    geometry = new THREE.CircleGeometry(w / 2, 28)
  } else if (shape === 'arched') {
    const outline = new THREE.Shape()
    const r = w / 2
    outline.moveTo(-r, -h / 2)
    outline.lineTo(r, -h / 2)
    outline.lineTo(r, h / 2 - r)
    outline.absarc(0, h / 2 - r, r, 0, Math.PI, false)
    outline.lineTo(-r, -h / 2)
    geometry = new THREE.ShapeGeometry(outline, 16)
  } else {
    geometry = new THREE.PlaneGeometry(w, h)
  }
  paneGeometries.set(key, geometry)
  return geometry
}

const darkGlass = new THREE.Color('#2B1E14')
const warmGlass = new THREE.Color(windowGlow.color)

/**
 * A glowing miniature window. It lights up on its own cue during the opening
 * sequence, then flickers gently like candlelight.
 */
export function WindowPane({
  x,
  y,
  w = 0.3,
  h = 0.4,
  shape = 'square',
  delay = 1.5,
  shutters,
  sill = shape === 'square',
  trim = palette.ivory,
  boost,
}: WindowPaneProps) {
  const glass = useRef<THREE.MeshStandardMaterial>(null)
  const lit = useRef(0)
  const phase = useMemo(() => Math.abs(x * 12.9898 + y * 78.233) % (Math.PI * 2), [x, y])

  useFrame((state, delta) => {
    const material = glass.current
    if (!material) return
    const reduced = useExperience.getState().reducedMotion
    const t = state.clock.elapsedTime
    lit.current = THREE.MathUtils.damp(lit.current, t > delay ? 1 : 0, reduced ? 20 : 3.4, delta)
    const flicker = reduced
      ? 1
      : 0.92 + 0.05 * Math.sin(t * 3.1 + phase) + 0.03 * Math.sin(t * 7.7 + phase * 2)
    const extra = boost?.current ?? 0
    material.emissiveIntensity = lit.current * (1.7 + extra * 1.5) * flicker
    material.color.copy(darkGlass).lerp(warmGlass, lit.current * 0.5)
  })

  const geometry = getPaneGeometry(shape, w, h)
  const frame = clay(trim)
  const isRound = shape === 'round'

  return (
    <group position={[x, y, 0]}>
      {isRound ? (
        <mesh material={frame} position={[0, 0, -0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[w / 2 + 0.05, w / 2 + 0.05, 0.05, 28]} />
        </mesh>
      ) : (
        <mesh material={frame} position={[0, 0, -0.005]}>
          <boxGeometry args={[w + 0.08, h + 0.08, 0.05]} />
        </mesh>
      )}

      <mesh geometry={geometry} position={[0, 0, 0.024]}>
        <meshStandardMaterial
          ref={glass}
          color={darkGlass}
          emissive={windowGlow.emissive}
          emissiveIntensity={0}
          roughness={0.35}
        />
      </mesh>

      <mesh material={frame} position={[0, 0, 0.03]}>
        <boxGeometry args={[0.028, isRound ? w : h * 0.96, 0.02]} />
      </mesh>
      <mesh material={frame} position={[0, isRound ? 0 : h * 0.08, 0.03]}>
        <boxGeometry args={[w * 0.96, 0.028, 0.02]} />
      </mesh>

      {sill && (
        <group position={[0, -h / 2 - 0.05, 0.05]}>
          <mesh material={frame}>
            <boxGeometry args={[w + 0.16, 0.045, 0.12]} />
          </mesh>
          <mesh
            material={materials.snow}
            position={[0, 0.035, 0.005]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[0.55, 1, 1]}
          >
            <capsuleGeometry args={[0.035, w + 0.06, 4, 8]} />
          </mesh>
        </group>
      )}

      {shutters && (
        <>
          <mesh material={clay(shutters)} position={[-(w / 2 + 0.1), 0, 0]}>
            <boxGeometry args={[0.11, h + 0.04, 0.035]} />
          </mesh>
          <mesh material={clay(shutters)} position={[w / 2 + 0.1, 0, 0]}>
            <boxGeometry args={[0.11, h + 0.04, 0.035]} />
          </mesh>
        </>
      )}
    </group>
  )
}
