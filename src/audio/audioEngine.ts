import { createMusicBoxPlayer, type MusicBoxPlayer } from './musicBox'
import { createNoiseBuffer } from './noise'
import { createImpulseResponse } from './reverb'
import * as effects from './sfx'
import { clamp, rampTo, report, safely, whenIdle } from './utils'

export interface AudioEngine {
  readonly enabled: boolean
  /** Call only from a user gesture. Lazily creates/resumes the AudioContext, fades in the music-box loop (~2s). */
  enable(): Promise<void>
  /** Fades everything out (~0.6s) then suspends the context. */
  disable(): void
  subscribe(listener: (enabled: boolean) => void): () => void
  /** Tiny elegant UI chime for important clicks (2–3 soft high bell notes). */
  playChime(): void
  /** Very short, quiet twinkle; internally rate-limited (max ~1 per 120ms). */
  playSparkle(): void
  /**
   * Magical shuffle swirl lasting `durationMs`: builds over the first ~25%, swirls at full energy
   * until ~60%, then slows and fades to silence. A band-passed noise whoosh sweeps like a vortex
   * while pentatonic glass bells cascade, densest in the middle and sparse at the end.
   */
  playShuffle(durationMs: number): void
  /** The big reveal: a warm bell arpeggio (C major add9 over two octaves) with a shimmering tail. */
  playReveal(): void
  /** Soft airy transition whoosh (~0.9s) for scene changes. */
  playWhoosh(): void
}

const MASTER_LEVEL = 0.22
const MUSIC_LEVEL = 0.95
const MUSIC_REVERB_SEND = 0.35
const SFX_REVERB_SEND = 0.45
const REVERB_RETURN = 0.7
const MUSIC_FADE_IN = 2
const FADE_OUT = 0.6
const SPARKLE_INTERVAL_MS = 120
const MAX_SHUFFLE_SECONDS = 30

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext

/** Nodes for one enable → disable cycle, torn down together so nothing lingers afterwards. */
interface Session {
  music: GainNode
  duck: GainNode
  sfx: GainNode
  reverb: ConvolverNode
  player: MusicBoxPlayer
  nodes: AudioNode[]
}

function getAudioContextConstructor(): AudioContextConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const legacy = window as Window & { webkitAudioContext?: AudioContextConstructor }
  return window.AudioContext ?? legacy.webkitAudioContext
}

function createMasterBus(ctx: AudioContext): GainNode {
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -10
  compressor.knee.value = 10
  compressor.ratio.value = 3
  compressor.attack.value = 0.004
  compressor.release.value = 0.25
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(compressor).connect(ctx.destination)
  return master
}

function createSession(ctx: AudioContext, master: AudioNode): Session {
  const reverbIn = ctx.createBiquadFilter()
  reverbIn.type = 'highpass'
  reverbIn.frequency.value = 220
  // Its impulse response is attached once the enabling click has been handled (see prepare()).
  const reverb = ctx.createConvolver()
  const reverbOut = ctx.createGain()
  reverbOut.gain.value = REVERB_RETURN
  reverbIn.connect(reverb).connect(reverbOut).connect(master)

  const music = ctx.createGain()
  music.gain.value = 0
  // Rounds off the glassy top end of the comb.
  const warmth = ctx.createBiquadFilter()
  warmth.type = 'lowpass'
  warmth.frequency.value = 6500
  warmth.Q.value = 0.5
  const duck = ctx.createGain()
  const musicSend = ctx.createGain()
  musicSend.gain.value = MUSIC_REVERB_SEND
  music.connect(warmth).connect(duck).connect(master)
  duck.connect(musicSend).connect(reverbIn)

  const sfx = ctx.createGain()
  const sfxSend = ctx.createGain()
  sfxSend.gain.value = SFX_REVERB_SEND
  sfx.connect(master)
  sfx.connect(sfxSend).connect(reverbIn)

  return {
    music,
    duck,
    sfx,
    reverb,
    player: createMusicBoxPlayer(ctx, music),
    nodes: [reverbIn, reverb, reverbOut, music, warmth, duck, musicSend, sfx, sfxSend],
  }
}

