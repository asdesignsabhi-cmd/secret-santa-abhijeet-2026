import { useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { GoldenStars } from './GoldenStars'
import { getSharedTextures } from './geometry'
import { HighlightContext } from './destinationHighlight'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'
import { destinationById } from '../../config/destinations'
import type { DestinationId } from '../../types'

interface DestinationProps {
  id: DestinationId
  position: [number, number, number]
  rotation?: number
  /** Radius of the glowing ring and sparkle column. */
  radius?: number
  height?: number
  children: ReactNode
}

/** Makes a landmark hoverable/clickable and lights it up when its card is hovered. */
export function Destination({ id, position, rotation = 0, radius = 1.6, height = 3.6, children }: DestinationProps) {
  const lift = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const highlight = useRef(0)

  useFrame((_, delta) => {
    const { hoveredDestination } = useExperience.getState()
    highlight.current = THREE.MathUtils.damp(highlight.current, hoveredDestination === id ? 1 : 0, 5, delta)
    const h = highlight.current
    if (lift.current) {
      lift.current.position.y = h * 0.14
      lift.current.scale.setScalar(1 + h * 0.03)
    }
    if (ring.current) {
      const material = ring.current.material as THREE.MeshBasicMaterial
      material.opacity = h * 0.75
      ring.current.scale.setScalar(1 + h * 0.08)
    }
  })

  const isInteractive = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    const { stage } = useExperience.getState()
    const target = event.nativeEvent.target as Element | null
    const overControl = Boolean(target?.closest?.('button, a, input, [role="dialog"], [role="listbox"]'))
    return !overControl && (stage === 'village' || stage === 'landing')
  }

  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      if (!isInteractive(event)) return
      event.stopPropagation()
      useExperience.getState().setHoveredDestination(id)
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      if (useExperience.getState().hoveredDestination === id) {
        useExperience.getState().setHoveredDestination(null)
      }
      document.body.style.cursor = ''
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      if (!isInteractive(event)) return
      event.stopPropagation()
      document.body.style.cursor = ''
      navigate(destinationById[id].stage)
    },
  }

  const sparkleBounds = useMemo<[[number, number], [number, number], [number, number]]>(
    () => [
      [-radius, radius],
      [0.4, height + 1.2],
      [-radius, radius],
    ],
    [radius, height],
  )

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group ref={lift} {...handlers}>
        <HighlightContext.Provider value={highlight}>{children}</HighlightContext.Provider>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} renderOrder={3}>
        <planeGeometry args={[radius * 2.8, radius * 2.8]} />
        <meshBasicMaterial
          map={getSharedTextures().pool}
          color="#FFD08A"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <GoldenStars count={26} bounds={sparkleBounds} size={0.3} seed={`beacon-${id}`} intensity={highlight} />
    </group>
  )
}
