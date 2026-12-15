import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useExperience } from '../../state/experience'
import { bulbColors } from './palette'


interface StringLightsProps {
  points: [number, number, number][]
  /** How far the wire droops between each pair of points. */
  sag?: number
  bulbsPerSpan?: number
  bulbSize?: number
}

const bulbGeometry = new THREE.SphereGeometry(1, 10, 8)
const scratch = new THREE.Color()

/** Festive bulbs on a drooping wire, twinkling softly out of phase. */
export function ChristmasLights({ points, sag = 0.35, bulbsPerSpan = 10, bulbSize = 0.045 }: StringLightsProps) {
  const bulbs = useRef<THREE.InstancedMesh>(null)

  const { curve, positions } = useMemo(() => {
    const samples: THREE.Vector3[] = []
    for (let i = 0; i < points.length - 1; i++) {
      const a = new THREE.Vector3(...points[i])
      const b = new THREE.Vector3(...points[i + 1])
      const steps = 12
      for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
        const t = s / steps
        const p = a.clone().lerp(b, t)
        p.y -= Math.sin(Math.PI * t) * sag
        samples.push(p)
      }
    }
    const path = new THREE.CatmullRomCurve3(samples)
    const count = (points.length - 1) * bulbsPerSpan
    const bulbPositions = Array.from({ length: count }, (_, i) => path.getPointAt((i + 0.5) / count))
    return { curve: path, positions: bulbPositions }
  }, [points, sag, bulbsPerSpan])

  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const palette = useMemo(() => positions.map((_, i) => new THREE.Color(bulbColors[i % bulbColors.length])), [positions])

  useLayoutEffect(() => {
    const mesh = bulbs.current
    if (!mesh) return
    const matrix = new THREE.Matrix4()
    positions.forEach((p, i) => {
      matrix.makeScale(bulbSize, bulbSize * 1.25, bulbSize).setPosition(p.x, p.y - bulbSize * 0.6, p.z)
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, palette[i])
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [positions, palette, bulbSize])

  useFrame((state) => {
    const mesh = bulbs.current
    if (!mesh || useExperience.getState().reducedMotion) return
    const t = state.clock.elapsedTime
    const fadeIn = THREE.MathUtils.smoothstep(t, 1.2, 2.8)
    for (let i = 0; i < palette.length; i++) {
      const twinkle = 0.75 + 0.25 * Math.sin(t * (1.3 + (i % 5) * 0.37) + i * 1.9)
      mesh.setColorAt(i, scratch.copy(palette[i]).multiplyScalar(fadeIn * twinkle * 2.2))
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 48, 0.007, 4, false]} />
        <meshStandardMaterial color="#1A2723" roughness={0.6} />
      </mesh>
      <instancedMesh ref={bulbs} args={[bulbGeometry, material, positions.length]} />
    </group>
  )
}
