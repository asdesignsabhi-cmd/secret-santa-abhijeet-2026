import { useMemo } from 'react'
import * as THREE from 'three'
import { palette } from './palette'
import { terrainHeight } from './terrain'

/** Rolling snow drifts that the village sits on; vertex-tinted for soft depth. */
export function SnowTerrain() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(96, 84, 192, 150)
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0, -2)
    const positions = g.attributes.position
    const colors = new Float32Array(positions.count * 3)
    const snow = new THREE.Color(palette.snow)
    const shade = new THREE.Color('#D5DEDA')
    const warm = new THREE.Color('#F6E7D2')
    const tint = new THREE.Color()

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      const y = terrainHeight(x, z)
      positions.setY(i, y)
      const nearVillage = Math.exp(-((x * x) / 80 + ((z + 2) * (z + 2)) / 30))
      tint.copy(snow).lerp(shade, Math.min(1, Math.max(0, -y * 0.6 + 0.15)))
      tint.lerp(warm, nearVillage * 0.45)
      colors.set([tint.r, tint.g, tint.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.96} color="#ffffff" />
    </mesh>
  )
}
