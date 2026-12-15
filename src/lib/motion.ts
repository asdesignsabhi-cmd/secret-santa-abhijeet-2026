import type { Transition, Variants } from 'framer-motion'

export const velvetEase = [0.22, 1, 0.36, 1] as const

export const softTransition: Transition = { duration: 0.9, ease: velvetEase }

/** Fade-and-rise with a soft focus pull — the house style for entering content. */
export function rise(delay = 0, distance = 18): Variants {
  return {
    hidden: { opacity: 0, y: distance, filter: 'blur(8px)' },
    show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { ...softTransition, delay } },
  }
}

/** Reveal for a line of display type sliding up from behind a mask. */
export function lineReveal(delay = 0): Variants {
  return {
    hidden: { y: '108%', opacity: 0, rotate: 1.5 },
    show: { y: '0%', opacity: 1, rotate: 0, transition: { duration: 1.15, ease: velvetEase, delay } },
  }
}

export const sceneExit = {
  opacity: 0,
  y: -14,
  filter: 'blur(6px)',
  transition: { duration: 0.45, ease: velvetEase },
}
