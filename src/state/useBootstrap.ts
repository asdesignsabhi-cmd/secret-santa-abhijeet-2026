import { useEffect } from 'react'
import { hydrateExperience, setForStage, useExperience } from './experience'
import { startRouter } from './router'
import { detectLayout } from '../lib/device'
import { audioEngine } from '../audio/audioEngine'

/** Dips the screen to evergreen while the 3D world swaps between sets. */
function useSetTransitions() {
  useEffect(() => {
    let timers: number[] = []
    const clear = () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers = []
    }

    const unsubscribe = useExperience.subscribe((state, previous) => {
      if (state.stage === previous.stage) return
      const required = setForStage(state.stage)
      if (required === state.activeSet && !state.dipping) return

      clear()
      audioEngine.playWhoosh()
      useExperience.setState({ dipping: true })
      timers.push(
        window.setTimeout(
          () => {
            useExperience.setState({ activeSet: setForStage(useExperience.getState().stage) })
            timers.push(window.setTimeout(() => useExperience.setState({ dipping: false }), 420))
          },
          state.reducedMotion ? 60 : 640,
        ),
      )
    })

    return () => {
      unsubscribe()
      clear()
    }
  }, [])
}

/** Restores the session, starts routing and keeps layout/motion preferences in sync. */
export function useBootstrap() {
  useSetTransitions()

  useEffect(() => {
    let cancelled = false
    let stopRouter = () => {}

    hydrateExperience()
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return
        stopRouter = startRouter()
        // Render only once the route is known, so deep links never flash the landing page.
        useExperience.setState({ hydrated: true })
      })

    const onResize = () => {
      const layout = detectLayout()
      if (layout !== useExperience.getState().layout) useExperience.getState().setLayout(layout)
    }
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotionChange = () => useExperience.getState().setReducedMotion(motionQuery.matches)

    window.addEventListener('resize', onResize)
    motionQuery.addEventListener('change', onMotionChange)

    return () => {
      cancelled = true
      stopRouter()
      window.removeEventListener('resize', onResize)
      motionQuery.removeEventListener('change', onMotionChange)
    }
  }, [])
}
