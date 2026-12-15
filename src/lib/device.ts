import type { Layout, Quality } from '../types'

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number
}

export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'medium'
  const nav = navigator as NavigatorWithMemory
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 8
  const smallScreen = Math.min(window.screen.width, window.screen.height) < 520

  if (coarse || smallScreen) return cores >= 8 && memory >= 6 ? 'medium' : 'low'
  if (cores <= 4 || memory <= 4) return 'medium'
  return 'high'
}

export function detectLayout(): Layout {
  if (typeof window === 'undefined') return 'wide'
  const { innerWidth: width, innerHeight: height } = window
  return width < 760 || width / height < 0.95 ? 'compact' : 'wide'
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
