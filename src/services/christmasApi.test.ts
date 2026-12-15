import { describe, expect, it } from 'vitest'
import { createMockChristmasApi, DRAW_CLOSED_MESSAGE } from './christmasApi'
import { createMemoryStore } from './storage'

describe('mock christmasApi', () => {
  it('stores a snowflake once and returns the same one forever', async () => {
    const store = createMemoryStore()
    let clock = new Date('2026-12-14T10:00:00Z')
    const api = createMockChristmasApi({ store, now: () => clock })

    expect(await api.getAssignment('emp-004')).toBeNull()
    const first = await api.drawSnowflake('emp-004')

    clock = new Date('2026-12-15T10:00:00Z')
    expect(await api.drawSnowflake('emp-004')).toEqual(first)

    const afterRefresh = createMockChristmasApi({ store, now: () => clock })
    expect(await afterRefresh.getAssignment('emp-004')).toEqual(first)
    expect(await afterRefresh.drawSnowflake('emp-004')).toEqual(first)
  })

  it('keeps a stored snowflake even if the draw seed later changes', async () => {
    const store = createMemoryStore()
    const first = await createMockChristmasApi({ store, seed: 'one' }).drawSnowflake('emp-010')
    const later = await createMockChristmasApi({ store, seed: 'two' }).drawSnowflake('emp-010')
    expect(later).toEqual(first)
  })

  it('rejects people who are not part of the draw', async () => {
    const api = createMockChristmasApi({ store: createMemoryStore() })
    await expect(api.drawSnowflake('stranger')).rejects.toThrow()
  })

  it('refuses new draws while closed but still returns snowflakes already drawn', async () => {
    const store = createMemoryStore()
    const drawn = await createMockChristmasApi({ store }).drawSnowflake('emp-004')

    const closed = createMockChristmasApi({ store, drawOpen: false })
    await expect(closed.drawSnowflake('emp-010')).rejects.toThrow(DRAW_CLOSED_MESSAGE)
    expect(await closed.getAssignment('emp-010')).toBeNull()
    expect(await closed.drawSnowflake('emp-004')).toEqual(drawn)
  })
})
