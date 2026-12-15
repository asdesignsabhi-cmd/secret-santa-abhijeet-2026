import { useMemo, useSyncExternalStore } from 'react'
import { audioEngine } from './audioEngine'
import { rememberMusicChoice } from './autoplay'

export interface AudioControls {
  enabled: boolean
  toggle: () => void
  enable: () => Promise<void>
  disable: () => void
}

const subscribe = (onChange: () => void) => audioEngine.subscribe(onChange)
const getSnapshot = () => audioEngine.enabled
const getServerSnapshot = () => false

function enable(): Promise<void> {
  rememberMusicChoice(true)
  return audioEngine.enable()
}

function toggle(): void {
  const on = !audioEngine.enabled
  rememberMusicChoice(on)
  if (on) void audioEngine.enable()
  else audioEngine.disable()
}

/** Sound on/off state for the UI. Call `toggle`/`enable` from a click so the browser allows audio. */
export function useAudio(): AudioControls {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return useMemo(
    () => ({ enabled, toggle, enable, disable: audioEngine.disable }),
    [enabled],
  )
}
