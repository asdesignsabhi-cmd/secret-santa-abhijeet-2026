import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getSharedTextures } from './geometry'

const PUFFS = 9

const smokeUniforms = {
  uTime: { value: 0 },
  uMap: { value: null as THREE.Texture | null },
  uScale: { value: 520 },
}

let smokeMaterial: THREE.ShaderMaterial | null = null

function getSmokeMaterial(): THREE.ShaderMaterial {
  if (!smokeMaterial) {
    smokeUniforms.uMap.value = getSharedTextures().smoke
    smokeMaterial = new THREE.ShaderMaterial({
      uniforms: smokeUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        void main() {
          float life = fract(uTime * 0.085 + aSeed);
          vec3 p = position;
          p.y += life * 1.9;
          p.x += life * 0.55 + sin(uTime * 0.6 + aSeed * 12.0) * 0.08 * life;
          p.z += sin(uTime * 0.4 + aSeed * 7.0) * 0.06 * life;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float size = mix(0.16, 0.85, life);
          gl_PointSize = size * uScale / -mv.z;
          vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.45, 1.0, life)) * 0.5;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
          #include <colorspace_fragment>
        }
      `,
    })
  }
  return smokeMaterial
}

/** Soft puffs drifting from a chimney — fully animated on the GPU. */
export function ChimneySmoke({ position }: { position: [number, number, number] }) {
  const material = getSmokeMaterial()
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const seed = Math.abs(Math.sin(position[0] * 91.7 + position[2] * 47.3))
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(PUFFS * 3), 3))
    g.setAttribute(
      'aSeed',
      new THREE.Float32BufferAttribute(
        Float32Array.from({ length: PUFFS }, (_, i) => (i / PUFFS + seed) % 1),
        1,
      ),
    )
    return g
  }, [position])

  useFrame((state) => {
    const camera = state.camera as THREE.PerspectiveCamera
    smokeUniforms.uTime.value = state.clock.elapsedTime
    smokeUniforms.uScale.value =
      (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
  })

  return <points geometry={geometry} material={material} position={position} frustumCulled={false} />
}
