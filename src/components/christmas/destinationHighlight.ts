import { createContext, useContext } from 'react'
import type { RefObject } from 'react'

export const HighlightContext = createContext<RefObject<number> | null>(null)

/** 0–1 highlight amount of the destination a building belongs to. */
export function useDestinationHighlight(): RefObject<number> | undefined {
  return useContext(HighlightContext) ?? undefined
}
