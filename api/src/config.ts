/**
 * Reads the organiser's settings. `santa.config.json` (repo root) is the single
 * source: the deploy script sends its `event`, `messages` and `auth` sections to
 * the API as the `SANTA_CONFIG` app setting, and the dev server reads the file directly.
 */
export const PROVIDERS = ['microsoft', 'google', 'github', 'invite'] as const
export type Provider = (typeof PROVIDERS)[number]

export interface Settings {
  /** `event` and `messages`, passed to the browser as-is (it validates them itself). */
  public: { event: Record<string, unknown>; messages?: unknown }
  providers: Provider[]
  /** Email domains that may sign in and register themselves. Empty allows any account. */
  domains: string[]
  /** Organisers: sign-in emails (or `github:username`) that can open the admin page. */
  admins: string[]
  /** Whether people who aren't on the organiser's list can add themselves. */
  selfRegistration: boolean
  google: { clientId: string; clientSecret: string } | null
}

const list = (value: unknown) =>
  (Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [])
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

export function parseSettings(config: unknown, env: Record<string, string | undefined> = {}): Settings {
  const root = record(config)
  const auth = record(root.auth)
  const providers = list(auth.providers).filter((item): item is Provider => (PROVIDERS as readonly string[]).includes(item))
  const google = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } : null
  return {
    public: { event: record(root.event), ...(root.messages ? { messages: root.messages } : {}) },
    providers: providers.length ? [...new Set(providers)] : ['microsoft'],
    domains: list(auth.allowedDomains).map((domain) => domain.replace(/^@/, '')),
    admins: list(auth.admins),
    selfRegistration: auth.selfRegistration !== false,
    google,
  }
}

/** Settings from the `SANTA_CONFIG` app setting. A malformed value falls back to defaults rather than breaking the app. */
export function settingsFromEnv(env: Record<string, string | undefined>): Settings {
  let config: unknown
  try {
    config = JSON.parse(env.SANTA_CONFIG || '{}')
  } catch {
    config = {}
  }
  return parseSettings(config, env)
}
