import * as THREE from 'three'
import { palette } from './palette'

interface ClayOptions {
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
}

const clayCache = new Map<string, THREE.MeshStandardMaterial>()

/** Shared matte "clay / ceramic" material, cached per colour + finish. */
export function clay(color: string, options: ClayOptions = {}): THREE.MeshStandardMaterial {
  const { roughness = 0.86, metalness = 0, emissive, emissiveIntensity = 1 } = options
  const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${emissiveIntensity}`
  let material = clayCache.get(key)
  if (!material) {
    material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      ...(emissive ? { emissive, emissiveIntensity } : {}),
    })
    clayCache.set(key, material)
  }
  return material
}

export const materials = {
  snow: clay(palette.snow, { roughness: 0.94 }),
  snowShade: clay(palette.snowShade, { roughness: 0.94 }),
  gold: clay(palette.gold, { roughness: 0.34, metalness: 0.78 }),
  goldSoft: clay(palette.goldLight, { roughness: 0.4, metalness: 0.55 }),
  iron: clay(palette.iron, { roughness: 0.55, metalness: 0.35 }),
  wood: clay(palette.wood, { roughness: 0.8 }),
  woodDark: clay(palette.woodDark, { roughness: 0.82 }),
  pine: clay(palette.pine, { roughness: 0.9 }),
  pineDark: clay(palette.pineDark, { roughness: 0.9 }),
  red: clay(palette.red, { roughness: 0.7 }),
  ivory: clay(palette.ivory),
  lampGlass: clay(palette.candle, { emissive: palette.amber, emissiveIntensity: 2.6, roughness: 0.4 }),
}
