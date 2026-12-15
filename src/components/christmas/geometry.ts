import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

interface PentagonOptions {
  /** Width of the gable profile. */
  span: number
  wallHeight: number
  roofHeight: number
  /** Extrusion length (along the ridge). */
  length: number
  bevel?: number
}

/**
 * A soft, bevelled house body: the gable profile (rectangle + triangle)
 * extruded along the ridge. Built with the ridge on Z and its base at y = 0.
 */
export function createHouseBodyGeometry({
  span,
  wallHeight,
  roofHeight,
  length,
  bevel = 0.05,
}: PentagonOptions): THREE.BufferGeometry {
  const half = span / 2 - bevel
  const shape = new THREE.Shape()
  shape.moveTo(-half, 0)
  shape.lineTo(half, 0)
  shape.lineTo(half, wallHeight - bevel * 2)
  shape.lineTo(0, wallHeight + roofHeight - bevel * 2)
  shape.lineTo(-half, wallHeight - bevel * 2)
  shape.closePath()

  const depth = Math.max(length - bevel * 2, 0.01)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 1,
  })
  geometry.translate(0, bevel, -depth / 2)
  return geometry
}

interface ChevronOptions {
  /** Half the span of the line the chevron rests on. */
  halfSpan: number
  baseY: number
  rise: number
  /** Extra length past the eaves, measured along the slope. */
  overhang: number
  thickness: number
  length: number
  bevel?: number
  bevelSegments?: number
}

/**
 * A V-shaped slab resting on a gable — used for roofs and their snow blankets.
 */
export function createChevronGeometry({
  halfSpan,
  baseY,
  rise,
  overhang,
  thickness,
  length,
  bevel = 0.03,
  bevelSegments = 2,
}: ChevronOptions): THREE.BufferGeometry {
  const slope = Math.hypot(halfSpan, rise)
  const along = new THREE.Vector2(halfSpan / slope, -rise / slope)
  const normal = new THREE.Vector2(rise / slope, halfSpan / slope)
  const apexLift = (thickness * slope) / halfSpan

  const eaveInner = new THREE.Vector2(halfSpan, baseY).addScaledVector(along, overhang)
  const eaveOuter = eaveInner.clone().addScaledVector(normal, thickness)
  const apexInner = new THREE.Vector2(0, baseY + rise)
  const apexOuter = new THREE.Vector2(0, baseY + rise + apexLift)

  const shape = new THREE.Shape()
  shape.moveTo(-eaveInner.x, eaveInner.y)
  shape.lineTo(apexInner.x, apexInner.y)
  shape.lineTo(eaveInner.x, eaveInner.y)
  shape.lineTo(eaveOuter.x, eaveOuter.y)
  shape.lineTo(apexOuter.x, apexOuter.y)
  shape.lineTo(-eaveOuter.x, eaveOuter.y)
  shape.closePath()

  const depth = Math.max(length - bevel * 2, 0.01)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments: 1,
  })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

/** Vertical thickness of a chevron measured at the ridge. */
export function chevronLift(halfSpan: number, rise: number, thickness: number): number {
  return (thickness * Math.hypot(halfSpan, rise)) / halfSpan
}

export function createStarShape(points = 5, outer = 1, inner = 0.45): THREE.Shape {
  const shape = new THREE.Shape()
  for (let i = 0; i <= points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  return shape
}

export function createStarGeometry(points = 5, outer = 1, inner = 0.45, depth = 0.25): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(createStarShape(points, outer, inner), {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.4,
    bevelSize: outer * 0.06,
    bevelSegments: 3,
  })
  geometry.center()
  return geometry
}

/**
 * The project's snowflake motif in 3D — same proportions as the SVG mark:
 * six arms, two pairs of V-branches, a diamond tip and a hexagonal heart.
 */
