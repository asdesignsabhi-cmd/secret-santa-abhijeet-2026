import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { cameraPoses, introPose } from './cameraPoses'
import type { CameraPose } from './cameraPoses'
import { setForStage, useExperience } from '../../state/experience'
import { worldSignals } from './worldSignals'
import type { StageId } from '../../types'

const desired = new THREE.Vector3()
const look = new THREE.Vector3()
const forward = new THREE.Vector3()

/**
 * Glides the camera between the stops of the journey, with a gentle
 * parallax that follows the pointer and a slow idle breath.
 */
export function CameraRig() {
  const lookTarget = useRef(new THREE.Vector3())
  const started = useRef(false)
  const lastSet = useRef<string | null>(null)
  const lastPoseStage = useRef<StageId>('landing')

  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera
    const { stage, layout, reducedMotion, activeSet } = useExperience.getState()
    const t = state.clock.elapsedTime

    const stageMatchesSet = setForStage(stage) === activeSet
    if (stageMatchesSet) lastPoseStage.current = stage
    const pose: CameraPose = cameraPoses[lastPoseStage.current][layout]

    if (!started.current || lastSet.current !== activeSet) {
      const from = !started.current && stage === 'landing' && !reducedMotion ? introPose[layout] : pose
      camera.position.set(...from.position)
      lookTarget.current.set(...from.target)
      camera.fov = from.fov
      camera.updateProjectionMatrix()
      started.current = true
      lastSet.current = activeSet
    }

    desired.set(...pose.position)
    look.set(...pose.target)

    if (pose.fitWidth) {
      const distance = desired.distanceTo(look)
      const halfFov = Math.atan(Math.tan(THREE.MathUtils.degToRad(pose.fov) / 2) * state.size.width / state.size.height)
      const needed = pose.fitWidth / Math.tan(halfFov)
      if (needed > distance) desired.sub(look).multiplyScalar(needed / distance).add(look)
    }

    if (!stageMatchesSet) {
      // Leaving for another set: lean in towards where we're heading.
      forward.subVectors(look, desired).normalize()
      desired.addScaledVector(forward, 2.4)
    }

    if (stage === 'chamber' && worldSignals.push > 0.001) {
      forward.subVectors(look, desired).normalize()
      desired.addScaledVector(forward, worldSignals.push * 1.15)
      if (!reducedMotion) {
        desired.x += Math.sin(t * 37) * 0.012 * worldSignals.energy
        desired.y += Math.cos(t * 41) * 0.01 * worldSignals.energy
      }
    }

    if (!reducedMotion) {
      const parallax = layout === 'wide' ? 1 : 0.4
      desired.x += state.pointer.x * 0.55 * parallax + Math.sin(t * 0.13) * 0.12
      desired.y += state.pointer.y * 0.3 * parallax + Math.sin(t * 0.17) * 0.06
    }

    const smooth = reducedMotion ? 0.05 : t < 4 && stage === 'landing' ? 1.05 : 0.9
    easing.damp3(camera.position, desired, smooth, delta)
    easing.damp3(lookTarget.current, look, smooth, delta)
    camera.lookAt(lookTarget.current)

    if (Math.abs(camera.fov - pose.fov) > 0.01) {
      camera.fov = THREE.MathUtils.damp(camera.fov, pose.fov, 2.5, delta)
      camera.updateProjectionMatrix()
    }
  })

  return null
}