function createAudioEngine(): AudioEngine & { dispose(): void } {
  const listeners = new Set<(enabled: boolean) => void>()
  let enabled = false
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let session: Session | null = null
  let impulse: AudioBuffer | null = null
  let noise: AudioBuffer | null = null
  /** True while a resume() requested by enable() is in flight; effects may queue meanwhile. */
  let resuming = false
  /** Bumped by every enable/disable so stale async continuations can bail out. */
  let generation = 0
  let teardown: ReturnType<typeof setTimeout> | undefined
  let lastSparkle = -Infinity

  const setEnabled = (value: boolean) => {
    if (enabled === value) return
    enabled = value
    for (const listener of [...listeners]) {
      try {
        listener(value)
      } catch (error) {
        report(error)
      }
    }
  }

  const endSession = () => {
    if (!session) return
    session.player.pause()
    for (const node of session.nodes) node.disconnect()
    session = null
  }

  // Background tabs get a quiet page: the tune pauses and picks up again on return.
  const onVisibilityChange = () => {
    const context = ctx
    const current = session
    if (!enabled || !context || !current) return
    safely(() => {
      const now = context.currentTime
      if (document.hidden) {
        rampTo(current.music.gain, 0, now, 0.5)
        current.player.pause()
      } else {
        rampTo(current.music.gain, MUSIC_LEVEL, now, 1.5)
        current.player.play()
      }
    })
  }

  const getContext = (): AudioContext | null => {
    if (ctx && ctx.state !== 'closed') return ctx
    const Constructor = getAudioContextConstructor()
    if (!Constructor) return null
    try {
      const context = new Constructor({ latencyHint: 'interactive' })
      master = createMasterBus(context)
      ctx = context
      session = null
      impulse = null
      noise = null
      document.addEventListener('visibilitychange', onVisibilityChange)
      return context
    } catch (error) {
      report(error)
      return null
    }
  }

  const getNoise = (context: AudioContext) => (noise ??= createNoiseBuffer(context))

  /** Builds the reverb and noise buffers after the enabling click, keeping that click snappy. */
  const prepare = (context: AudioContext) => {
    if (ctx !== context) return
    const current = session
    if (current && !current.reverb.buffer) {
      impulse ??= createImpulseResponse(context)
      current.reverb.buffer = impulse
    }
    whenIdle(() => {
      if (ctx === context) getNoise(context)
    })
  }

  const enable = async (): Promise<void> => {
    const context = getContext()
    const output = master
    if (!context || !output) return
    clearTimeout(teardown)
    teardown = undefined
    const token = ++generation
    let resumed: Promise<void> | undefined
    try {
      // Must be requested synchronously, inside the user gesture.
      if (context.state !== 'running') resumed = context.resume()
      const startMusic = !enabled || !session
      const current = (session ??= createSession(context, output))
      const now = context.currentTime
      rampTo(output.gain, MASTER_LEVEL, now, 0.08)
      if (startMusic) {
        current.player.pause()
        current.player.rewind()
        rampTo(current.music.gain, MUSIC_LEVEL, now, MUSIC_FADE_IN)
        if (!document.hidden) current.player.play()
      }
    } catch (error) {
      report(error)
      return
    }
    resuming = resumed !== undefined
    setEnabled(true)
    whenIdle(() => prepare(context))
    if (!resumed) return

    try {
      await resumed
    } catch (error) {
      report(error)
      if (token === generation) disable()
    } finally {
      if (token === generation) resuming = false
    }
  }

  const disable = (): void => {
    if (!enabled) return
    generation += 1
    resuming = false
    setEnabled(false)
    const context = ctx
    const output = master
    if (!context || !output) return
    safely(() => {
      const now = context.currentTime
      rampTo(output.gain, 0, now, FADE_OUT)
      if (session) {
        rampTo(session.music.gain, 0, now, FADE_OUT)
        session.player.pause()
      }
    })
    clearTimeout(teardown)
    teardown = setTimeout(() => {
      teardown = undefined
      if (enabled) return
      endSession()
      safely(() => {
        context.suspend().catch(report)
      })
    }, FADE_OUT * 1000 + 80)
  }

  /** Runs an effect only while sound is on and the context is (or is about to be) running. */
  const play = (effect: (context: AudioContext, current: Session) => void) => {
    const context = ctx
    const current = session
    if (!enabled || !context || !current) return
    if (context.state !== 'running' && !resuming) return
    safely(() => effect(context, current))
  }

  const isActive = (owner: Session) => () => enabled && session === owner

  /** Lowers the music under a big moment, then lets it drift back. */
  const duckMusic = (context: AudioContext, current: Session, depth: number, hold: number, release: number) => {
    const gain = current.duck.gain
    const now = context.currentTime
    const level = Math.min(gain.value, 1 - depth)
    rampTo(gain, level, now, 0.3)
    gain.setValueAtTime(level, now + 0.3 + hold)
    gain.linearRampToValueAtTime(1, now + 0.3 + hold + release)
  }

  const dispose = () => {
    generation += 1
    resuming = false
    clearTimeout(teardown)
    endSession()
    setEnabled(false)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
    const context = ctx
    ctx = null
    master = null
    if (context) safely(() => context.close().catch(report))
  }

  return {
    get enabled() {
      return enabled
    },
    enable,
    disable,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    playChime: () => play((context, current) => effects.playChime(context, current.sfx)),
    playSparkle: () => {
      const now = performance.now()
      if (now - lastSparkle < SPARKLE_INTERVAL_MS) return
      play((context, current) => {
        lastSparkle = now
        effects.playSparkle(context, current.sfx)
      })
    },
    playShuffle: (durationMs) => {
      if (!Number.isFinite(durationMs) || durationMs <= 0) return
      const seconds = clamp(durationMs / 1000, 0.3, MAX_SHUFFLE_SECONDS)
      play((context, current) => {
        duckMusic(context, current, 0.5, seconds * 0.7, 1.6)
        effects.playShuffle(context, current.sfx, getNoise(context), seconds, isActive(current))
      })
    },
    playReveal: () =>
      play((context, current) => {
        duckMusic(context, current, 0.6, 3, 2.5)
        effects.playReveal(context, current.sfx, isActive(current))
      }),
    playWhoosh: () => play((context, current) => effects.playWhoosh(context, current.sfx, getNoise(context))),
    dispose,
  }
}

const engine = createAudioEngine()

export const audioEngine: AudioEngine = engine

if (import.meta.hot) {
  // Close the old context on hot reload instead of leaving a second music box playing.
  import.meta.hot.dispose(() => engine.dispose())
}
