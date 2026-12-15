import { clamp } from './utils'

/**
 * A music-box medley of well-known public-domain carols, all written in C major:
 * "Jingle Bells" (James Lord Pierpont, 1857), "We Wish You a Merry Christmas"
 * (traditional English) and "Silent Night" (Franz Xaver Gruber, 1818).
 */

export type Chord = 'I' | 'ii' | 'IV' | 'V7' | 'vi' | 'II7' | 'III7' | 'VI7'

/** [MIDI pitch, or null for a rest; length in eighth notes] */
export type ScoreNote = readonly [pitch: number | null, eighths: number]

export interface ScoreBar {
  /** Harmony, evenly dividing the bar (empty for a pickup bar with no bass). */
  chords: readonly Chord[]
  melody: readonly ScoreNote[]
}

export interface Carol {
  title: string
  /** Eighth notes per bar: 6 for 6/8 or 3/4, 8 for 4/4. */
  barLength: number
  /** Eighth-note position of the secondary accent in each bar, if any. */
  midBeat?: number
  secondsPerEighth: number
  bars: readonly ScoreBar[]
  /** Optional per-bar loudness shaping. */
  dynamics?: readonly number[]
  /** Bars of slowing down at the end, and by how much. */
  ritBars: number
  ritAmount: number
  /** Silent bars after the carol before the next one starts. */
  restBars: number
}

export interface MusicEvent {
  /** Seconds from the top of the loop. */
  time: number
  midi: number
  /** 0…1, before per-note humanising. */
  velocity: number
}

export interface Arrangement {
  /** Sorted by time. */
  events: readonly MusicEvent[]
  /** Loop length in seconds, including the closing rest. */
  duration: number
}

const A2 = 45
const C3 = 48
const D3 = 50
const E3 = 52
const F3 = 53
const G3 = 55
const A3 = 57
const B3 = 59
const C4 = 60
const D4 = 62
const E4 = 64
const F4 = 65
const G4 = 67
const A4 = 69
const B4 = 71
const C5 = 72
const D5 = 74
const E5 = 76
const F5 = 77

/** Root and fifth an octave or two below the tune; the seventh colours dominant chords. */
const BASS: Record<Chord, { root: number; fifth: number; seventh?: number }> = {
  I: { root: C3, fifth: G3 },
  ii: { root: D3, fifth: A3 },
  IV: { root: F3, fifth: C4 },
  V7: { root: G3, fifth: D4, seventh: F4 },
  vi: { root: A2, fifth: E3 },
  II7: { root: D3, fifth: A3, seventh: C4 },
  III7: { root: E3, fifth: B3, seventh: D4 },
  VI7: { root: A2, fifth: E3, seventh: G3 },
}

const JINGLE_A: readonly ScoreBar[] = [
  // Jin-gle bells, jin-gle bells,
  { chords: ['I', 'I'], melody: [[E4, 2], [E4, 2], [E4, 4]] },
  { chords: ['I', 'I'], melody: [[E4, 2], [E4, 2], [E4, 4]] },
  // jin-gle all the way!
  { chords: ['I', 'I'], melody: [[E4, 2], [G4, 2], [C4, 3], [D4, 1]] },
  { chords: ['I', 'I'], melody: [[E4, 8]] },
  // Oh what fun it is to ride in a
  { chords: ['IV', 'IV'], melody: [[F4, 2], [F4, 2], [F4, 3], [F4, 1]] },
  { chords: ['I', 'I'], melody: [[F4, 2], [E4, 2], [E4, 2], [E4, 1], [E4, 1]] },
]

export const JINGLE_BELLS: Carol = {
  title: 'Jingle Bells',
  barLength: 8,
  midBeat: 4,
  secondsPerEighth: 60 / (116 * 2),
  bars: [
    ...JINGLE_A,
    // one-horse o-pen sleigh, hey!
    { chords: ['II7', 'II7'], melody: [[E4, 2], [D4, 2], [D4, 2], [E4, 2]] },
    { chords: ['V7', 'V7'], melody: [[D4, 4], [G4, 4]] },
    ...JINGLE_A,
    // one-horse o-pen sleigh.
    { chords: ['V7', 'V7'], melody: [[G4, 2], [G4, 2], [F4, 2], [D4, 2]] },
    { chords: ['I', 'I'], melody: [[C4, 6], [null, 2]] },
  ],
  ritBars: 1,
  ritAmount: 0.1,
  restBars: 1,
}

export const WE_WISH_YOU: Carol = {
  title: 'We Wish You a Merry Christmas',
  barLength: 6,
  secondsPerEighth: 60 / (104 * 2),
  bars: [
    // We
    { chords: [], melody: [[null, 4], [G4, 2]] },
    // wish you a mer-ry Christ-mas, we
    { chords: ['I'], melody: [[C5, 2], [C5, 1], [D5, 1], [C5, 1], [B4, 1]] },
    { chords: ['VI7'], melody: [[A4, 2], [A4, 2], [A4, 2]] },
    // wish you a mer-ry Christ-mas, we
    { chords: ['II7'], melody: [[D5, 2], [D5, 1], [E5, 1], [D5, 1], [C5, 1]] },
    { chords: ['V7'], melody: [[B4, 2], [G4, 2], [G4, 2]] },
    // wish you a mer-ry Christ-mas and a
    { chords: ['III7'], melody: [[E5, 2], [E5, 1], [F5, 1], [E5, 1], [D5, 1]] },
    { chords: ['vi'], melody: [[C5, 2], [A4, 2], [G4, 1], [G4, 1]] },
    // hap-py new year!
    { chords: ['IV', 'V7'], melody: [[A4, 2], [D5, 2], [B4, 2]] },
    { chords: ['I'], melody: [[C5, 4], [null, 2]] },
  ],
  ritBars: 2,
  ritAmount: 0.12,
  restBars: 1,
}

