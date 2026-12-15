import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getSharedTextures } from './geometry'
import { createRandom, randomRange } from '../../lib/random'
import { useExperience } from '../../state/experience'

const COUNT = 48
const HEIGHT = 16

interface Lantern {
  x: number
  z: number
  speed: number
  offset: number
  sway: number
  size: number
}

const matrix = new THREE.Matrix4()
const quaternion = new THREE.Quaternion()
const euler = new THREE.Euler()
const position = new THREE.Vector3()
const scale = new THREE.Vector3()

/** Warm paper lanterns drifting up from the village for the finale. */
export function SkyLanterns() {
  const lanterns = useRef<THREE.InstancedMesh>(null)
  const halos = useRef<THREE.Points>(null)
  const appear = useRef(0)

  const specs = useMemo<Lantern[]>(() => {
    const random = createRandom('sky-lanterns')
    return Array.from({ length: COUNT }, () => ({
      x: randomRange(random, -13, 13),
      z: randomRange(random, -9, 5),
      speed: randomRange(random, 0.35, 0.7),
      offset: random() * HEIGHT,
      sway: randomRange(random, 0.2, 0.6),
      size: randomRange(random, 0.75, 1.25),
    }))
  }, [])

  const geometry = useMemo(() => new THREE.CylinderGeometry(0.17, 0.12, 0.32, 12), [])
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFB86B').multiplyScalar(1.9), toneMapped: false }),
    [],
  )
  const haloGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
    return g
  }, [])
  const haloMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 1.5,
        map: getSharedTextures().glow,
        color: '#FFC98A',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        toneMapped: false,
      }),
    [],
  )

  useFrame((state, delta) => {
    const mesh = lanterns.current
    const points = halos.current
    if (!mesh || !points) return
    const { stage, reducedMotion } = useExperience.getState()
    appear.current = THREE.MathUtils.damp(appear.current, stage === 'finale' ? 1 : 0, 1.2, delta)
    const visible = appear.current > 0.01
    mesh.visible = visible
    points.visible = visible
    if (!visible) return

    const t = state.clock.elapsedTime * (reducedMotion ? 0.3 : 1)
    const attribute = points.geometry.getAttribute('position') as THREE.BufferAttribute
    specs.forEach((lantern, i) => {
      const y = ((t * lantern.speed + lantern.offset) % HEIGHT) + 0.6
      const fade = Math.min(1, y / 1.5) * Math.min(1, (HEIGHT - y) / 3)
      position.set(lantern.x + Math.sin(t * 0.4 + i) * lantern.sway, y, lantern.z + Math.cos(t * 0.3 + i) * lantern.sway * 0.6)
      euler.set(Math.sin(t + i) * 0.08, t * 0.2 + i, Math.cos(t * 0.8 + i) * 0.08)
      quaternion.setFromEuler(euler)
      scale.setScalar(lantern.size * appear.current * fade)
      mesh.setMatrixAt(i, matrix.compose(position, quaternion, scale))
      attribute.setXYZ(i, position.x, position.y, position.z)
    })
    mesh.instanceMatrix.needsUpdate = true
    attribute.needsUpdate = true
    ;(points.material as THREE.PointsMaterial).opacity = appear.current * 0.7
  })

  return (
    <group>
      <instancedMesh ref={lanterns} args={[geometry, material, COUNT]} frustumCulled={false} />
      <points ref={halos} geometry={haloGeometry} material={haloMaterial} frustumCulled={false} />
    </group>
  )
}
