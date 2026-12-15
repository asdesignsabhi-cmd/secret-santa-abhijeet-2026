import { Component, Suspense, lazy } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { Snowfall } from './components/christmas/Snowfall'
import { SiteNav } from './components/ui/SiteNav'
import { BackToVillage } from './components/ui/BackToVillage'
import { SignInScreen } from './components/ui/SignInScreen'
import { IntroCurtain, SceneDip } from './components/ui/SectionTransition'
import { SparkleLayer } from './components/ui/SparkleLayer'
import { RevealFlash } from './components/experience/ShuffleAnimation'
import { LandingPage } from './pages/LandingPage'
import { VillagePage } from './pages/VillagePage'
import { EmployeePage } from './pages/EmployeePage'
import { SnowflakePage } from './pages/SnowflakePage'
import { RevealPage } from './pages/RevealPage'
import { WishlistPage } from './pages/WishlistPage'
import { FinalePage } from './pages/FinalePage'
import { PostOfficePage } from './pages/PostOfficePage'
import { CelebrationPage } from './pages/CelebrationPage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { ParticipantsPage } from './pages/ParticipantsPage'
import { AdminPage } from './pages/AdminPage'
import { useExperience } from './state/experience'
import { useBootstrap } from './state/useBootstrap'
import type { StageId } from './types'

const World = lazy(() => import('./components/christmas/World'))

const pages: Record<StageId, () => ReactNode> = {
  landing: LandingPage,
  village: VillagePage,
  identify: EmployeePage,
  chamber: SnowflakePage,
  reveal: RevealPage,
  workshop: WishlistPage,
  finale: FinalePage,
  'post-office': PostOfficePage,
  celebration: CelebrationPage,
  'how-it-works': HowItWorksPage,
  participants: ParticipantsPage,
  admin: AdminPage,
}

/** If WebGL is unavailable the experience still works on the illustrated backdrop. */
class WorldBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    useExperience.setState({ worldReady: true })
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  useBootstrap()
  const stage = useExperience((state) => state.stage)
  const hydrated = useExperience((state) => state.hydrated)
  const connection = useExperience((state) => state.connection)
  const config = useExperience((state) => state.config)
  const Page = pages[stage]

  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-forest-900 bg-[radial-gradient(ellipse_at_50%_70%,#1d4436,#0b211c_70%)]"
      />
      <WorldBoundary>
        <Suspense fallback={null}>
          <World />
        </Suspense>
      </WorldBoundary>
      <Snowfall />
      <SceneDip />
      <SiteNav />
      <BackToVillage />
      {connection !== 'ok' && <SignInScreen connection={connection} config={config} />}

      <main className="pointer-events-none fixed inset-0 z-20">
        <AnimatePresence mode="wait">{hydrated && <Page key={stage} />}</AnimatePresence>
      </main>

      <div aria-hidden="true" className="grain" />
      <RevealFlash />
      <SparkleLayer />
      <IntroCurtain />
    </MotionConfig>
  )
}
