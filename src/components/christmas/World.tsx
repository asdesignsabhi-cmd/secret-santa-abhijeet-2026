import { Suspense, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, Sparkles } from '@react-three/drei'
import { Bloom, EffectComposer, TiltShift2, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import type { BloomEffect } from 'postprocessing'
import * as THREE from 'three'
import { CameraRig } from './CameraRig'
import { ChristmasVillage } from './ChristmasVillage'
import { FloatingOrnaments } from './FloatingOrnaments'
import { GoldenStars } from './GoldenStars'
import { Sky, SKY_HORIZON } from './Sky'
import { SnowParticles } from './SnowParticles'
import { SnowTerrain } from './SnowTerrain'
import { SkyLanterns } from './SkyLanterns'
import { ChamberSet } from './sets/ChamberSet'
import { WorkshopSet } from './sets/WorkshopSet'
import { worldSignals } from './worldSignals'
import { useExperience } from '../../state/experience'
import type { WorldSet } from '../../state/experience'

const fogBySet: Record<WorldSet, { color: string; near: number; far: number }> = {
  village: { color: SKY_HORIZON, near: 24, far: 64 },
  chamber: { color: '#0B211C', near: 7, far: 22 },
  workshop: { color: '#1A130D', near: 9, far: 26 },
}

function Atmosphere() {
  const fog = useRef<THREE.Fog>(null)
  const background = useRef<THREE.Color>(null)

  useFrame((state, delta) => {
    const current = fog.current
    if (!current) return
    const { activeSet, reducedMotion } = useExperience.getState()
    const target = fogBySet[activeSet]
    const t = state.clock.elapsedTime
    const intro = activeSet === 'village' && !reducedMotion ? THREE.MathUtils.smoothstep(t, 0.2, 2.6) : 1
    current.color.set(target.color)
    background.current?.set(target.color)
    current.near = THREE.MathUtils.damp(current.near, target.near * intro, 4, delta)
    current.far = THREE.MathUtils.damp(current.far, Math.max(target.near + 1, target.far * intro), 4, delta)
  })

  return (
    <>
      <color ref={background} attach="background" args={[fogBySet.village.color]} />
      <fog ref={fog} attach="fog" args={[fogBySet.village.color, 1, 4]} />
    </>
  )
}

function VillageLighting() {
  const quality = useExperience((state) => state.quality)
  const shadowSize = quality === 'high' ? 2048 : 1024
  return (
    <>
      <hemisphereLight args={['#B4C8CC', '#24342B', 0.9]} />
      <directionalLight
        position={[-14, 20, 12]}
        intensity={1.4}
        color="#DCE7EE"
        castShadow={quality !== 'low'}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={5}
      />
      <directionalLight position={[12, 6, 18]} intensity={0.55} color="#F4C690" />
    </>
  )
}

function StudioEnvironment() {
  return (
    <Environment resolution={128} frames={1} environmentIntensity={0.55}>
      <Lightformer form="rect" intensity={2.2} color="#FFE2B8" position={[0, 5, 6]} scale={[10, 4, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#CFE3EA" position={[-8, 3, -2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
      <Lightformer form="ring" intensity={1.6} color="#F5D8A4" position={[6, 4, -4]} scale={3} />
      <Lightformer form="rect" intensity={0.6} color="#2E5A47" position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
    </Environment>
  )
}

function Effects() {
  const quality = useExperience((state) => state.quality)
  const bloom = useRef<BloomEffect>(null)

  useFrame(() => {
    if (bloom.current) bloom.current.intensity = 1.05 + worldSignals.energy * 1.1
  })

  if (quality === 'low') return null
  return (
    <EffectComposer multisampling={quality === 'high' ? 4 : 0} enableNormalPass={false}>
      <Bloom ref={bloom} mipmapBlur intensity={1.05} luminanceThreshold={0.68} luminanceSmoothing={0.4} radius={0.85} />
      {quality === 'high' ? <TiltShift2 blur={0.07} taper={0.62} /> : <></>}
      <Vignette offset={0.28} darkness={0.62} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  )
}

function DreamMotes() {
  const quality = useExperience((state) => state.quality)
  const reducedMotion = useExperience((state) => state.reducedMotion)
  const count = quality === 'high' ? 90 : quality === 'medium' ? 60 : 30
  return (
    <>
      <Sparkles count={count} scale={[44, 14, 26]} position={[0, 7, -2]} size={9} speed={reducedMotion ? 0 : 0.18} noise={0.8} opacity={0.55} color="#FFE2B0" />
      <Sparkles count={Math.round(count / 2)} scale={[40, 10, 22]} position={[0, 9, -6]} size={6} speed={reducedMotion ? 0 : 0.12} noise={1.2} opacity={0.4} color="#BFE8F0" />
    </>
  )
}

function ReadySignal() {
  const sent = useRef(false)
  useFrame(() => {
    if (sent.current) return
    sent.current = true
    useExperience.setState({ worldReady: true })
  })
  return null
}

function Scene() {
  const activeSet = useExperience((state) => state.activeSet)
  const quality = useExperience((state) => state.quality)
  return (
    <>
      <Atmosphere />
      <Sky />
      <StudioEnvironment />
      <CameraRig />

      <group visible={activeSet === 'village'}>
        <VillageLighting />
        <SnowTerrain />
        <ChristmasVillage />
        <FloatingOrnaments />
        <GoldenStars />
        <SkyLanterns />
        <DreamMotes />
      </group>

      <ChamberSet visible={activeSet === 'chamber'} />
      <WorkshopSet visible={activeSet === 'workshop'} />

      <SnowParticles count={quality === 'high' ? 1800 : quality === 'medium' ? 1200 : 700} />
      <Effects />
      <ReadySignal />
    </>
  )
}

/** The persistent miniature world that sits behind every scene. */
export default function World() {
  const quality = useExperience((state) => state.quality)
  const setQuality = (next: 'high' | 'medium' | 'low') => useExperience.setState({ quality: next })

  return (
    <Canvas
      className="!fixed inset-0"
      style={{ position: 'fixed', inset: 0 }}
      aria-hidden="true"
      dpr={quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [1, 1.25]}
      shadows={quality === 'low' ? false : 'percentage'}
      gl={{
        antialias: quality !== 'high',
        powerPreference: 'high-performance',
        toneMapping: THREE.NeutralToneMapping,
        stencil: false,
      }}
      camera={{ fov: 30, near: 0.1, far: 400, position: [0, 11, 36] }}
      eventSource={document.getElementById('root') ?? undefined}
      eventPrefix="client"
    >
      <PerformanceMonitor
        onDecline={() => setQuality(quality === 'high' ? 'medium' : 'low')}
        flipflops={2}
      />
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  )
}