export function createSnowflakeGeometry(thickness = 0.07, depth = 0.035): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []

  const bar = (fromX: number, fromY: number, toX: number, toY: number, width = thickness) => {
    const length = Math.hypot(toX - fromX, toY - fromY)
    const box = new THREE.BoxGeometry(width, length + width * 0.6, depth)
    box.rotateZ(Math.atan2(toY - fromY, toX - fromX) - Math.PI / 2)
    box.translate((fromX + toX) / 2, (fromY + toY) / 2, 0)
    parts.push(box)
  }

  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * Math.PI * 2 + Math.PI / 2
    const dir = new THREE.Vector2(Math.cos(angle), Math.sin(angle))
    const at = (r: number) => dir.clone().multiplyScalar(r)

    bar(at(0.12).x, at(0.12).y, at(0.88).x, at(0.88).y)

    for (const [radius, length] of [
      [0.38, 0.25],
      [0.62, 0.18],
    ] as const) {
      const base = at(radius)
      for (const side of [-1, 1]) {
        const branch = dir.clone().rotateAround(new THREE.Vector2(), (side * Math.PI) / 4)
        bar(base.x, base.y, base.x + branch.x * length, base.y + branch.y * length, thickness * 0.85)
      }
    }

    const tip = at(0.93)
    const diamond = new THREE.BoxGeometry(0.11, 0.11, depth)
    diamond.rotateZ(angle + Math.PI / 4)
    diamond.translate(tip.x, tip.y, 0)
    parts.push(diamond)
  }

  const heart = new THREE.CylinderGeometry(0.16, 0.16, depth * 1.2, 6)
  heart.rotateX(Math.PI / 2)
  parts.push(heart)

  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged ?? new THREE.BufferGeometry()
}

type GradientStop = [offset: number, color: string]

/** A soft radial sprite texture (glows, light pools, smoke, bokeh). */
export function createRadialTexture(stops: GradientStop[], size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color))
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** A four-point twinkle with a soft halo. */
export function createSparkleTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const c = size / 2
    const halo = context.createRadialGradient(c, c, 0, c, c, c)
    halo.addColorStop(0, 'rgba(255, 246, 220, 0.9)')
    halo.addColorStop(0.18, 'rgba(240, 210, 150, 0.35)')
    halo.addColorStop(1, 'rgba(217, 183, 123, 0)')
    context.fillStyle = halo
    context.fillRect(0, 0, size, size)

    context.fillStyle = 'rgba(255, 250, 235, 1)'
    context.beginPath()
    const long = c * 0.95
    const narrow = c * 0.07
    context.moveTo(c, c - long)
    context.quadraticCurveTo(c + narrow, c - narrow, c + long, c)
    context.quadraticCurveTo(c + narrow, c + narrow, c, c + long)
    context.quadraticCurveTo(c - narrow, c + narrow, c - long, c)
    context.quadraticCurveTo(c - narrow, c - narrow, c, c - long)
    context.fill()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

let sharedTextures: {
  glow: THREE.CanvasTexture
  pool: THREE.CanvasTexture
  smoke: THREE.CanvasTexture
  sparkle: THREE.CanvasTexture
  flake: THREE.CanvasTexture
} | null = null

/** Lazily created, shared sprite textures. */
export function getSharedTextures() {
  if (!sharedTextures) {
    sharedTextures = {
      glow: createRadialTexture([
        [0, 'rgba(255, 226, 170, 1)'],
        [0.25, 'rgba(245, 190, 120, 0.55)'],
        [0.6, 'rgba(233, 166, 107, 0.12)'],
        [1, 'rgba(233, 166, 107, 0)'],
      ]),
      pool: createRadialTexture([
        [0, 'rgba(255, 210, 150, 0.85)'],
        [0.35, 'rgba(240, 170, 100, 0.35)'],
        [1, 'rgba(233, 166, 107, 0)'],
      ]),
      smoke: createRadialTexture([
        [0, 'rgba(245, 240, 230, 0.75)'],
        [0.45, 'rgba(230, 226, 218, 0.32)'],
        [1, 'rgba(220, 220, 214, 0)'],
      ]),
      sparkle: createSparkleTexture(),
      flake: createRadialTexture(
        [
          [0, 'rgba(255, 255, 255, 1)'],
          [0.35, 'rgba(255, 253, 247, 0.85)'],
          [1, 'rgba(255, 253, 247, 0)'],
        ],
        64,
      ),
    }
  }
  return sharedTextures
}
