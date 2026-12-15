import * as THREE from 'three'
import { getSharedTextures } from './geometry'

interface GlowProps {
  position: [number, number, number]
  scale?: number
  color?: string
  opacity?: number
}

/** Additive halo that always faces the camera. */
export function Glow({ position, scale = 1, color = '#FFD39A', opacity = 0.75 }: GlowProps) {
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={getSharedTextures().glow}
        color={color}
        opacity={opacity}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        fog={false}
      />
    </sprite>
  )
}

/** A warm puddle of light on the snow. */
export function LightPool({ position, size = 2.4, opacity = 0.32, color = '#FFB070' }: GlowProps & { size?: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial
        map={getSharedTextures().pool}
        color={color}
        opacity={opacity}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={-4}
      />
    </mesh>
  )
}
