import { useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getSharedTextures } from './geometry'
import { createRandom, randomRange } from '../../lib/random'

interface GoldenStarsProps {
  count?: number
  /** Box the stars are scattered in: [minX, maxX], [minY, maxY], [minZ, maxZ]. */
  bounds?: [[number, number], [number, number], [number, number]]
  size?: number
  seed?: string
  intensity?: RefObject<number>
}

/** Tiny four-point golden stars that twinkle in the sky. */
export function GoldenStars({
  count = 42,
  bounds = [
    [-18, 18],
    [4.5, 13],
    [-14, 4],
  ],
  size = 0.42,
  seed = 'golden-stars',
  intensity,
}: GoldenStarsProps) {
  const points = useRef<THREE.Points>(null)

  const geometry = useMemo(() => {
    const random = createRandom(seed)
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const sizes = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = randomRange(random, bounds[0][0], bounds[0][1])
      positions[i * 3 + 1] = randomRange(random, bounds[1][0], bounds[1][1])
      positions[i * 3 + 2] = randomRange(random, bounds[2][0], bounds[2][1])
      seeds[i] = random()
      sizes[i] = size * randomRange(random, 0.45, 1.25)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    return g
  }, [count, bounds, size, seed])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 800 },
          uIntensity: { value: 1 },
          uMap: { value: getSharedTextures().sparkle },
          uColor: { value: new THREE.Color('#F3D9A4') },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          attribute float aSize;
          uniform float uTime;
          uniform float uScale;
          varying float vTwinkle;
          varying float vAngle;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            vTwinkle = 0.5 + 0.5 * sin(uTime * (0.8 + aSeed * 1.6) + aSeed * 31.0);
            vAngle = uTime * (aSeed - 0.5) * 0.6 + aSeed * 6.28;
            gl_PointSize = aSize * (0.55 + 0.45 * vTwinkle) * uScale / -mv.z;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform vec3 uColor;
          uniform float uIntensity;
          varying float vTwinkle;
          varying float vAngle;
          void main() {
            vec2 uv = gl_PointCoord - 0.5;
            float c = cos(vAngle);
            float s = sin(vAngle);
            uv = mat2(c, -s, s, c) * uv + 0.5;
            vec4 tex = texture2D(uMap, uv);
            float alpha = tex.a * (0.25 + 0.75 * vTwinkle) * uIntensity;
            gl_FragColor = vec4(uColor * tex.rgb * 1.6, alpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )

  useFrame((state) => {
    const target = points.current?.material as THREE.ShaderMaterial | undefined
    if (!target) return
    const camera = state.camera as THREE.PerspectiveCamera
    target.uniforms.uTime.value = state.clock.elapsedTime
    target.uniforms.uScale.value =
      (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
    const fadeIn = THREE.MathUtils.smoothstep(state.clock.elapsedTime, 0.6, 2.2)
    target.uniforms.uIntensity.value = fadeIn * (intensity?.current ?? 1)
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />
}
