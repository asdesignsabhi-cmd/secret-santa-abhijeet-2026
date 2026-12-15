import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshTransmissionMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { createSnowflakeGeometry, getSharedTextures } from './geometry'
import { Glow } from './Glow'
import { materials } from './materials'
import { palette } from './palette'
import { EMERGE_SECONDS, easeInOut, shuffleEnergy, worldSignals } from './worldSignals'
import { createRandom, randomRange } from '../../lib/random'
import { useExperience } from '../../state/experience'

export const BOWL_RADIUS = 1.05
const WALL = 0.035
const OPENING_ANGLE = THREE.MathUtils.degToRad(57)
export const BOWL_OPENING_Y = Math.sin(OPENING_ANGLE) * BOWL_RADIUS

const FLAKES = 30

function createBowlProfile(): THREE.Vector2[] {
  const points: THREE.Vector2[] = []
  const steps = 48
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * (OPENING_ANGLE + Math.PI / 2)
    points.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * BOWL_RADIUS), Math.sin(a) * BOWL_RADIUS))
  }
  const lipCentre = new THREE.Vector2(Math.cos(OPENING_ANGLE), Math.sin(OPENING_ANGLE)).multiplyScalar(BOWL_RADIUS - WALL / 2)
  for (let i = 1; i < 8; i++) {
    const a = OPENING_ANGLE + (i / 8) * Math.PI
    points.push(new THREE.Vector2(lipCentre.x + Math.cos(a) * (WALL / 2), lipCentre.y + Math.sin(a) * (WALL / 2)))
  }
  const inner = BOWL_RADIUS - WALL
  for (let i = steps; i >= 0; i--) {
    const a = -Math.PI / 2 + (i / steps) * (OPENING_ANGLE + Math.PI / 2)
    points.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * inner), Math.sin(a) * inner))
  }
  return points
}

const bowlGeometry = new THREE.LatheGeometry(createBowlProfile(), 96)
const rimGeometry = new THREE.LatheGeometry(
  createBowlProfile().slice(0, 49).map((p) => new THREE.Vector2(p.x * 1.004, p.y * 1.004)),
  96,
)
const flakeGeometry = createSnowflakeGeometry(0.08, 0.03)

