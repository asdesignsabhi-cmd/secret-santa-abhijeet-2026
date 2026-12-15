import {
  createPanner,
  createStereoPanner,
  midiToFrequency,
  playPartials,
  type SinePartial,
} from './synth'
import { clamp, randomBetween, safely } from './utils'

/** Free-free bar modes: the clear, glassy ring of a celesta or glockenspiel. */
const GLASS: readonly SinePartial[] = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2.756, gain: 0.32, decay: 0.45 },
  { ratio: 5.404, gain: 0.12, decay: 0.25 },
  { ratio: 8.933, gain: 0.05, decay: 0.14 },
]

/** A rounder, nearly harmonic bell; the near-unison twin beats slowly for warmth. */
const WARM_BELL: readonly SinePartial[] = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 1.0018, gain: 0.35, decay: 0.9 },
  { ratio: 2, gain: 0.3, decay: 0.6 },
  { ratio: 3, gain: 0.09, decay: 0.4 },
  { ratio: 4.18, gain: 0.05, decay: 0.25 },
  { ratio: 5.43, gain: 0.025, decay: 0.15 },
]

/** C major pentatonic, so every effect agrees with the music box (also in C). */
const PENTATONIC = [0, 2, 4, 7, 9]

/** Step 0 is C5; every five steps climb an octave. */
function pentatonic(step: number): number {
  const octave = Math.floor(step / PENTATONIC.length)
  return 72 + 12 * octave + PENTATONIC[step - octave * PENTATONIC.length]
}

function playGlass(
  ctx: BaseAudioContext,
  output: AudioNode,
  midi: number,
  time: number,
  amplitude: number,
  decay: number,
  pan: number,
): void {
  const frequency = midiToFrequency(midi)
  playPartials(ctx, output, frequency, time, GLASS, {
    amplitude,
    decay,
    attack: 0.002,
    detune: randomBetween(-5, 5),
    pan,
    brightness: clamp(1.2 - frequency / 4000, 0.5, 1),
  })
}

const TIMELINE_LOOKAHEAD = 0.2
const TIMELINE_TICK_MS = 60

/** Builds voices just in time, a few at a time, instead of all up front. `times` must be sorted. */
function runTimeline(
  ctx: BaseAudioContext,
  times: readonly number[],
  play: (index: number, time: number) => void,
  isActive: () => boolean,
): void {
  let next = 0
  const tick = () => {
    if (!isActive()) return
    safely(() => {
      const now = ctx.currentTime
      while (next < times.length && times[next] <= now + TIMELINE_LOOKAHEAD) {
        const index = next++
        play(index, Math.max(now, times[index]))
      }
    })
    if (next < times.length) setTimeout(tick, TIMELINE_TICK_MS)
  }
  tick()
}

function curve(points: number, shape: (x: number) => number): Float32Array {
  const values = new Float32Array(points)
  for (let i = 0; i < points; i++) values[i] = shape(i / (points - 1))
  return values
}

// ---------------------------------------------------------------------------------------------
// Chime & sparkle

export function playChime(ctx: BaseAudioContext, output: AudioNode): void {
  const time = ctx.currentTime + 0.005
  playGlass(ctx, output, 91, time, 0.7, 1.3, -0.15) // G6
  playGlass(ctx, output, 96, time + 0.075, 0.6, 1.5, 0.1) // C7
  playGlass(ctx, output, 100, time + 0.15, 0.2, 1.1, 0.25) // E7, a whisper on top
}

const SPARKLE_LOWEST = 8 // G6
const SPARKLE_HIGHEST = 14 // A7
let sparkleStep = 11

