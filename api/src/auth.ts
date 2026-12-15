/**
 * Who is asking. Two sources, both verified server-side:
 * - Microsoft and GitHub sign-in are handled by Static Web Apps, which passes the
 *   user in the `x-ms-client-principal` header (it strips any copy sent by the browser).
 * - Google sign-in and invite links are handled here and kept in a signed,
 *   HTTP-only session cookie, so they work on the Static Web Apps Free plan.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Provider, Settings } from './config.ts'

export interface Principal {
  /** Identity key matched against the participant list: an email, `github:username` or `invite:participant-id`. */
  id: string
  email?: string
  name?: string
  provider: Provider
}

export const SESSION_COOKIE = 'santa_session'
const OAUTH_COOKIE = 'santa_oauth'
const SESSION_DAYS = 60

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const tidy = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '')

export const randomToken = (bytes = 24) => randomBytes(bytes).toString('base64url')

function sign(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('base64url')
}

function same(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function parseCookies(header: string | null | undefined): Record<string, string> {
  const cookies: Record<string, string> = {}
  for (const part of (header ?? '').split(';')) {
    const index = part.indexOf('=')
    if (index < 1) continue
    try {
      cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim())
    } catch {
      // Ignore cookies that aren't ours and aren't URI-encoded.
    }
  }
  return cookies
}

/** Every cookie we set is HTTP-only, site-wide and SameSite=Lax. */
export interface Cookie {
  name: string
  value: string
  maxAge: number
  secure: boolean
}

const cookie = (name: string, value: string, maxAge: number, secure: boolean): Cookie => ({ name, value, maxAge, secure })

