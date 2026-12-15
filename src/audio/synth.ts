import { clamp } from './utils'

/** One sine component of an additive voice. */
export interface SinePartial {
  /** Frequency as a multiple of the fundamental. */
  ratio: number
  /** Peak level relative to the fundamental. */
  gain: number
  /** Ring time as a fraction of the voice's decay. */
  decay: number
}

export interface VoiceOptions {
  /** Peak level of the fundamental. */
  amplitude: number
  /** Seconds for the fundamental to die away. */
  decay: number
  attack?: number
  /** Cents, applied to every partial. */
  detune?: number
  /** -1 (left) … 1 (right). */
  pan?: number
  /** 0…1 multiplier for the upper partials; tames the glare of high notes. */
  brightness?: number
}

const SILENT = 0.0001
const MAX_PARTIAL_HZ = 12000

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

export function createStereoPanner(ctx: BaseAudioContext): StereoPannerNode | null {
  return typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null
}

/** A stereo panner where supported, otherwise a pass-through gain. */
export function createPanner(ctx: BaseAudioContext, pan: number): AudioNode {
  const panner = createStereoPanner(ctx)
  if (!panner) return ctx.createGain()
  panner.pan.value = clamp(pan, -1, 1)
  return panner
}

/** Plays a struck voice: near-instant attack, then every partial decays exponentially. */
export function playPartials(
  ctx: BaseAudioContext,
  output: AudioNode,
  frequency: number,
  time: number,
  partials: readonly SinePartial[],
  options: VoiceOptions,
): void {
  const { amplitude, decay, attack = 0.003, detune = 0, pan = 0, brightness = 1 } = options
  const limit = Math.min(MAX_PARTIAL_HZ, ctx.sampleRate * 0.45)
  const voice = createPanner(ctx, pan)
  let longest: OscillatorNode | null = null
  let longestEnd = 0

  for (const partial of partials) {
    const partialFrequency = frequency * partial.ratio
    const peak = amplitude * partial.gain * (partial.ratio > 1.5 ? brightness : 1)
    if (partialFrequency >= limit || peak < SILENT * 10) continue

    const end = time + Math.max(attack + 0.02, decay * partial.decay)
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    oscillator.frequency.value = partialFrequency
    oscillator.detune.value = detune
    envelope.gain.setValueAtTime(0, time)
    envelope.gain.linearRampToValueAtTime(peak, time + attack)
    envelope.gain.exponentialRampToValueAtTime(SILENT, end)
    oscillator.connect(envelope).connect(voice)
    oscillator.start(time)
    oscillator.stop(end + 0.02)

    if (end > longestEnd) {
      longest = oscillator
      longestEnd = end
    }
  }

  if (!longest) return
  voice.connect(output)
  longest.onended = () => voice.disconnect()
}
