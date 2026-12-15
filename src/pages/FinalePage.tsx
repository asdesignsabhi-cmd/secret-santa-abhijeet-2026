import { ChristmasFinale } from '../components/experience/ChristmasFinale'
import { SectionTransition } from '../components/ui/SectionTransition'

export function FinalePage() {
  return (
    <SectionTransition label="Christmas finale">
      <ChristmasFinale />
    </SectionTransition>
  )
}
