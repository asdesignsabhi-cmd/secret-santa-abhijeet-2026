import { useCallback, useEffect, useRef, useState } from 'react'
import { audioEngine } from '../../audio/audioEngine'
import { EMERGE_SECONDS, SHUFFLE_SECONDS } from '../christmas/worldSignals'
import { christmasApi } from '../../services/christmasApi'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

/**
 * Orchestrates the shuffle: the bowl swirls, the draw happens in parallel, one
 * special snowflake rises out, and a golden flash carries us to the reveal.
 */
export function useShuffle() {
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const start = useCallback(async ({ replay = false }: { replay?: boolean } = {}) => {
    const store = useExperience.getState()
    const employee = store.employee
    if (!employee || running.current) return
    running.current = true
    setError(null)

    try {
      const draw = store.assignment ? Promise.resolve(store.assignment) : christmasApi.drawSnowflake(employee.id)

      if (!replay) {
        store.setShufflePhase('shuffling')
        audioEngine.playShuffle(SHUFFLE_SECONDS * 1000)
        await wait(SHUFFLE_SECONDS * 1000)
      }

      const [assignment] = await Promise.all([draw, (async () => {
        useExperience.getState().setShufflePhase('emerging')
        await wait(EMERGE_SECONDS * 1000 - 380)
      })()])

      if (!mounted.current) return
      useExperience.getState().setAssignment(assignment)
      useExperience.setState({ flash: true })
      audioEngine.playReveal()
      await wait(420)
      navigate('reveal')
      useExperience.getState().setShufflePhase('done')
      await wait(900)
      useExperience.setState({ flash: false })
    } catch (reason) {
      useExperience.getState().setShufflePhase('idle')
      useExperience.setState({ flash: false })
      if (mounted.current) {
        setError(reason instanceof Error ? reason.message : 'The snowflakes got a little tangled. Please try again.')
      }
    } finally {
      running.current = false
    }
  }, [])

  return { start, error }
}

