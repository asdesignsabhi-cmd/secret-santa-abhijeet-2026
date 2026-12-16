/** Storage shapes shared by the API rules, the Table store and the dev server. */
export interface Participant {
  id: string
  name: string
  location?: string
  /** Email from the organiser's list, or the sign-in of someone who added themselves. */
  email?: string
  /** Other sign-ins linked to this participant (e.g. a second address, or `github:octocat`). */
  aliases: string[]
  /** `sheet` when the organiser added them, `self` when they registered themselves. */
  source: 'sheet' | 'self'
  /** First time a sign-in was linked to this entry; after that nobody else can claim it. */
  linkedAt?: string
  joinedAt?: string
  /**
   * Added by the organiser after the draw opened. Left out of the computed circle (so
   * nobody else's pairing moves) and spliced in with pre-stored draws instead.
   */
  lateJoin?: boolean
  /** Optimistic-concurrency tag from storage. */
  etag?: string
}

export interface Wish {
  wish: string
  updatedAt: string
}

export interface Draw {
  giverId: string
  recipientId: string
  drawnAt: string
}

/** Runtime state the organiser changes from the admin page. */
export interface EventState {
  drawOpen: boolean
  /** Set the first time the draw opens. From then on the circle is fixed: no self-registration, no removals. */
  locked: boolean
  /** Shared code that lets people without a sign-in provider register (invite mode). Empty disables it. */
  joinCode: string
  /** Secret seed for the circle. Participant ids are public, so a known seed would reveal every pairing. */
  seed: string
  /** Signs session cookies and personal invite links. */
  secret: string
  /** The organiser's event details from the setup form (JSON), layered over santa.config.json. Empty until set up. */
  event: string
  /** Pairs who mustn't draw each other (JSON `[idA, idB][]`), set before the draw opens. */
  exclusions: string
  etag?: string
}

export interface Store {
  listParticipants(): Promise<Participant[]>
  getParticipant(id: string): Promise<Participant | null>
  /** Resolves `false` when the id is already taken. */
  createParticipant(participant: Participant): Promise<boolean>
  /** Resolves `false` when the entry changed since it was read (etag mismatch). */
  updateParticipant(participant: Participant): Promise<boolean>
  deleteParticipant(id: string): Promise<void>
  getWish(id: string): Promise<Wish | null>
  putWish(id: string, wish: Wish): Promise<void>
  listWishes(): Promise<(Wish & { id: string })[]>
  getDraw(giverId: string): Promise<Draw | null>
  listDraws(): Promise<Draw[]>
  /** Resolves `false` when this giver has already drawn. */
  createDraw(draw: Draw): Promise<boolean>
  /** Stamps `drawnAt` on a reserved draw when its giver draws. */
  markDrawn(draw: Draw): Promise<void>
  getState(): Promise<EventState | null>
  /** Creates the state when `etag` is absent; resolves `false` on a conflict. */
  saveState(state: EventState): Promise<boolean>
}
