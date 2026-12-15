import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const SKY_HORIZON = '#081231'
const SKY_ZENITH = '#01030D'
const SKY_GLOW = '#142658'
const AURORA_A = '#6FE0C0'
const AURORA_B = '#A98FE0'

/** A deep midnight-blue dome: aurora, a faint galaxy band, shimmering stars and the odd shooting star. */
export function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uHorizon: { value: new THREE.Color(SKY_HORIZON) },
          uZenith: { value: new THREE.Color(SKY_ZENITH) },
          uGlow: { value: new THREE.Color(SKY_GLOW) },
          uAuroraA: { value: new THREE.Color(AURORA_A) },
          uAuroraB: { value: new THREE.Color(AURORA_B) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uHorizon;
          uniform vec3 uZenith;
          uniform vec3 uGlow;
          uniform vec3 uAuroraA;
          uniform vec3 uAuroraB;
          varying vec3 vDir;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }

          float fbm(vec2 p) {
            float sum = 0.0;
            float amp = 0.5;
            for (int i = 0; i < 5; i++) {
              sum += noise(p) * amp;
              p = p * 2.03 + vec2(1.7, 9.2);
              amp *= 0.5;
            }
            return sum;
          }

          /** A star field on an (azimuth, elevation) grid: density 0..1, size in cells. */
          float stars(vec2 sky, float scale, float density, float size, float speed, out float seed) {
            vec2 grid = sky * scale;
            vec2 cell = floor(grid);
            seed = hash(cell);
            float d = length(fract(grid) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6);
            float twinkle = 0.45 + 0.55 * sin(uTime * speed * (0.6 + seed * 1.8) + seed * 40.0);
            return step(1.0 - density, seed) * smoothstep(size, 0.0, d) * twinkle;
          }

          /** One shooting star every \`period\` seconds, streaking down across the view. */
          float shootingStar(vec2 sky, float period, float salt) {
            float slot = floor(uTime / period);
            float age = uTime - slot * period;
            float life = 1.1;
            if (age > life) return 0.0;
            float r1 = hash(vec2(slot, salt));
            float r2 = hash(vec2(salt, slot + 4.3));
            vec2 start = vec2(-1.5708 + (r1 - 0.5) * 0.8, 0.2 + r2 * 0.14);
            vec2 heading = normalize(vec2(r1 > 0.5 ? -1.0 : 1.0, -0.42));
            vec2 head = start + heading * age * 0.42;
            vec2 rel = sky - head;
            float along = dot(rel, -heading);
            float across = length(rel + heading * along);
            float tail = 0.11;
            float streak = step(0.0, along) * smoothstep(tail, 0.0, along) * smoothstep(0.0016, 0.0, across);
            float spark = smoothstep(0.004, 0.0, length(rel));
            float fade = smoothstep(0.0, 0.15, age) * smoothstep(life, life * 0.55, age);
            return (streak + spark) * fade;
          }

          void main() {
            vec3 dir = normalize(vDir);
            float h = clamp(dir.y, -0.2, 1.0);
            vec3 color = mix(uHorizon, uZenith, smoothstep(-0.04, 0.32, h));

            float glow = exp(-pow(dir.x * 1.6, 2.0)) * exp(-pow(max(h, 0.0) * 5.0, 2.0)) * smoothstep(0.2, -0.6, dir.z);
            color += uGlow * glow * 0.55;

            // Soft aurora curtains drifting slowly across the upper sky.
            float az = atan(dir.z, dir.x);
            float t = uTime * 0.035;
            float curtainA = sin(az * 3.0 + t * 2.0 + sin(az * 7.0 - t * 3.0) * 0.6);
            float curtainB = sin(az * 5.0 - t * 1.6 + sin(az * 2.0 + t) * 0.9);
            float bandA = exp(-pow((h - (0.13 + 0.035 * curtainA)) * 11.0, 2.0));
            float bandB = exp(-pow((h - (0.21 + 0.03 * curtainB)) * 14.0, 2.0));
            float shimmer = 0.7 + 0.3 * sin(az * 40.0 + uTime * 0.4 + curtainA * 3.0);
            float facing = smoothstep(0.5, -0.4, dir.z);
            color += uAuroraA * bandA * (0.55 + 0.45 * curtainB) * shimmer * facing * 0.32;
            color += uAuroraB * bandB * (0.5 + 0.5 * curtainA) * facing * 0.22;

            vec2 sky = vec2(az, asin(clamp(dir.y, -1.0, 1.0)));
            float above = smoothstep(0.0, 0.16, h);

            // A faint galaxy band arching diagonally across the sky.
            vec3 bandNormal = normalize(cross(normalize(vec3(0.0, 0.14, -1.0)), normalize(vec3(1.0, 0.5, 0.0))));
            float bandDist = dot(dir, bandNormal);
            float clouds = fbm(sky * vec2(7.0, 9.0) + vec2(uTime * 0.004, 0.0));
            float dust = fbm(sky * vec2(18.0, 22.0) - 3.7);
            float galaxy = exp(-pow(bandDist * 7.5, 2.0)) * smoothstep(0.28, 0.72, clouds) * (1.0 - 0.6 * smoothstep(0.55, 0.8, dust));
            color += mix(vec3(0.32, 0.36, 0.85), vec3(0.72, 0.5, 0.88), dust) * galaxy * above * 0.95;
            color += vec3(0.85, 0.85, 1.0) * exp(-pow(bandDist * 14.0, 2.0)) * clouds * above * 0.16;

            float seed;
            float bright = stars(sky, 60.0, 0.035, 0.08, 1.0, seed);
            bright += stars(sky, 60.0, 0.035, 0.3, 1.0, seed) * 0.2;
            color += mix(vec3(1.0, 0.92, 0.78), vec3(0.78, 0.86, 1.0), seed) * bright * above * 0.65;

            // Tiny shimmering stars, denser inside the galaxy band.
            float density = 0.1 + 0.3 * exp(-pow(bandDist * 7.0, 2.0));
            float tiny = stars(sky, 190.0, density, 0.2, 3.2, seed);
            color += mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.95, 0.86), seed) * tiny * above * 1.1;

            float meteors = shootingStar(sky, 6.5, 1.3) + shootingStar(sky, 10.0, 7.9);
            color += vec3(1.0, 0.96, 0.88) * meteors * 1.6;

            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )

  const mesh = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (!mesh.current) return
    mesh.current.position.copy(state.camera.position)
    ;(mesh.current.material as THREE.ShaderMaterial).uniforms.uTime.value = state.clock.elapsedTime
  })

  return (
    <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[150, 48, 24]} />
    </mesh>
  )
}
