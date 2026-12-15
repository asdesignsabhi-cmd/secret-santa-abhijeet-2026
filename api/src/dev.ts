/**
 * `npm run dev` stand-in for Azure: the same API (server.ts) over an in-memory
 * store, seeded from participants.csv / participants.xlsx in the project root
 * (git-ignored) or, without one, the fictional demo/sample-people.csv.
 *
 * Sign-in is simulated: every provider button opens a local page where you pick
 * who to test as. DEV_EMAIL pins one account; DEV_DRAW_OPEN=1 opens the draw.
 * Nothing here touches Azure, and changes last until the dev server restarts.
 */
import { existsSync, readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import { parseCsv, parseXlsx, rowsToPeople } from '../../src/lib/sheet.ts'
import { serializeCookie, sessionCookie } from './auth.ts'
import type { Provider } from './config.ts'
import { parseSettings } from './config.ts'
import { createMemoryStore, ensureState, slugify } from './core.ts'
import type { Participant } from './core.ts'
import { handleApi } from './server.ts'

type Middleware = (request: IncomingMessage, response: ServerResponse, next: () => void) => void

const DEV_COOKIE = 'santa-dev-principal'

function readSheet(root: string): { rows: string[][]; source: string } {
  for (const name of ['participants.csv', 'participants.xlsx']) {
    const path = join(root, name)
    if (!existsSync(path)) continue
    return { rows: name.endsWith('.csv') ? parseCsv(readFileSync(path, 'utf8')) : parseXlsx(readFileSync(path), unzipSync), source: name }
  }
  return { rows: parseCsv(readFileSync(join(root, 'demo/sample-people.csv'), 'utf8')), source: 'demo/sample-people.csv' }
}

function readConfig(root: string): unknown {
  try {
    return JSON.parse(readFileSync(join(root, 'santa.config.json'), 'utf8'))
  } catch {
    return {}
  }
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  let text = ''
  for await (const chunk of request) text += chunk
  return JSON.parse(text || 'null')
}

const devCookie = (request: IncomingMessage) => /(?:^|;\s*)santa-dev-principal=([^;]+)/.exec(request.headers.cookie ?? '')?.[1]

export async function createDevApi(root: string): Promise<{ middleware: Middleware; summary: string }> {
  // DEV_EMPTY=1 starts like a brand-new deployment: nobody on the list, setup not done.
  const empty = process.env.DEV_EMPTY === '1'
  const { rows, source } = empty ? { rows: [], source: 'nowhere (DEV_EMPTY)' } : readSheet(root)
  const { people } = empty ? { people: [] } : rowsToPeople(rows)
  const store = createMemoryStore(
    people.map(
      (person): Participant => ({
        id: slugify(person.name),
        name: person.name,
        ...(person.location ? { location: person.location } : {}),
        ...(person.email ? { email: person.email } : {}),
        aliases: [],
        source: 'sheet',
      }),
    ),
  )
  const now = new Date().toISOString()
  for (const person of people) if (person.wish) await store.putWish(slugify(person.name), { wish: person.wish, updatedAt: now })

  const settings = parseSettings(readConfig(root), process.env)
  // Locally the Google button opens the same pick-who-you-are page as the others.
  settings.google ??= { clientId: 'dev', clientSecret: 'dev' }
  const state = await ensureState(store)
  if (process.env.DEV_DRAW_OPEN === '1') await store.saveState({ ...state, drawOpen: true, locked: true })

  const fixed = process.env.DEV_EMAIL?.trim().toLowerCase() || null
  const accounts = people.filter((person) => person.email).map((person) => ({ name: person.name, email: person.email as string }))
  for (const admin of settings.admins) {
    if (admin.includes('@') && !accounts.some((account) => account.email === admin)) accounts.unshift({ name: 'Organiser', email: admin })
  }

  const middleware: Middleware = (request, response, next) => {
    const url = new URL(request.url ?? '/', 'http://dev.local')
    const path = url.pathname
    if (path.startsWith('/.auth/')) return void devAuth(path, url, request, response, accounts, fixed, store)
    if (path === '/api/auth/google') {
      response.writeHead(302, { location: `/.auth/login/google?post_login_redirect_uri=${encodeURIComponent(url.searchParams.get('redirect') ?? '/')}` })
      return void response.end()
    }
    if (!path.startsWith('/api/')) return next()

    // Mimic Static Web Apps: Microsoft and GitHub sign-ins arrive as the x-ms-client-principal header.
    const chosen = fixed ? JSON.stringify({ identityProvider: 'aad', userDetails: fixed }) : devCookie(request) ? decodeURIComponent(devCookie(request) as string) : null
    const principalHeader = chosen ? Buffer.from(chosen).toString('base64') : null

    void (async () => {
      const result = await handleApi(store, settings, {
        method: request.method ?? 'GET',
        url: request.url ?? '/',
        origin: `http://${request.headers.host ?? 'localhost'}`,
        header: (name) => (name === 'x-ms-client-principal' ? principalHeader : ((request.headers[name] as string | undefined) ?? null)),
        json: () => readBody(request),
      })
      if (!result) return next()
      response.writeHead(result.status, { ...result.headers, ...(result.cookies.length ? { 'set-cookie': result.cookies.map(serializeCookie) } : {}) })
      response.end(result.body)
    })()
  }

  const who = fixed ? `signed in as ${fixed} (DEV_EMAIL)` : 'sign in with any provider to pick who you are'
  return { middleware, summary: `${people.length} participants from ${source}, ${who}${process.env.DEV_DRAW_OPEN === '1' ? ', draw open (DEV_DRAW_OPEN)' : ''}` }
}

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] as string)

