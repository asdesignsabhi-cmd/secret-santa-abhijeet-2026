import { ParticipantsBoard } from '../components/experience/ParticipantsBoard'
import { SectionTransition } from '../components/ui/SectionTransition'

export function ParticipantsPage() {
  return (
    <SectionTransition label="Participants">
      <ParticipantsBoard />
    </SectionTransition>
  )
}
