import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { ChristmasLights } from '../ChristmasLights'
import { Present } from '../ChristmasTree'
import { Glow } from '../Glow'
import { clay, materials } from '../materials'
import { palette } from '../palette'
import { createRandom, randomRange } from '../../../lib/random'

function createPlankTexture(seed: string, tones: string[], planks: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const context = canvas.getContext('2d')
  const random = createRandom(seed)
  if (context) {
    const width = canvas.width / planks
    for (let i = 0; i < planks; i++) {
      const x = i * width
      context.fillStyle = tones[Math.floor(random() * tones.length)]
      context.fillRect(x, 0, width, canvas.height)
      const shade = context.createLinearGradient(x, 0, x + width, 0)
      shade.addColorStop(0, 'rgba(0,0,0,0.18)')
      shade.addColorStop(0.15, 'rgba(255,255,255,0.04)')
      shade.addColorStop(0.85, 'rgba(0,0,0,0.04)')
      shade.addColorStop(1, 'rgba(0,0,0,0.22)')
      context.fillStyle = shade
      context.fillRect(x, 0, width, canvas.height)
      context.strokeStyle = 'rgba(40,22,10,0.22)'
      context.lineWidth = 1
      for (let g = 0; g < 7; g++) {
        const gx = x + randomRange(random, 6, width - 6)
        context.beginPath()
        for (let y = 0; y <= canvas.height; y += 16) {
          const wobble = Math.sin(y * 0.02 + g * 3 + i) * randomRange(random, 1, 3)
          if (y === 0) context.moveTo(gx + wobble, y)
          else context.lineTo(gx + wobble, y)
        }
        context.stroke()
      }
      context.fillStyle = 'rgba(25,14,6,0.55)'
      context.fillRect(x, 0, 2, canvas.height)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

const giftPalette: [string, string][] = [
  [palette.red, palette.goldLight],
  [palette.ivory, palette.red],
  [palette.pine, palette.goldLight],
  [palette.gold, palette.redDeep],
  [palette.terracotta, palette.ivory],
  [palette.redDeep, palette.ivory],
  [palette.cream, palette.pine],
]

interface ShelfGift {
  position: [number, number, number]
  size: [number, number, number]
  paper: string
  ribbon: string
  rotation: number
}

function Shelf({ x, side }: { x: number; side: 1 | -1 }) {
  const levels = [0.72, 1.82, 2.92, 4.02]
  const gifts = useMemo<ShelfGift[]>(() => {
    const random = createRandom(`shelf-${side}`)
    const list: ShelfGift[] = []
    levels.forEach((y) => {
      let cursor = -0.95
      while (cursor < 0.85) {
        const w = randomRange(random, 0.28, 0.5)
        const h = randomRange(random, 0.22, 0.52)
        const [paper, ribbon] = giftPalette[Math.floor(random() * giftPalette.length)]
        if (random() > 0.18) {
          list.push({
            position: [cursor + w / 2, y + h / 2 + 0.05, randomRange(random, -0.1, 0.12)],
            size: [w, h, randomRange(random, 0.28, 0.42)],
            paper,
            ribbon,
            rotation: randomRange(random, -0.25, 0.25),
          })
        }
        cursor += w + randomRange(random, 0.04, 0.12)
      }
    })
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [side])

  return (
    <group position={[x, 0, -1.4]} rotation={[0, -side * 0.32, 0]}>
      {[-1.12, 1.12].map((px) => (
        <mesh key={px} material={clay(palette.woodDark, { roughness: 0.7 })} position={[px, 2.45, -0.2]} castShadow>
          <boxGeometry args={[0.1, 4.9, 0.7]} />
        </mesh>
      ))}
      {levels.map((y) => (
        <group key={y}>
          <RoundedBox args={[2.36, 0.09, 0.72]} radius={0.02} smoothness={2} position={[0, y, -0.15]} material={clay(palette.wood, { roughness: 0.7 })} castShadow receiveShadow />
          <mesh material={materials.pine} position={[0, y - 0.07, 0.23]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 2.3, 8]} />
          </mesh>
        </group>
      ))}
      {gifts.map((gift, index) => (
        <Present key={index} {...gift} />
      ))}
      {[0.6, -0.5].map((px, i) => (
        <group key={px} position={[px, levels[i + 1] + 0.18, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh material={clay(i ? palette.red : palette.goldLight, { roughness: 0.5 })}>
            <cylinderGeometry args={[0.13, 0.13, 0.12, 20]} />
          </mesh>
          <mesh material={materials.woodDark}>
            <cylinderGeometry args={[0.05, 0.05, 0.14, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Wreath({ position }: { position: [number, number, number] }) {
  const berries = useMemo(() => Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2), [])
  return (
    <group position={position}>
      <mesh material={materials.pineDark} castShadow>
        <torusGeometry args={[0.85, 0.2, 14, 48]} />
      </mesh>
      <mesh material={materials.pine} rotation={[0, 0, 0.3]} scale={[1, 1, 0.8]}>
        <torusGeometry args={[0.85, 0.16, 10, 36]} />
      </mesh>
      {berries.map((angle, i) => (
        <mesh
          key={angle}
          material={i % 3 === 0 ? materials.gold : materials.red}
          position={[Math.cos(angle) * 0.85, Math.sin(angle) * 0.85, 0.2]}
        >
          <sphereGeometry args={[i % 3 === 0 ? 0.075 : 0.055, 12, 10]} />
        </mesh>
      ))}
      <group position={[0, -0.9, 0.22]}>
        {[-1, 1].map((side) => (
          <mesh key={side} material={materials.red} position={[side * 0.16, 0.04, 0]} rotation={[0, 0, side * -0.5]} scale={[1, 0.6, 0.5]}>
            <torusGeometry args={[0.15, 0.05, 10, 22]} />
          </mesh>
        ))}
        <mesh material={materials.red}>
          <sphereGeometry args={[0.07, 12, 10]} />
        </mesh>
      </group>
    </group>
  )
}

function PendantLamp({ x }: { x: number }) {
  return (
    <group position={[x, 5.4, -0.2]}>
      <mesh material={materials.iron} position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.8, 4]} />
      </mesh>
      <mesh material={clay(palette.forest700, { roughness: 0.5, metalness: 0.3 })} castShadow>
        <coneGeometry args={[0.42, 0.34, 28, 1, true]} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <meshStandardMaterial color="#FFE6BE" emissive="#F5C07A" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      <Glow position={[0, -0.2, 0]} scale={2.2} opacity={0.5} />
      <pointLight position={[0, -0.4, 0.3]} color="#FFC683" intensity={9} distance={8} decay={1.4} castShadow={false} />
    </group>
  )
}

const garland: [number, number, number][] = [
  [-6.5, 5.9, -2.6],
  [-2.2, 5.6, -2.7],
  [2.2, 5.6, -2.7],
  [6.5, 5.9, -2.6],
]

/** The warm, timber-lined gift workshop where wishlists are unwrapped. */
export function WorkshopSet({ visible }: { visible: boolean }) {
  const wall = useMemo(() => {
    const texture = createPlankTexture('workshop-wall', ['#6B4229', '#77492D', '#5E3A24', '#7E5134'], 10)
    texture.repeat.set(2.2, 1)
    return texture
  }, [])
  const floor = useMemo(() => {
    const texture = createPlankTexture('workshop-floor', ['#4A2E1C', '#553521', '#3F2717'], 8)
    texture.repeat.set(3, 3)
    texture.rotation = Math.PI / 2
    return texture
  }, [])

  const garlandCurve = useMemo(() => {
    const samples: THREE.Vector3[] = []
    for (let i = 0; i < garland.length - 1; i++) {
      const a = new THREE.Vector3(...garland[i])
      const b = new THREE.Vector3(...garland[i + 1])
      for (let s = i === 0 ? 0 : 1; s <= 12; s++) {
        const p = a.clone().lerp(b, s / 12)
        p.y -= Math.sin((Math.PI * s) / 12) * 0.55
        samples.push(p)
      }
    }
    return new THREE.CatmullRomCurve3(samples)
  }, [])

  return (
    <group visible={visible}>
      <hemisphereLight args={['#8A6E55', '#2A1A10', 0.7]} />
      <directionalLight position={[3, 6, 6]} intensity={0.8} color="#FFD7A8" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
      <pointLight position={[0, 2.4, 3]} color="#FFD29A" intensity={5} distance={10} decay={1.5} />

      <mesh position={[0, 3.2, -3]} receiveShadow>
        <planeGeometry args={[18, 9]} />
        <meshStandardMaterial map={wall} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial map={floor} roughness={0.8} />
      </mesh>
      <mesh material={clay(palette.woodDark)} position={[0, 0.12, -2.95]}>
        <boxGeometry args={[18, 0.24, 0.1]} />
      </mesh>

      <Shelf x={-3.75} side={-1} />
      <Shelf x={3.75} side={1} />
      <Wreath position={[0, 4.45, -2.85]} />
      <PendantLamp x={-2.1} />
      <PendantLamp x={2.1} />

      <mesh material={materials.pineDark}>
        <tubeGeometry args={[garlandCurve, 96, 0.12, 8, false]} />
      </mesh>
      <ChristmasLights points={garland} sag={0.55} bulbsPerSpan={14} bulbSize={0.055} />

      <group position={[0, 0, 1.2]}>
        <RoundedBox args={[7.4, 0.18, 1.6]} radius={0.04} smoothness={2} position={[0, 0.95, 0]} material={clay(palette.woodLight, { roughness: 0.65 })} castShadow receiveShadow />
        <Present position={[-2.6, 1.22, 0.1]} size={[0.5, 0.36, 0.44]} paper={palette.red} ribbon={palette.goldLight} rotation={0.3} />
        <Present position={[2.7, 1.18, -0.1]} size={[0.4, 0.28, 0.36]} paper={palette.ivory} ribbon={palette.red} rotation={-0.4} />
      </group>

      <Glow position={[0, 3, -2.7]} scale={7} opacity={0.12} color="#FFCF94" />
    </group>
  )
}