/** Fresnel glow for frosted glass edges. */
function createFrostMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uStrength: { value: 0.55 }, uColor: { value: new THREE.Color('#FFF6E4') } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStrength;
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.6);
        gl_FragColor = vec4(uColor, fresnel * uStrength);
        #include <colorspace_fragment>
      }
    `,
  })
}

interface FlakeState {
  radius: number
  angle: number
  height: number
  tilt: number
  spin: number
  speed: number
  size: number
  phase: number
}

function createSwarm(): FlakeState[] {
  const random = createRandom('bowl-snowflakes')
  return Array.from({ length: FLAKES }, () => {
    const height = randomRange(random, -0.72, 0.3)
    const maxRadius = Math.sqrt(Math.max(0, (BOWL_RADIUS - 0.22) ** 2 - height * height))
    return {
      radius: randomRange(random, 0.12, Math.max(0.15, maxRadius)),
      angle: random() * Math.PI * 2,
      height,
      tilt: random() * Math.PI,
      spin: random() * Math.PI * 2,
      speed: randomRange(random, 0.6, 1.25),
      size: randomRange(random, 0.12, 0.2),
      phase: random() * Math.PI * 2,
    }
  })
}

const matrix = new THREE.Matrix4()
const quaternion = new THREE.Quaternion()
const euler = new THREE.Euler()
const position = new THREE.Vector3()
const scale = new THREE.Vector3()
const camForward = new THREE.Vector3()
const flyTarget = new THREE.Vector3()
const bowlHeart = new THREE.Vector3(0, -0.1, 0)

/**
 * The glass bowl of snowflakes. Each snowflake is a Secret Santa assignment;
 * the shuffle sends them swirling and lets one special snowflake rise out.
 */
export function SnowflakeBowl({ position: at }: { position: [number, number, number] }) {
  const quality = useExperience((state) => state.quality)
  const bowl = useRef<THREE.Group>(null)
  const flakes = useRef<THREE.InstancedMesh>(null)
  const special = useRef<THREE.Group>(null)
  const specialMaterial = useRef<THREE.MeshStandardMaterial>(null)
  const specialGlow = useRef<THREE.Sprite>(null)
  const tag = useRef<THREE.Group>(null)
  const emergeFrom = useRef(new THREE.Vector3())
  const emergeCaptured = useRef(false)

  const frost = useMemo(() => createFrostMaterial(), [])

  const swarm = useRef<FlakeState[] | null>(null)

  const flakeMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: palette.snow,
        roughness: 0.25,
        metalness: 0,
        emissive: new THREE.Color('#F7E6C4'),
        emissiveIntensity: 0.35,
        iridescence: 0.8,
        iridescenceIOR: 1.4,
        clearcoat: 1,
      }),
    [],
  )

  useFrame((state, delta) => {
    const { shufflePhase, phaseStartedAt, reducedMotion, stage } = useExperience.getState()
    const inChamber = stage === 'chamber'
    const now = performance.now()
    const t = state.clock.elapsedTime
    const sinceStart = (now - phaseStartedAt) / 1000

    let energy = 0
    if (shufflePhase === 'shuffling') energy = shuffleEnergy(sinceStart)
    else if (shufflePhase === 'emerging') energy = 0.12
    if (reducedMotion) energy *= 0.35
    if (!inChamber) energy = 0
    worldSignals.energy = THREE.MathUtils.damp(worldSignals.energy, energy, 6, delta)
    worldSignals.push = THREE.MathUtils.damp(worldSignals.push, inChamber && shufflePhase !== 'idle' ? 1 : 0, 1.5, delta)
    const e = worldSignals.energy

    if (bowl.current) {
      bowl.current.rotation.y += delta * (0.12 + e * 3.4)
      bowl.current.rotation.z = Math.sin(t * 8.5) * 0.07 * e + Math.sin(t * 0.6) * 0.01
      bowl.current.rotation.x = Math.cos(t * 7.1) * 0.05 * e
    }
    if (tag.current) tag.current.rotation.z = Math.sin(t * 2.2) * 0.12 + e * Math.sin(t * 11) * 0.35

    if (!swarm.current) swarm.current = createSwarm()
    const states = swarm.current
    const mesh = flakes.current
    if (mesh) {
      for (let i = 0; i < states.length; i++) {
        const s = states[i]
        s.angle += delta * s.speed * (0.25 + e * 5.2)
        s.spin += delta * (0.4 + e * 6)
        const lift = Math.sin(t * 0.7 + s.phase) * 0.06 + Math.sin(s.angle * 2 + s.phase) * 0.28 * e
        const y = THREE.MathUtils.clamp(s.height + lift, -0.8, 0.42)
        const limit = Math.sqrt(Math.max(0.01, (BOWL_RADIUS - 0.2) ** 2 - y * y))
        const r = Math.min(limit, s.radius * (1 - e * 0.2) + Math.sin(t * 3 + s.phase) * 0.06 * e)
        position.set(Math.cos(s.angle) * r, y, Math.sin(s.angle) * r)
        euler.set(s.tilt + t * 0.2, s.spin, s.tilt * 0.5)
        quaternion.setFromEuler(euler)
        scale.setScalar(s.size)
        mesh.setMatrixAt(i, matrix.compose(position, quaternion, scale))
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    const flake = special.current
    if (!flake) return
    flake.rotation.y += delta * (0.6 + e * 5)

    if (shufflePhase === 'done') {
      flake.scale.setScalar(0.0001)
      if (specialGlow.current) specialGlow.current.scale.setScalar(0.0001)
    } else if (shufflePhase === 'emerging') {
      if (!emergeCaptured.current) {
        emergeFrom.current.copy(flake.position)
        emergeCaptured.current = true
      }
      const p = Math.min(1, sinceStart / EMERGE_SECONDS)
      const gather = easeInOut(p / 0.25)
      const rise = easeInOut((p - 0.2) / 0.45)
      const fly = easeInOut((p - 0.68) / 0.32)

      position.copy(emergeFrom.current).lerp(bowlHeart, gather)
      position.y += rise * (BOWL_OPENING_Y + 0.5)

      if (fly > 0 && bowl.current?.parent) {
        state.camera.getWorldDirection(camForward)
        flyTarget.copy(state.camera.position).addScaledVector(camForward, 1.1)
        bowl.current.parent.worldToLocal(flyTarget)
        position.lerp(flyTarget, fly)
      }
      flake.position.copy(position)
      flake.scale.setScalar(0.3 * (1 + rise * 0.6 + fly * 1.4))
      if (specialMaterial.current) specialMaterial.current.emissiveIntensity = 1.2 + rise * 2.6 + fly * 2
      if (specialGlow.current) {
        const glow = specialGlow.current.material as THREE.SpriteMaterial
        glow.opacity = 0.35 + rise * 0.55
        specialGlow.current.scale.setScalar(0.9 + rise * 1.6 + fly * 2)
      }
    } else {
      emergeCaptured.current = false
      const s = states[0]
      const y = THREE.MathUtils.clamp(s.height + Math.sin(t * 0.7) * 0.06, -0.6, 0.2)
      const r = Math.min(0.45, s.radius)
      flake.position.set(Math.cos(s.angle + 1.2) * r, y, Math.sin(s.angle + 1.2) * r)
      flake.scale.setScalar(0.3)
      if (specialMaterial.current) specialMaterial.current.emissiveIntensity = 0.9 + e * 1.4 + Math.sin(t * 2) * 0.15
      if (specialGlow.current) {
        const glow = specialGlow.current.material as THREE.SpriteMaterial
        glow.opacity = 0.25 + e * 0.35
        specialGlow.current.scale.setScalar(0.9)
      }
    }
  })

  const transmissive = quality !== 'low'

  return (
    <group position={at}>
      <group ref={bowl}>
        <mesh geometry={bowlGeometry} renderOrder={4}>
          {transmissive ? (
            <MeshTransmissionMaterial
              samples={quality === 'high' ? 6 : 4}
              // The bowl fills most of the screen in the chamber close-up, so a fixed small
              // buffer gets stretched into visible pixels; undefined renders at canvas size × DPR.
              resolution={quality === 'high' ? undefined : 1024}
              transmission={1}
              thickness={0.22}
              roughness={0.035}
              ior={1.28}
              chromaticAberration={0.02}
              anisotropicBlur={0.04}
              distortion={0.03}
              distortionScale={0.3}
              temporalDistortion={0.02}
              clearcoat={1}
              clearcoatRoughness={0.05}
              color="#F6FBF8"
              attenuationColor="#FFF4E0"
              attenuationDistance={3.5}
              envMapIntensity={1.4}
              backside={false}
            />
          ) : (
            <meshPhysicalMaterial
              color="#EEF6F2"
              transparent
              opacity={0.2}
              roughness={0.05}
              clearcoat={1}
              envMapIntensity={1.6}
              depthWrite={false}
            />
          )}
        </mesh>
        <mesh geometry={rimGeometry} material={frost} renderOrder={6} />

        <mesh material={materials.gold} position={[0, BOWL_OPENING_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.cos(OPENING_ANGLE) * BOWL_RADIUS, 0.032, 14, 72]} />
        </mesh>

        <group position={[0, BOWL_OPENING_Y - 0.16, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.6]}>
            <torusGeometry args={[Math.cos(OPENING_ANGLE) * BOWL_RADIUS + 0.1, 0.035, 10, 72]} />
            <meshPhysicalMaterial color={palette.red} roughness={0.75} sheen={1} sheenColor="#E7766A" sheenRoughness={0.45} />
          </mesh>
          <RibbonBow position={[0, 0.02, Math.cos(OPENING_ANGLE) * BOWL_RADIUS + 0.12]} />
          <group ref={tag} position={[0.1, -0.02, Math.cos(OPENING_ANGLE) * BOWL_RADIUS + 0.16]}>
            <mesh material={materials.goldSoft} position={[0, -0.12, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.24, 4]} />
            </mesh>
            <mesh position={[0, -0.32, 0.01]} rotation={[0, 0, 0.12]}>
              <boxGeometry args={[0.15, 0.2, 0.012]} />
              <meshStandardMaterial color={palette.ivory} roughness={0.8} />
            </mesh>
          </group>
        </group>

        <instancedMesh ref={flakes} args={[flakeGeometry, flakeMaterial, FLAKES]} />
      </group>

      <group ref={special}>
        <mesh geometry={flakeGeometry}>
          <meshStandardMaterial
            ref={specialMaterial}
            color="#FFF8EA"
            emissive="#F1C47E"
            emissiveIntensity={1}
            roughness={0.3}
            metalness={0.2}
          />
        </mesh>
        <sprite ref={specialGlow} scale={0.9}>
          <spriteMaterial
            color="#FFE2A8"
            transparent
            opacity={0.3}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
            map={getSharedTextures().glow}
          />
        </sprite>
      </group>

      <Glow position={[0, 0, -0.4]} scale={4.2} opacity={0.16} color="#FFD8A0" />
    </group>
  )
}

function RibbonBow({ position }: { position: [number, number, number] }) {
  const velvet = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: palette.red,
        roughness: 0.78,
        sheen: 1,
        sheenColor: new THREE.Color('#E7766A'),
        sheenRoughness: 0.45,
      }),
    [],
  )
  return (
    <group position={position}>
      <mesh material={velvet} position={[-0.12, 0.03, 0]} rotation={[0, 0.3, 0.5]} scale={[1, 0.62, 0.5]}>
        <torusGeometry args={[0.1, 0.034, 10, 24]} />
      </mesh>
      <mesh material={velvet} position={[0.12, 0.03, 0]} rotation={[0, -0.3, -0.5]} scale={[1, 0.62, 0.5]}>
        <torusGeometry args={[0.1, 0.034, 10, 24]} />
      </mesh>
      <mesh material={velvet} position={[-0.06, -0.12, 0.01]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.05, 0.22, 0.015]} />
      </mesh>
      <mesh material={velvet} position={[0.06, -0.12, 0.01]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.05, 0.22, 0.015]} />
      </mesh>
      <mesh material={velvet}>
        <sphereGeometry args={[0.045, 14, 12]} />
      </mesh>
    </group>
  )
}