export const serializeCookie = ({ name, value, maxAge, secure }: Cookie) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`

/** A path on this site to return to after sign-in; anything else falls back to `/`. */
export function safeReturn(value: string | null | undefined): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/'
}

/** Reads the header Static Web Apps adds for Microsoft and GitHub sign-ins. */
export function principalFromHeader(header: string | null | undefined, providers: Provider[]): Principal | null {
  if (!header) return null
  try {
    const decoded = JSON.parse(Buffer.from(header, 'base64').toString('utf8')) as {
      identityProvider?: unknown
      userDetails?: unknown
      claims?: { typ?: string; val?: string }[]
    }
    const claims = Array.isArray(decoded.claims) ? decoded.claims : []
    const claim = (...types: string[]) => claims.find((item) => item.typ && types.includes(item.typ))?.val
    const name = tidy(claim('name'))
    const details = tidy(decoded.userDetails)

    if (decoded.identityProvider === 'github') {
      if (!providers.includes('github') || !/^[a-z0-9-]{1,39}$/i.test(details)) return null
      return { id: `github:${details.toLowerCase()}`, name: name || details, provider: 'github' }
    }
    if (decoded.identityProvider !== undefined && decoded.identityProvider !== 'aad') return null
    if (!providers.includes('microsoft')) return null
    const email = tidy(details || claim('preferred_username', 'email', 'upn')).toLowerCase()
    if (!EMAIL.test(email)) return null
    return { id: email, email, ...(name ? { name } : {}), provider: 'microsoft' }
  } catch {
    return null
  }
}

interface SessionPayload {
  id: string
  email?: string
  name?: string
  provider: Provider
  exp: number
}

export function sessionCookie(secret: string, principal: Principal, secure: boolean): Cookie {
  const payload: SessionPayload = { ...principal, exp: Date.now() + SESSION_DAYS * 86_400_000 }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return cookie(SESSION_COOKIE, `${body}.${sign(secret, body)}`, SESSION_DAYS * 86_400, secure)
}

export const clearSessionCookie = (secure: boolean) => cookie(SESSION_COOKIE, '', 0, secure)

export function principalFromSession(secret: string, value: string | undefined, providers: Provider[]): Principal | null {
  if (!value) return null
  const [body, signature] = value.split('.')
  if (!body || !signature || !same(signature, sign(secret, body))) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (typeof payload.exp !== 'number' || payload.exp < Date.now() || !providers.includes(payload.provider)) return null
    return { id: payload.id, provider: payload.provider, ...(payload.email ? { email: payload.email } : {}), ...(payload.name ? { name: payload.name } : {}) }
  } catch {
    return null
  }
}

/** Personal invite links: whoever holds the link signs in as that participant. */
export const inviteToken = (secret: string, participantId: string) => sign(secret, `invite:${participantId}`).slice(0, 32)

export function verifyInvite(secret: string, participantId: string, token: string): boolean {
  return Boolean(participantId && token) && same(token, inviteToken(secret, participantId))
}

export const inviteLink = (origin: string, secret: string, participantId: string) =>
  `${origin}/api/auth/invite?p=${encodeURIComponent(participantId)}&t=${inviteToken(secret, participantId)}`

// Google sign-in (OpenID Connect authorization-code flow).

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token'

export function googleStart(settings: Settings, origin: string, returnTo: string): { location: string; cookie: Cookie } {
  if (!settings.google) throw new Error('Google sign-in isn’t configured.')
  const state = randomToken(18)
  const params = new URLSearchParams({
    client_id: settings.google.clientId,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })
  // A hint only — the domain is enforced again when the API checks who may take part.
  if (settings.domains.length === 1) params.set('hd', settings.domains[0] as string)
  return {
    location: `${GOOGLE_AUTH}?${params}`,
    cookie: cookie(OAUTH_COOKIE, Buffer.from(`${state}|${safeReturn(returnTo)}`).toString('base64url'), 600, origin.startsWith('https:')),
  }
}

export async function googleCallback(
  settings: Settings,
  origin: string,
  query: URLSearchParams,
  cookies: Record<string, string>,
  fetcher: typeof fetch = fetch,
): Promise<{ principal: Principal; returnTo: string; clear: Cookie }> {
  if (!settings.google) throw new Error('Google sign-in isn’t configured.')
  const [state, returnTo] = Buffer.from(cookies[OAUTH_COOKIE] ?? '', 'base64url').toString('utf8').split('|')
  const code = query.get('code')
  if (!state || !code || !same(state, query.get('state') ?? '')) throw new Error('That sign-in link has expired. Please try again.')

  const response = await fetcher(GOOGLE_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: settings.google.clientId,
      client_secret: settings.google.clientSecret,
      redirect_uri: `${origin}/api/auth/google/callback`,
      grant_type: 'authorization_code',
    }),
  })
  const tokens = (await response.json().catch(() => ({}))) as { id_token?: string }
  if (!response.ok || !tokens.id_token) throw new Error('Google didn’t confirm the sign-in. Please try again.')

  // The ID token came straight from Google's token endpoint over TLS, so its claims can be trusted without
  // re-checking the signature (OpenID Connect Core §3.1.3.7); audience, issuer and expiry are still checked.
  const claims = JSON.parse(Buffer.from(tokens.id_token.split('.')[1] ?? '', 'base64url').toString('utf8')) as {
    aud?: string
    iss?: string
    exp?: number
    email?: string
    email_verified?: boolean
    name?: string
  }
  const email = tidy(claims.email).toLowerCase()
  const valid =
    claims.aud === settings.google.clientId &&
    (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com') &&
    typeof claims.exp === 'number' &&
    claims.exp * 1000 > Date.now() &&
    claims.email_verified === true &&
    EMAIL.test(email)
  if (!valid) throw new Error('Google didn’t confirm a verified email address.')
  const name = tidy(claims.name)
  return {
    principal: { id: email, email, ...(name ? { name } : {}), provider: 'google' },
    returnTo: safeReturn(returnTo),
    clear: cookie(OAUTH_COOKIE, '', 0, origin.startsWith('https:')),
  }
}
