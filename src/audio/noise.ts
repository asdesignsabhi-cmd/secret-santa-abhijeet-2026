const TARGET_RMS = 0.25
const LOOP_CROSSFADE = 0.05

/**
 * Loopable pink noise (Paul Kellet's filter) — softer and warmer than white noise;
 * the raw material for whooshes and swirls.
 */
export function createNoiseBuffer(ctx: BaseAudioContext, seconds = 3): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const overlap = Math.min(length, Math.floor(ctx.sampleRate * LOOP_CROSSFADE))
  const raw = new Float32Array(length + overlap)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  let sumOfSquares = 0

  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.969 * b2 + white * 0.153852
    b3 = 0.8665 * b3 + white * 0.3104856
    b4 = 0.55 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.016898
    raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
    b6 = white * 0.115926
    sumOfSquares += raw[i] * raw[i]
  }

  const scale = TARGET_RMS / Math.sqrt(sumOfSquares / raw.length)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = raw[i] * scale
  // Fold the overflow back over the start so the loop point is seamless.
  for (let i = 0; i < overlap; i++) {
    const fade = i / overlap
    data[i] = (raw[i] * Math.sqrt(fade) + raw[length + i] * Math.sqrt(1 - fade)) * scale
  }
  return buffer
}
