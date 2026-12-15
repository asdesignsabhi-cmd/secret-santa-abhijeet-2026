export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/** Sound is decoration: failures are logged in development and otherwise ignored. */
export function report(error: unknown): void {
  if (import.meta.env.DEV) console.warn('[audio]', error)
}

/** Runs `task` and swallows any error, so sound can never break the page. */
export function safely(task: () => void): void {
  try {
    task()
  } catch (error) {
    report(error)
  }
}

/** Runs `task` once the browser is idle (or shortly, where idle callbacks are unsupported). */
export function whenIdle(task: () => void): void {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => safely(task), { timeout: 400 })
  } else {
    setTimeout(() => safely(task), 30)
  }
}

/** Linear ramp from the parameter's current value, cancelling any pending automation. */
export function rampTo(param: AudioParam, target: number, now: number, seconds: number): void {
  const current = param.value
  param.cancelScheduledValues(now)
  param.setValueAtTime(current, now)
  param.linearRampToValueAtTime(target, now + seconds)
}
