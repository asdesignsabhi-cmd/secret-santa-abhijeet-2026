import { ChristmasPostOffice } from '../components/experience/ChristmasPostOffice'
import { SectionTransition } from '../components/ui/SectionTransition'

export function PostOfficePage() {
  return (
    <SectionTransition label="The Christmas Post Office">
      <ChristmasPostOffice />
    </SectionTransition>
  )
}
