import type { EmployeeId } from '../types'
import { createLocalStore } from './storage'
import type { AsyncStore } from './storage'

/**
 * Remembers who is using the experience in this browser. Who someone *is*
 * comes from their sign-in; this only keeps their place in the story.
 */
export interface SessionRecord {
  employeeId: EmployeeId
  identifiedAt: string
  missionAcceptedAt?: string
}

const SESSION_KEY = 'session'
let store: AsyncStore | null = null

const active = () => (store ??= createLocalStore())

export function loadSession(): Promise<SessionRecord | null> {
  return active().get<SessionRecord>(SESSION_KEY)
}

export function saveSession(record: SessionRecord): Promise<void> {
  return active().set(SESSION_KEY, record)
}

export function clearSession(): Promise<void> {
  return active().delete(SESSION_KEY)
}
