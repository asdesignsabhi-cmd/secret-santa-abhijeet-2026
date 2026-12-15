/**
 * The whole API as one function from request to response, so Azure Functions
 * (index.ts) and the Vite dev server (dev.ts) serve exactly the same thing.
 */
import {
  clearSessionCookie,
  googleCallback,
  googleStart,
  parseCookies,
  principalFromHeader,
  principalFromSession,
  safeReturn,
  SESSION_COOKIE,
  sessionCookie,
  verifyInvite,
} from './auth.ts'
import type { Cookie, Principal } from './auth.ts'
import { ApiError, ensureState, joinWithCode } from './core.ts'
import type { Context, Settings, Store } from './core.ts'
import { routes } from './routes.ts'

export interface ApiRequest {
  method: string
  /** Path and query, e.g. `/api/me` or `/api/auth/invite?p=…`. */
  url: string
  /** Public origin of the site (scheme + host), used for redirects and invite links. */
  origin: string
  header(name: string): string | null | undefined
  json(): Promise<unknown>
}

export interface ApiResponse {
  status: number
  headers: Record<string, string>
  cookies: Cookie[]
  body?: string
}

const NO_STORE = { 'cache-control': 'no-store' }

const json = (status: number, body: unknown, cookies: Cookie[] = []): ApiResponse => ({
  status,
  headers: { ...NO_STORE, 'content-type': 'application/json; charset=utf-8' },
  cookies,
  body: JSON.stringify(body),
})

const redirect = (location: string, cookies: Cookie[] = []): ApiResponse => ({ status: 302, headers: { ...NO_STORE, location }, cookies })

const failurePage = (message: string) => `/#signin-error=${encodeURIComponent(message)}`

/** Resolves the signed-in person: Static Web Apps' header first, then our own session cookie. */
function resolvePrincipal(request: ApiRequest, settings: Settings, secret: string): Principal | null {
  return (
    principalFromHeader(request.header('x-ms-client-principal'), settings.providers) ??
    principalFromSession(secret, parseCookies(request.header('cookie'))[SESSION_COOKIE], settings.providers)
  )
}

async function authRoute(path: string, query: URLSearchParams, request: ApiRequest, ctx: Context): Promise<ApiResponse | null> {
  const secure = request.origin.startsWith('https:')
  const { settings, state } = ctx

  if (path === 'auth/logout') return redirect(`/.auth/logout?post_logout_redirect_uri=${encodeURIComponent('/')}`, [clearSessionCookie(secure)])

  if (path === 'auth/google' && request.method === 'GET') {
    if (!settings.providers.includes('google') || !settings.google) return redirect(failurePage('Google sign-in isn’t set up for this event.'))
    const start = googleStart(settings, request.origin, safeReturn(query.get('redirect')))
    return redirect(start.location, [start.cookie])
  }

  if (path === 'auth/google/callback' && request.method === 'GET') {
    try {
      const done = await googleCallback(settings, request.origin, query, parseCookies(request.header('cookie')))
      return redirect(done.returnTo, [done.clear, sessionCookie(state.secret, done.principal, secure)])
    } catch (error) {
      return redirect(failurePage((error as Error).message))
    }
  }

  if (path === 'auth/invite' && request.method === 'GET') {
    const id = query.get('p') ?? ''
    const participant = settings.providers.includes('invite') && verifyInvite(state.secret, id, query.get('t') ?? '') ? await ctx.store.getParticipant(id) : null
    if (!participant) return redirect(failurePage('That invite link isn’t valid any more — ask the organiser for a new one.'))
    const principal: Principal = { id: `invite:${participant.id}`, name: participant.name, provider: 'invite' }
    return redirect('/#/village', [sessionCookie(state.secret, principal, secure)])
  }

  if (path === 'auth/join' && request.method === 'POST') {
    const participant = await joinWithCode(ctx, await request.json().catch(() => null))
    const principal: Principal = { id: `invite:${participant.id}`, name: participant.name, provider: 'invite' }
    return json(200, { id: participant.id, name: participant.name }, [sessionCookie(state.secret, principal, secure)])
  }

  return null
}

export async function handleApi(store: Store, settings: Settings, request: ApiRequest): Promise<ApiResponse | null> {
  const url = new URL(request.url, 'http://local')
  if (!url.pathname.startsWith('/api/')) return null
  const path = url.pathname.slice('/api/'.length).replace(/\/+$/, '')

  try {
    const state = await ensureState(store)
    const ctx: Context = { store, settings, state, principal: resolvePrincipal(request, settings, state.secret), origin: request.origin }

    if (path.startsWith('auth/')) {
      const response = await authRoute(path, url.searchParams, request, ctx)
      if (response) return response
    }

    const route = routes.find((candidate) => candidate.path === path)
    if (!route) return json(404, { error: 'Not found.' })
    if (route.method !== request.method) return json(405, { error: 'Method not allowed.' })
    const body = request.method === 'GET' ? null : await request.json().catch(() => null)
    return json(200, await route.handler(ctx, body))
  } catch (error) {
    if (error instanceof ApiError) return json(error.status, { error: error.message })
    console.error(error)
    return json(500, { error: 'Something went wrong in the village. Please try again.' })
  }
}

/** The public origin behind Static Web Apps' proxy (or an explicit `PUBLIC_URL`). */
export function publicOrigin(url: string, header: (name: string) => string | null | undefined, configured?: string): string {
  if (configured) return configured.replace(/\/+$/, '')
  const original = header('x-ms-original-url')
  if (original) {
    try {
      return new URL(original).origin
    } catch {
      // Fall through to the forwarded headers.
    }
  }
  const host = header('x-forwarded-host') ?? header('host')
  if (host) return `${header('x-forwarded-proto') ?? new URL(url).protocol.replace(':', '')}://${host.split(',')[0]?.trim()}`
  return new URL(url).origin
}