export function playSparkle(ctx: BaseAudioContext, output: AudioNode): void {
  // A small random walk, so a run of sparkles sounds like a melody rather than noise.
  const leap = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.7 ? 1 : 2)
  const step = sparkleStep + leap
  sparkleStep = step < SPARKLE_LOWEST || step > SPARKLE_HIGHEST ? sparkleStep - leap : step

  const time = ctx.currentTime + 0.005
  const pan = randomBetween(-0.5, 0.5)
  const ring = randomBetween(0.4, 0.65)
  playGlass(ctx, output, pentatonic(sparkleStep), time, randomBetween(0.18, 0.27), ring, pan)
  playGlass(ctx, output, pentatonic(sparkleStep + 2), time + 0.045, 0.09, ring * 0.6, pan * 0.6)
}

// ---------------------------------------------------------------------------------------------
// Shuffle swirl

const SWIRL_POINTS_PER_SECOND = 90
const SHUFFLE_BELL_LEVEL = 0.45
const MAX_BELLS_PER_SECOND = 15

interface SwirlLayer {
  /** Make-up gain: a narrow band keeps only a sliver of the noise's energy. */
  level: number
  q: number
  /** Band centre (Hz) at rest and at full energy. */
  low: number
  high: number
  /** Octaves the band swings either side of its centre; negative swings in counter-phase. */
  depth: number
  /** Stereo sweep; negative mirrors it. */
  width: number
}

const SWIRL_LAYERS: readonly SwirlLayer[] = [
  { level: 4.5, q: 3.2, low: 420, high: 2000, depth: 1, width: 0.6 },
  { level: 1.9, q: 5, low: 1100, high: 4600, depth: -0.8, width: -0.5 },
]

/** Rises over the first quarter, holds full energy until 60%, then eases down to silence. */
function shuffleEnergy(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0
  if (progress < 0.25) {
    const p = progress / 0.25
    return p * p * (3 - 2 * p)
  }
  if (progress < 0.6) return 1
  const p = (progress - 0.6) / 0.4
  return (1 - p) * (1 - p) * (1 + 2 * p)
}

/** Seconds into the swirl at which a bell rings: a Poisson stream whose rate follows the energy. */
function shuffleBellOffsets(seconds: number): number[] {
  const offsets: number[] = []
  let offset = 0
  for (;;) {
    offset += -Math.log(1 - Math.random()) / MAX_BELLS_PER_SECOND
    if (offset >= seconds * 0.94) return offsets
    const rate = 1 + (MAX_BELLS_PER_SECOND - 1) * shuffleEnergy(offset / seconds)
    if (Math.random() * MAX_BELLS_PER_SECOND < rate) offsets.push(offset)
  }
}

function playSwirlLayer(
  ctx: BaseAudioContext,
  output: AudioNode,
  noise: AudioBuffer,
  start: number,
  seconds: number,
  energy: Float32Array,
  phase: Float32Array,
  layer: SwirlLayer,
): void {
  const points = energy.length
  const frequency = new Float32Array(points)
  const gain = new Float32Array(points)
  const pan = new Float32Array(points)
  for (let i = 0; i < points; i++) {
    const level = energy[i]
    frequency[i] = (layer.low + (layer.high - layer.low) * level) * 2 ** (layer.depth * Math.sin(phase[i]))
    gain[i] = layer.level * level * (0.82 + 0.18 * Math.cos(phase[i]))
    pan[i] = layer.width * Math.cos(phase[i]) * (0.4 + 0.6 * level)
  }

  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = layer.q
  band.frequency.setValueCurveAtTime(frequency, start, seconds)
  const amp = ctx.createGain()
  amp.gain.value = 0
  amp.gain.setValueCurveAtTime(gain, start, seconds)
  const panner = createStereoPanner(ctx)
  panner?.pan.setValueCurveAtTime(pan, start, seconds)
  const out = panner ?? ctx.createGain()

  source.connect(band).connect(amp).connect(out).connect(output)
  source.start(start, Math.random() * noise.duration)
  source.stop(start + seconds + 0.05)
  source.onended = () => out.disconnect()
}

