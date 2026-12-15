import { app } from '@azure/functions'
import type { HttpRequest, HttpResponseInit } from '@azure/functions'
import { settingsFromEnv } from './config.ts'
import type { Store } from './core.ts'
import { handleApi, publicOrigin } from './server.ts'
import { createTableStore } from './tableStore.ts'

/**
 * One catch-all HTTP function under /api, served by Static Web Apps' managed Functions.
 *
 * App settings: STORAGE_CONNECTION_STRING, SANTA_CONFIG (JSON from santa.config.json),
 * optional GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET and PUBLIC_URL.
 */
let store: (Store & { ensureTable(): Promise<void> }) | null = null
let ready: Promise<void> | null = null

async function getStore(): Promise<Store> {
  const connection = process.env.STORAGE_CONNECTION_STRING
  if (!connection) throw new Error('STORAGE_CONNECTION_STRING is not set.')
  store ??= createTableStore(connection)
  await (ready ??= store.ensureTable())
  return store
}

app.http('api', {
  methods: ['GET', 'POST', 'PUT'],
  route: '{*path}',
  authLevel: 'anonymous',
  handler: async (request: HttpRequest, context): Promise<HttpResponseInit> => {
    try {
      const url = new URL(request.url)
      const header = (name: string) => request.headers.get(name)
      const response = await handleApi(await getStore(), settingsFromEnv(process.env), {
        method: request.method,
        url: url.pathname + url.search,
        origin: publicOrigin(request.url, header, process.env.PUBLIC_URL),
        header,
        json: () => request.json(),
      })
      if (!response) return { status: 404 }
      return {
        status: response.status,
        headers: response.headers,
        cookies: response.cookies.map(({ name, value, maxAge, secure }) => ({ name, value, maxAge, secure, path: '/', httpOnly: true, sameSite: 'Lax' as const })),
        body: response.body,
      }
    } catch (error) {
      context.error(error)
      return { status: 503, jsonBody: { error: 'The village records aren’t connected yet.' }, headers: { 'cache-control': 'no-store' } }
    }
  },
})
