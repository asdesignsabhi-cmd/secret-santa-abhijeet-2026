import { EmployeeSelector } from '../components/experience/EmployeeSelector'
import { SectionTransition } from '../components/ui/SectionTransition'

export function EmployeePage() {
  return (
    <SectionTransition label="Enter the celebration">
      <EmployeeSelector />
    </SectionTransition>
  )
}
