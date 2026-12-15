import { CelebrationDetails } from '../components/experience/CelebrationDetails'
import { SectionTransition } from '../components/ui/SectionTransition'

export function CelebrationPage() {
  return (
    <SectionTransition label="The Celebration Square">
      <CelebrationDetails />
    </SectionTransition>
  )
}