export function playShuffle(
  ctx: BaseAudioContext,
  output: AudioNode,
  noise: AudioBuffer,
  seconds: number,
  isActive: () => boolean,
): void {
  const start = ctx.currentTime + 0.03
  const points = Math.max(2, Math.ceil(seconds * SWIRL_POINTS_PER_SECOND))
  const step = seconds / (points - 1)
  const energy = new Float32Array(points)
  const phase = new Float32Array(points)
  let angle = Math.random() * Math.PI * 2
  for (let i = 0; i < points; i++) {
    energy[i] = shuffleEnergy(i / (points - 1))
    phase[i] = angle
    // The swirl spins up with the energy and slows right down as it settles.
    angle += 2 * Math.PI * (0.45 + 2.8 * energy[i]) * step
  }

  for (const layer of SWIRL_LAYERS) {
    playSwirlLayer(ctx, output, noise, start, seconds, energy, phase, layer)
  }

  const offsets = shuffleBellOffsets(seconds)
  runTimeline(
    ctx,
    offsets.map((offset) => start + offset),
    (index, time) => {
      const progress = offsets[index] / seconds
      const point = Math.round(progress * (points - 1))
      const level = energy[point]
      // Pitches ride the swirl (up as the band brightens) and drift higher as it settles.
      const degree = 6 + 4 * progress + (2 + 3 * level) * Math.sin(phase[point]) + randomBetween(-1, 1)
      // Late bells ring shorter, so the whole swirl has settled by the time it ends.
      const ring = Math.min(randomBetween(0.7, 1.5), seconds - offsets[index] + 0.4)
      playGlass(
        ctx,
        output,
        pentatonic(Math.round(clamp(degree, 0, 14))),
        time,
        SHUFFLE_BELL_LEVEL * (0.15 + 0.85 * level) * randomBetween(0.6, 1),
        ring,
        clamp(0.7 * Math.cos(phase[point]) + randomBetween(-0.15, 0.15), -1, 1),
      )
    },
    isActive,
  )
}

// ---------------------------------------------------------------------------------------------
// Reveal

/** C major add9 spread over two octaves: C4 G4 C5 D5 E5 G5 C6. */
const REVEAL_CHORD = [60, 67, 72, 74, 76, 79, 84]
/** A harp-like roll that broadens towards the top note. */
const REVEAL_ROLL = [0, 0.07, 0.14, 0.2, 0.27, 0.35, 0.45]
const REVEAL_LEVEL = 0.5
const HALO_LEVEL = 0.08
const TWINKLE_LEVEL = 0.22
const TWINKLES = 12

/** Two sines a few hertz apart beat against each other: a slow, glassy shimmer. */
function playHalo(
  ctx: BaseAudioContext,
  output: AudioNode,
  midi: number,
  start: number,
  level: number,
  pan: number,
): void {
  const frequency = midiToFrequency(midi)
  const fadeFrom = start + 0.9
  const fadeTime = 0.85
  const end = fadeFrom + fadeTime * 7
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(level, start + 0.7)
  envelope.gain.setTargetAtTime(0, fadeFrom, fadeTime)
  const out = createPanner(ctx, pan)
  envelope.connect(out).connect(output)

  const tones = [frequency, frequency + 3.2].map((hz) => {
    const oscillator = ctx.createOscillator()
    oscillator.frequency.value = hz
    oscillator.connect(envelope)
    oscillator.start(start)
    oscillator.stop(end)
    return oscillator
  })
  tones[0].onended = () => out.disconnect()
}

