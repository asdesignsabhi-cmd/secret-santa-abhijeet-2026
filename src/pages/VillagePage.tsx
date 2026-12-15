import { VillageNavigation } from '../components/experience/VillageNavigation'
import { SectionTransition } from '../components/ui/SectionTransition'

export function VillagePage() {
  return (
    <SectionTransition label="The Christmas Village">
      <VillageNavigation />
    </SectionTransition>
  )
}
