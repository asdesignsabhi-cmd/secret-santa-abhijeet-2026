import { useEffect, useReducer } from 'react'
import { christmasApi } from '../services/christmasApi'
import { useExperience } from './experience'
import type { Employee, Wishlist } from '../types'

interface RecipientData {
  recipient: Employee | null
  wishlist: Wishlist | null
}

const cache = new Map<string, RecipientData>()

/** The signed-in giver's recipient and their wishlist — never anybody else's. */
export function useRecipient(): RecipientData & { loading: boolean } {
  const recipientId = useExperience((state) => state.assignment?.recipientId)
  const [, refresh] = useReducer((count: number) => count + 1, 0)

  useEffect(() => {
    if (!recipientId || cache.has(recipientId)) return
    let alive = true
    Promise.all([christmasApi.getEmployee(recipientId), christmasApi.getWishlist(recipientId)]).then(
      ([recipient, wishlist]) => {
        cache.set(recipientId, { recipient, wishlist })
        if (alive) refresh()
      },
    )
    return () => {
      alive = false
    }
  }, [recipientId])

  const data = recipientId ? cache.get(recipientId) : undefined
  return {
    recipient: data?.recipient ?? null,
    wishlist: data?.wishlist ?? null,
    loading: Boolean(recipientId && !data),
  }
}
