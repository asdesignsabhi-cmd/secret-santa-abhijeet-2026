import { useEffect, useRef } from 'react'
import { useExperience } from '../../state/experience'

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  sway: number
  phase: number
  alpha: number
  vx: number
}

/**
 * Large, soft, out-of-focus snowflakes drifting in front of the village.
 * They lean with the pointer and part gently around it.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useExperience((state) => state.reducedMotion)
  const quality = useExperience((state) => state.quality)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || reducedMotion) return

    let width = 0
    let height = 0
    let frame = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const pointer = { x: -9999, y: -9999, lean: 0 }
    const count = quality === 'low' ? 18 : 34

    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 64
    const spriteContext = sprite.getContext('2d')
    if (spriteContext) {
      const gradient = spriteContext.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,253,247,0.95)')
      gradient.addColorStop(0.4, 'rgba(255,253,247,0.45)')
      gradient.addColorStop(1, 'rgba(255,253,247,0)')
      spriteContext.fillStyle = gradient
      spriteContext.fillRect(0, 0, 64, 64)
    }

    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -20,
      r: 3 + Math.pow(Math.random(), 2.4) * 11,
      speed: 14 + Math.random() * 26,
      sway: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.32,
      vx: 0,
    })

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const flakes = Array.from({ length: count }, () => spawn(true))

    const onPointer = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
    }

    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      pointer.lean += ((pointer.x > 0 ? (pointer.x / width - 0.5) * 30 : 0) - pointer.lean) * Math.min(1, dt * 1.5)
      context.clearRect(0, 0, width, height)

      for (const flake of flakes) {
        const dx = flake.x - pointer.x
        const dy = flake.y - pointer.y
        const distance = Math.hypot(dx, dy)
        if (distance < 140 && distance > 0.01) flake.vx += (dx / distance) * (1 - distance / 140) * 90 * dt
        flake.vx *= 1 - Math.min(1, dt * 2.2)
        flake.phase += dt * 0.8
        flake.y += flake.speed * dt * (0.6 + flake.r / 18)
        flake.x += (Math.sin(flake.phase) * flake.sway + pointer.lean) * dt + flake.vx * dt

        if (flake.y > height + 30 || flake.x < -40 || flake.x > width + 40) Object.assign(flake, spawn(false))

        context.globalAlpha = flake.alpha
        const size = flake.r * 2
        context.drawImage(sprite, flake.x - flake.r, flake.y - flake.r, size, size)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [reducedMotion, quality])

  if (reducedMotion) return null
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 h-full w-full" />
}
