import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { palette } from './palette'

export interface PineSpec {
  x: number
  z: number
  y?: number
  scale: number
  rotation?: number
  /** 0 = deep pine, 1 = lighter sage-pine. */
  tint?: number
}

const TIERS = 4
const tierGeometry = new THREE.ConeGeometry(1, 1, 14, 1)
const snowGeometry = new THREE.ConeGeometry(1, 1, 14, 1)
const trunkGeometry = new THREE.CylinderGeometry(0.07, 0.1, 1, 8)

const deep = new THREE.Color(palette.pineDark)
const light = new THREE.Color(palette.pineLight)

/** A whole forest of snow-dusted pines in three draw calls. */
export function PineForest({ trees, castShadow = true }: { trees: PineSpec[]; castShadow?: boolean }) {
  const tiers = useRef<THREE.InstancedMesh>(null)
  const snow = useRef<THREE.InstancedMesh>(null)
  const trunks = useRef<THREE.InstancedMesh>(null)

  const materials = useMemo(
    () => ({
      tier: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }),
      snow: new THREE.MeshStandardMaterial({ color: palette.snow, roughness: 0.95 }),
      trunk: new THREE.MeshStandardMaterial({ color: palette.woodDark, roughness: 0.9 }),
    }),
    [],
  )

  useLayoutEffect(() => {
    const tierMesh = tiers.current
    const snowMesh = snow.current
    const trunkMesh = trunks.current
    if (!tierMesh || !snowMesh || !trunkMesh) return

    const matrix = new THREE.Matrix4()
    const quaternion = new THREE.Quaternion()
    const position = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const color = new THREE.Color()

    trees.forEach((tree, treeIndex) => {
      const s = tree.scale
      const baseY = tree.y ?? 0
      quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), tree.rotation ?? treeIndex * 1.7)

      position.set(tree.x, baseY + 0.2 * s, tree.z)
      scale.set(s, 0.45 * s, s)
      trunkMesh.setMatrixAt(treeIndex, matrix.compose(position, quaternion, scale))

      color.copy(deep).lerp(light, tree.tint ?? 0.3)

      for (let tier = 0; tier < TIERS; tier++) {
        const radius = s * (0.92 - tier * 0.19)
        const height = s * (1.0 - tier * 0.12)
        const base = baseY + s * (0.32 + tier * 0.46)
        const index = treeIndex * TIERS + tier

        position.set(tree.x, base + height / 2, tree.z)
        scale.set(radius, height, radius)
        tierMesh.setMatrixAt(index, matrix.compose(position, quaternion, scale))
        tierMesh.setColorAt(index, color)

        const snowHeight = height * 0.6
        position.set(tree.x, base + height + 0.015 * s - snowHeight / 2, tree.z)
        scale.set(radius * 0.7, snowHeight, radius * 0.7)
        snowMesh.setMatrixAt(index, matrix.compose(position, quaternion, scale))
      }
    })

    for (const mesh of [tierMesh, snowMesh, trunkMesh]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    if (tierMesh.instanceColor) tierMesh.instanceColor.needsUpdate = true
  }, [trees])

  const count = trees.length
  return (
    <group>
      <instancedMesh
        ref={tiers}
        args={[tierGeometry, materials.tier, count * TIERS]}
        castShadow={castShadow}
        receiveShadow
      />
      <instancedMesh ref={snow} args={[snowGeometry, materials.snow, count * TIERS]} receiveShadow />
      <instancedMesh ref={trunks} args={[trunkGeometry, materials.trunk, count]} castShadow={castShadow} />
    </group>
  )
}