const LABELS: Record<string, string> = { aad: 'Microsoft', github: 'GitHub', google: 'Google' }

/** Local stand-in for the sign-in pages: choose which account (or any email / GitHub username) you're testing as. */
async function devAuth(
  path: string,
  url: URL,
  request: IncomingMessage,
  response: ServerResponse,
  accounts: { name: string; email: string }[],
  fixed: string | null,
  store: ReturnType<typeof createMemoryStore>,
) {
  const redirect = (location: string, cookies: string[] = []) => {
    response.writeHead(302, { location, 'cache-control': 'no-store', ...(cookies.length ? { 'set-cookie': cookies } : {}) })
    response.end()
  }
  const back = url.searchParams.get('post_login_redirect_uri') || url.searchParams.get('post_logout_redirect_uri') || '/'
  const safeBack = back.startsWith('/') && !back.startsWith('//') ? back : '/'

  if (path === '/.auth/logout') return redirect(safeBack, [`${DEV_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`])

  const provider = /^\/\.auth\/login\/(aad|github|google)$/.exec(path)?.[1]
  if (provider) {
    const chosen = url.searchParams.get('account')?.trim().toLowerCase()
    if (chosen && (provider === 'github' ? /^[a-z0-9-]{1,39}$/.test(chosen) : /^[^\s@]+@[^\s@]+$/.test(chosen))) {
      if (provider === 'google') {
        // Google sign-in is our own session cookie, exactly as in production.
        const { secret } = await ensureState(store)
        const principal = { id: chosen, email: chosen, provider: 'google' as Provider }
        return redirect(safeBack, [serializeCookie(sessionCookie(secret, principal, false)), `${DEV_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`])
      }
      const value = JSON.stringify({ identityProvider: provider, userDetails: chosen })
      return redirect(safeBack, [`${DEV_COOKIE}=${encodeURIComponent(value)}; Path=/; SameSite=Lax`])
    }
    const option = (account: { name: string; email: string }) =>
      `<li><a href="?account=${encodeURIComponent(account.email)}&post_login_redirect_uri=${encodeURIComponent(safeBack)}">${escape(account.name)} <small>${escape(account.email)}</small></a></li>`
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
    response.end(`<!doctype html><meta charset="utf-8"><title>Local sign-in</title>
<style>body{font:15px system-ui;background:#0b211c;color:#f4efe4;max-width:34rem;margin:3rem auto;padding:0 1rem}a{color:#f1d58a;text-decoration:none}li{margin:.45rem 0}small{color:#f4efe480;margin-left:.4rem}input,button{font:inherit;padding:.45rem .6rem;border-radius:.4rem;border:1px solid #f1d58a66;background:#0f2d26;color:inherit}</style>
<h1>Local ${LABELS[provider]} sign-in</h1>
<p>This stands in for ${LABELS[provider]} sign-in on your machine. Pick who to test as.${fixed ? ` <strong>DEV_EMAIL is set to ${escape(fixed)}, which overrides this.</strong>` : ''}</p>
${provider === 'github' ? '' : `<ul>${accounts.map(option).join('')}</ul>`}
<form><input type="hidden" name="post_login_redirect_uri" value="${escape(safeBack)}"><input name="account" ${provider === 'github' ? 'placeholder="github-username"' : 'type="email" placeholder="someone.new@example.com"'} required> <button>Sign in</button></form>
<p><small>${provider === 'github' ? 'GitHub sign-ins aren’t on the list by email — add them on the admin page or let them register.' : 'Use an email that isn’t on the list to try registering. The first person is the organiser (see santa.config.json).'}</small></p>`)
    return
  }

  if (path === '/.auth/me') {
    const raw = devCookie(request)
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    response.end(JSON.stringify({ clientPrincipal: raw ? JSON.parse(decodeURIComponent(raw)) : null }))
    return
  }

  response.writeHead(404)
  response.end()
}
