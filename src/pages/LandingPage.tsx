import { LandingHero } from '../components/experience/LandingHero'
import { SectionTransition } from '../components/ui/SectionTransition'

export function LandingPage() {
  return (
    <SectionTransition label="The Christmas Wonderland" className="overflow-hidden">
      <LandingHero />
    </SectionTransition>
  )
}
