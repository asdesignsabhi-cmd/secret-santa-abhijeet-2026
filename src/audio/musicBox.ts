import { CHRISTMAS_MEDLEY } from './carols'
import { midiToFrequency, playPartials, type SinePartial } from './synth'
import { clamp, randomBetween, safely } from './utils'

/** Fundamental plus the soft, slightly inharmonic modes of a steel tine. */
const TINE: readonly SinePartial[] = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2, gain: 0.2, decay: 0.55 },
  { ratio: 4.2, gain: 0.07, decay: 0.3 },
  { ratio: 5.4, gain: 0.045, decay: 0.2 },
  // The brief tick of the pin letting go of the tine.
  { ratio: 8.9, gain: 0.03, decay: 0.025 },
]

const NOTE_LEVEL = 0.4

/** Low tines ring longer: ~2.6s around C3 down to ~1.6s by F6. */
function ringTime(frequency: number): number {
  return 2.6 - clamp(Math.log2(frequency / 130) / Math.log2(1400 / 130), 0, 1)
}

export function playMusicBoxNote(
  ctx: BaseAudioContext,
  output: AudioNode,
  midi: number,
  time: number,
  velocity: number,
): void {
  const frequency = midiToFrequency(midi)
  // A second, fractionally sharp tine gives the slow beating of a real comb.
  const twin: SinePartial = { ratio: 1 + randomBetween(0.0012, 0.0026), gain: 0.2, decay: 0.8 }
  const loudness = clamp((700 / frequency) ** 0.3, 0.8, 1.1)

  playPartials(ctx, output, frequency, time, [...TINE, twin], {
    amplitude: NOTE_LEVEL * velocity * loudness * randomBetween(0.88, 1.04),
    decay: ringTime(frequency) * randomBetween(0.94, 1.06),
    attack: 0.0025,
    detune: randomBetween(-4, 4),
    pan: clamp((midi - 72) / 24, -1, 1) * 0.35,
    brightness: clamp(1.3 - frequency / 1800, 0.55, 1),
  })
}

export interface MusicBoxPlayer {
  /** Starts, or carries on from where it paused, a moment from now. */
  play(): void
  pause(): void
  /** Back to the top of the medley. */
  rewind(): void
}

const LOOKAHEAD = 0.15
const TICK_MS = 50
const START_DELAY = 0.12
/** Later than this, the timer was throttled: pick the tune up again rather than rush missed notes. */
const MAX_LATENESS = 0.08
const HUMANISE = 0.006

/** Loops the carol medley with a lookahead scheduler driven by the audio clock. */
export function createMusicBoxPlayer(ctx: BaseAudioContext, output: AudioNode): MusicBoxPlayer {
  const { events, duration } = CHRISTMAS_MEDLEY
  let index = 0
  let loopStart = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const anchor = () => {
    loopStart = ctx.currentTime + START_DELAY - events[index].time
  }

  const tick = () => {
    safely(() => {
      const now = ctx.currentTime
      if (loopStart + events[index].time < now - MAX_LATENESS) anchor()
      while (loopStart + events[index].time <= now + LOOKAHEAD) {
        const event = events[index]
        const time = loopStart + event.time + randomBetween(-HUMANISE, HUMANISE)
        index += 1
        if (index === events.length) {
          index = 0
          loopStart += duration
        }
        playMusicBoxNote(ctx, output, event.midi, Math.max(now, time), event.velocity)
      }
    })
    timer = setTimeout(tick, TICK_MS)
  }

  return {
    play() {
      if (timer !== undefined) return
      anchor()
      tick()
    },
    pause() {
      clearTimeout(timer)
      timer = undefined
    },
    rewind() {
      index = 0
      if (timer !== undefined) anchor()
    },
  }
}
