const BRIGHT_HZ = 9000
const DARK_HZ = 2200
const PRE_DELAY = 0.015
const ONSET = 0.02
const BLOCK = 256

/**
 * A synthetic stereo hall: decorrelated noise with an exponential decay (−60 dB at the end)
 * that also darkens as it fades, the way a soft, snowy room soaks up the highs first.
 */
export function createImpulseResponse(ctx: BaseAudioContext, seconds = 3.5): AudioBuffer {
  const rate = ctx.sampleRate
  const length = Math.max(2, Math.floor(rate * seconds))
  const preDelay = Math.min(length - 1, Math.floor(rate * PRE_DELAY))
  const tail = length - preDelay
  const onset = Math.min(tail, Math.max(1, Math.floor(rate * ONSET)))
  const decayPerSample = Math.exp(Math.log(0.001) / tail)
  const buffer = ctx.createBuffer(2, length, rate)
  let seed = (Math.random() * 0xffffffff) | 1

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    let level = 1
    let smoothed = 0
    for (let start = 0; start < tail; start += BLOCK) {
      // A one-pole low-pass whose cutoff glides down block by block.
      const cutoff = BRIGHT_HZ * (DARK_HZ / BRIGHT_HZ) ** (start / tail)
      const coefficient = 1 - Math.exp((-2 * Math.PI * cutoff) / rate)
      const end = Math.min(tail, start + BLOCK)
      for (let n = start; n < end; n++) {
        // xorshift32 white noise: far cheaper than Math.random() in a loop this hot.
        seed ^= seed << 13
        seed ^= seed >>> 17
        seed ^= seed << 5
        smoothed += coefficient * (seed / 2147483648 - smoothed)
        data[preDelay + n] = smoothed * level
        level *= decayPerSample
      }
    }
    for (let n = 0; n < onset; n++) data[preDelay + n] *= n / onset
  }
  return buffer
}
