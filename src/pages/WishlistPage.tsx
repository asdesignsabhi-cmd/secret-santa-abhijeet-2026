import { WishlistWorkshop } from '../components/experience/WishlistWorkshop'
import { SectionTransition } from '../components/ui/SectionTransition'

export function WishlistPage() {
  return (
    <SectionTransition label="The Gift Workshop">
      <WishlistWorkshop />
    </SectionTransition>
  )
}
