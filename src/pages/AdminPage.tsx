import { AdminPanel } from '../components/experience/AdminPanel'
import { SectionTransition } from '../components/ui/SectionTransition'

export function AdminPage() {
  return (
    <SectionTransition label="Organiser">
      <AdminPanel />
    </SectionTransition>
  )
}
