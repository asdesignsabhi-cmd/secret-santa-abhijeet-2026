export type EmployeeId = string

export interface Employee {
  id: EmployeeId
  name: string
  /** Name used in friendly copy, e.g. "Welcome back, Priya". */
  preferredName: string
  department: string
  /** Email — matched against the sign-in. */
  email?: string
  /** Other addresses the same person may sign in with (e.g. an alias at the same company). */
  aliases?: string[]
  location?: string
}

export type GiftCategory =
  | 'book'
  | 'mug'
  | 'candle'
  | 'plant'
  | 'music'
  | 'scarf'
  | 'stationery'
  | 'sweets'
  | 'game'
  | 'coffee'

export interface PriceRange {
  min?: number
  max: number
}

export interface WishlistItem {
  id: string
  name: string
  description: string
  /** Real product photo once the wishlist service is connected. */
  imageUrl?: string
  /** Used to pick a hand-drawn vignette when there is no photo. */
  category?: GiftCategory
  price?: PriceRange
  notes?: string
  link?: string
}

export interface Wishlist {
  employeeId: EmployeeId
  /** A short personal note from the recipient. */
  note?: string
  /** A free-text wish in the recipient's own words (from the organisers' sheet). */
  wish?: string
  items: WishlistItem[]
  updatedAt: string
}

export interface Assignment {
  giverId: EmployeeId
  recipientId: EmployeeId
  drawnAt: string
}

export type PostcardStamp = 'tree' | 'star' | 'snowflake' | 'bauble'

export interface ChristmasMessage {
  id: string
  from: string
  department: string
  message: string
  stamp: PostcardStamp
}

export type StageId =
  | 'landing'
  | 'village'
  | 'identify'
  | 'chamber'
  | 'reveal'
  | 'workshop'
  | 'finale'
  | 'post-office'
  | 'celebration'
  | 'how-it-works'
  | 'participants'
  | 'admin'

export type DestinationId = 'chamber' | 'workshop' | 'post-office' | 'celebration'

export type ShufflePhase = 'idle' | 'shuffling' | 'emerging' | 'done'

export type Quality = 'high' | 'medium' | 'low'

export type Layout = 'wide' | 'compact'