export function playReveal(ctx: BaseAudioContext, output: AudioNode, isActive: () => boolean): void {
  const start = ctx.currentTime + 0.02
  REVEAL_CHORD.forEach((midi, i) => {
    const frequency = midiToFrequency(midi)
    const isTop = i === REVEAL_CHORD.length - 1
    playPartials(ctx, output, frequency, start + REVEAL_ROLL[i], WARM_BELL, {
      amplitude: REVEAL_LEVEL * (isTop ? 1.15 : 1) * randomBetween(0.92, 1.05),
      decay: 5.4 - i * 0.3,
      attack: 0.004,
      detune: randomBetween(-3, 3),
      pan: -0.35 + (0.7 * i) / (REVEAL_CHORD.length - 1),
      brightness: clamp(1.15 - frequency / 1600, 0.5, 1),
    })
  })

  // The shimmering tail: a soft halo above the chord, and twinkles drifting away into the reverb.
  playHalo(ctx, output, 84, start + 0.3, HALO_LEVEL, -0.3) // C6
  playHalo(ctx, output, 91, start + 0.4, HALO_LEVEL * 0.7, 0.3) // G6

  const twinkleTimes = Array.from(
    { length: TWINKLES },
    (_, k) => start + 0.55 + 2.9 * (k / (TWINKLES - 1)) ** 1.5 + randomBetween(-0.04, 0.04),
  ).sort((a, b) => a - b)
  runTimeline(
    ctx,
    twinkleTimes,
    (k, time) => {
      const fade = 1 - 0.75 * (k / (TWINKLES - 1))
      const step = Math.floor(randomBetween(5, 15)) // C6…A7
      const amplitude = TWINKLE_LEVEL * fade
      playGlass(ctx, output, pentatonic(step), time, amplitude, randomBetween(0.8, 1.3), randomBetween(-0.7, 0.7))
    },
    isActive,
  )
}

// ---------------------------------------------------------------------------------------------
// Whoosh

const WHOOSH_SECONDS = 0.9
const WHOOSH_PEAK = 0.42
// Make-up gains for the filtered noise, which loses most of its energy in the filters.
const WHOOSH_BODY_LEVEL = 3.2
const WHOOSH_AIR_LEVEL = 0.8

function whooshShape(x: number): number {
  return x < WHOOSH_PEAK
    ? Math.sin((Math.PI / 2) * (x / WHOOSH_PEAK)) ** 2
    : Math.cos((Math.PI / 2) * ((x - WHOOSH_PEAK) / (1 - WHOOSH_PEAK))) ** 2
}

export function playWhoosh(ctx: BaseAudioContext, output: AudioNode, noise: AudioBuffer): void {
  const start = ctx.currentTime + 0.01
  const end = start + WHOOSH_SECONDS

  const source = ctx.createBufferSource()
  source.buffer = noise

  const body = ctx.createBiquadFilter()
  body.type = 'bandpass'
  body.Q.value = 0.8
  body.frequency.setValueAtTime(320, start)
  body.frequency.exponentialRampToValueAtTime(2400, start + WHOOSH_SECONDS * WHOOSH_PEAK)
  body.frequency.exponentialRampToValueAtTime(650, end)
  const bodyGain = ctx.createGain()
  bodyGain.gain.value = 0
  bodyGain.gain.setValueCurveAtTime(curve(64, (x) => WHOOSH_BODY_LEVEL * whooshShape(x)), start, WHOOSH_SECONDS)

  const air = ctx.createBiquadFilter()
  air.type = 'highpass'
  air.frequency.value = 4200
  const airGain = ctx.createGain()
  airGain.gain.value = 0
  airGain.gain.setValueCurveAtTime(curve(64, (x) => WHOOSH_AIR_LEVEL * whooshShape(x)), start + 0.05, WHOOSH_SECONDS - 0.05)

  const panner = createStereoPanner(ctx)
  if (panner) {
    const side = Math.random() < 0.5 ? -1 : 1
    panner.pan.setValueAtTime(-0.45 * side, start)
    panner.pan.linearRampToValueAtTime(0.45 * side, end)
  }
  const out = panner ?? ctx.createGain()

  source.connect(body).connect(bodyGain).connect(out)
  source.connect(air).connect(airGain).connect(out)
  out.connect(output)
  source.start(start, randomBetween(0, Math.max(0, noise.duration - WHOOSH_SECONDS - 0.1)))
  source.stop(end + 0.05)
  source.onended = () => out.disconnect()
}
