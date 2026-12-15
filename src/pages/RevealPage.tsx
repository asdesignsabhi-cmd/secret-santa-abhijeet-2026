import { RecipientReveal } from '../components/experience/RecipientReveal'
import { SectionTransition } from '../components/ui/SectionTransition'

export function RevealPage() {
  return (
    <SectionTransition label="The big reveal">
      <RecipientReveal />
    </SectionTransition>
  )
}
