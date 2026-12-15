import { audioEngine } from './audioEngine'

const PREFERENCE_KEY = 'secret-santa-music'

export function rememberMusicChoice(on: boolean): void {
  try {
    localStorage.setItem(PREFERENCE_KEY, on ? 'on' : 'off')
  } catch {
    // Private mode etc. — music simply defaults to on next time.
  }
}

function mutedByVisitor(): boolean {
  try {
    return localStorage.getItem(PREFERENCE_KEY) === 'off'
  } catch {
    return false
  }
}

/**
 * Music is on by default, but browsers only allow sound after a user gesture,
 * so it starts on the visitor's first click or key press — unless they turned it off before.
 */
export function startMusicOnFirstGesture(): void {
  if (typeof document === 'undefined' || mutedByVisitor()) return

  const stop = () => {
    document.removeEventListener('click', onGesture, true)
    document.removeEventListener('keydown', onGesture, true)
  }
  function onGesture(event: Event) {
    // Escape and modifier keys don't count as a gesture for autoplay.
    if (event instanceof KeyboardEvent && (event.key === 'Escape' || ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key))) return
    stop()
    // The music button handles its own click; starting here too would switch it straight back off.
    if (event.target instanceof Element && event.target.closest('[data-sound-toggle]')) return
    if (!audioEngine.enabled && !mutedByVisitor()) void audioEngine.enable()
  }

  document.addEventListener('click', onGesture, true)
  document.addEventListener('keydown', onGesture, true)
}