export const SILENT_NIGHT: Carol = {
  title: 'Silent Night',
  barLength: 6,
  midBeat: 3,
  secondsPerEighth: 60 / (54 * 3),
  bars: [
    // Si-lent night, ho-ly night,
    { chords: ['I', 'I'], melody: [[G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3]] },
    { chords: ['I', 'I'], melody: [[G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3]] },
    // All is calm, all is bright,
    { chords: ['V7', 'V7'], melody: [[D5, 2], [D5, 1], [B4, 3]] },
    { chords: ['I', 'I'], melody: [[C5, 2], [C5, 1], [G4, 3]] },
    // Round yon vir-gin mo-ther and child,
    { chords: ['IV', 'IV'], melody: [[A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1]] },
    { chords: ['I', 'I'], melody: [[G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3]] },
    // Ho-ly in-fant so ten-der and mild,
    { chords: ['IV', 'IV'], melody: [[A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1]] },
    { chords: ['I', 'I'], melody: [[G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3]] },
    // Sleep in heav-en-ly peace,
    { chords: ['V7', 'V7'], melody: [[D5, 2], [D5, 1], [F5, 1.5], [D5, 0.5], [B4, 1]] },
    { chords: ['I', 'I'], melody: [[C5, 3], [E5, 2], [null, 1]] },
    // Sleep in heav-en-ly peace.
    { chords: ['I', 'V7'], melody: [[C5, 1.5], [G4, 0.5], [E4, 1], [G4, 1.5], [F4, 0.5], [D4, 1]] },
    { chords: ['I', 'I'], melody: [[C4, 5], [null, 1]] },
  ],
  // Lift towards "Sleep in heavenly peace", relax into the close.
  dynamics: [0.94, 0.96, 1.02, 0.97, 1, 0.95, 1.02, 0.95, 1.06, 1.08, 0.96, 0.9],
  ritBars: 2,
  ritAmount: 0.14,
  restBars: 2,
}

export const CAROLS: readonly Carol[] = [JINGLE_BELLS, WE_WISH_YOU, SILENT_NIGHT]

/** Up an octave, into the bright register of a music-box comb. */
const MELODY_TRANSPOSE = 12

export function arrangeCarol(carol: Carol): Arrangement {
  const { barLength, bars } = carol
  const ritLength = carol.ritBars * barLength
  const ritStart = bars.length * barLength - ritLength
  // A gentle ritardando through the last phrase, like a spring winding down.
  const toSeconds = (position: number) => {
    const intoRit = clamp(position - ritStart, 0, ritLength)
    const pastRit = Math.max(0, position - ritStart - ritLength)
    const stretch = ritLength ? (carol.ritAmount * intoRit * intoRit) / (2 * ritLength) + carol.ritAmount * pastRit : 0
    return (position + stretch) * carol.secondsPerEighth
  }

  const events: MusicEvent[] = []
  const add = (position: number, midi: number, velocity: number) => {
    events.push({ time: toSeconds(position), midi, velocity })
  }

  bars.forEach((bar, barIndex) => {
    const barStart = barIndex * barLength
    const shape = carol.dynamics?.[barIndex] ?? 1
    let position = barStart
    for (const [pitch, eighths] of bar.melody) {
      if (pitch !== null) {
        const beat = position - barStart
        const accent = beat === 0 ? 1 : beat === carol.midBeat ? 0.92 : Number.isInteger(beat) ? 0.84 : 0.76
        add(position, pitch + MELODY_TRANSPOSE, 0.82 * accent * shape)
      }
      position += eighths
    }

    if (!bar.chords.length) return
    if (barIndex === bars.length - 1) {
      // Close on a rolled C major chord and let it ring into the rest.
      add(barStart, C3, 0.5)
      add(barStart + 0.1, G3, 0.36)
      add(barStart + 0.2, C4, 0.3)
      add(barStart + 0.3, E4, 0.26)
      return
    }
    const segment = barLength / bar.chords.length
    bar.chords.forEach((chord, index) => {
      const voicing = BASS[chord]
      const at = barStart + index * segment
      const repeated = index > 0 && bar.chords[index - 1] === chord
      add(at, repeated ? voicing.fifth : voicing.root, index === 0 ? 0.5 : 0.42)
      if (!repeated && voicing.seventh !== undefined) add(at, voicing.seventh, 0.24)
    })
  })

  events.sort((a, b) => a.time - b.time)
  return { events, duration: toSeconds((bars.length + carol.restBars) * barLength) }
}

/** The carols one after another, as a single loop. */
export function arrangeMedley(carols: readonly Carol[]): Arrangement {
  const events: MusicEvent[] = []
  let offset = 0
  for (const carol of carols) {
    const arrangement = arrangeCarol(carol)
    events.push(...arrangement.events.map((event) => ({ ...event, time: event.time + offset })))
    offset += arrangement.duration
  }
  return { events, duration: offset }
}

export const CHRISTMAS_MEDLEY: Arrangement = arrangeMedley(CAROLS)
