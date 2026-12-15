import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getSharedTextures } from './geometry'
import { createRandom } from '../../lib/random'
import { useExperience } from '../../state/experience'

const BOX = new THREE.Vector3(36, 18, 32)
const center = new THREE.Vector3()
const forward = new THREE.Vector3()

/**
 * Soft 3D snowfall that follows the camera through every scene. It drifts with
 * a gentle wind that leans towards the pointer.
 */
export function SnowParticles({ count = 1600 }: { count?: number }) {
  const points = useRef<THREE.Points>(null)
  const wind = useRef(0)

  const geometry = useMemo(() => {
    const random = createRandom('snowfall')
    const base = new Float32Array(count * 3)
    const speed = new Float32Array(count)
    const size = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      base[i * 3] = random()
      base[i * 3 + 1] = random()
      base[i * 3 + 2] = random()
      speed[i] = 0.35 + random() * 0.55
      size[i] = 0.03 + Math.pow(random(), 2.6) * 0.06
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(base, 3))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    return g
  }, [count])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uBox: { value: BOX.clone() },
          uCenter: { value: new THREE.Vector3() },
          uWind: { value: 0 },
          uScale: { value: 800 },
          uOpacity: { value: 0 },
          uMap: { value: getSharedTextures().flake },
        },
        vertexShader: /* glsl */ `
          attribute float aSpeed;
          attribute float aSize;
          uniform float uTime;
          uniform vec3 uBox;
          uniform vec3 uCenter;
          uniform float uWind;
          uniform float uScale;
          varying float vFade;
          void main() {
            vec3 p = position * uBox;
            p.y = mod(p.y - uTime * aSpeed, uBox.y);
            float fall = 1.0 - p.y / uBox.y;
            p.x += sin(uTime * 0.6 + position.z * 40.0) * 0.35 + uWind * fall * 3.0;
            p.z += cos(uTime * 0.45 + position.x * 30.0) * 0.25;
            p.x = mod(p.x, uBox.x);
            p = p - uBox * 0.5 + uCenter;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float depth = -mv.z;
            gl_PointSize = aSize * uScale / depth;
            vFade = smoothstep(2.5, 7.0, depth) * (1.0 - smoothstep(30.0, 46.0, depth));
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform float uOpacity;
          varying float vFade;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            gl_FragColor = vec4(vec3(1.0, 0.99, 0.96), tex.a * vFade * uOpacity * 0.85);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )

  useFrame((state, delta) => {
    const target = points.current?.material as THREE.ShaderMaterial | undefined
    if (!target) return
    const camera = state.camera as THREE.PerspectiveCamera
    const reduced = useExperience.getState().reducedMotion
    const t = state.clock.elapsedTime

    camera.getWorldDirection(forward)
    center.copy(camera.position).addScaledVector(forward, 16)
    center.y += 2

    wind.current = THREE.MathUtils.damp(wind.current, state.pointer.x * 0.9, 1.2, delta)

    target.uniforms.uTime.value = reduced ? t * 0.35 : t
    target.uniforms.uCenter.value.copy(center)
    target.uniforms.uWind.value = wind.current
    target.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(t, 0.3, 1.6)
    target.uniforms.uScale.value =
      (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />
}
