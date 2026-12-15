import { SnowflakeChamber } from '../components/experience/SnowflakeChamber'
import { SectionTransition } from '../components/ui/SectionTransition'

export function SnowflakePage() {
  return (
    <SectionTransition label="The Snowflake Chamber">
      <SnowflakeChamber />
    </SectionTransition>
  )
}
