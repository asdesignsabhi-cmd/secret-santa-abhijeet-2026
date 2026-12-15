import { useSyncExternalStore } from 'react'

interface Sparkle {
  id: number
  x: number
  y: number
  angle: number
  distance: number
  size: number
  spin: number
  delay: number
}

let sparkles: Sparkle[] = []
let nextId = 0
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

/** Scatters a little burst of golden stars from a point on screen. */
export function burstSparkles(x: number, y: number, count = 14): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const born = Array.from({ length: count }, (_, i) => ({
    id: nextId++,
    x,
    y,
    angle: (i / count) * Math.PI * 2 + Math.random() * 0.5,
    distance: 46 + Math.random() * 70,
    size: 7 + Math.random() * 9,
    spin: (Math.random() - 0.5) * 220,
    delay: Math.random() * 0.08,
  }))
  sparkles = [...sparkles, ...born]
  emit()
  window.setTimeout(() => {
    const ids = new Set(born.map((sparkle) => sparkle.id))
    sparkles = sparkles.filter((sparkle) => !ids.has(sparkle.id))
    emit()
  }, 1300)
}

export function burstFromElement(element: Element, count?: number): void {
  const rect = element.getBoundingClientRect()
  burstSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, count)
}

export function useSparkles(): Sparkle[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => sparkles,
  )
}
