/**
 * Publishes dist/ and the API (dist-api/) to Azure Static Web Apps, with table
 * storage for the participant list. Everything comes from santa.config.json.
 *
 *   npm run deploy:azure                 build + deploy (creates the app on first run)
 *   npm run deploy:azure -- --login      sign in to Azure first (device code; automatic when you aren't signed in)
 *
 * Google sign-in also needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the environment
 * (or a git-ignored .env file) — see the README.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { az, config, settings, signedIn, signIn, storageConnection, subscription } from './azure-cli.ts'

const SWA_CLI = '@azure/static-web-apps-cli@2.1.0'
const API_NODE_VERSION = '20'
const login = process.argv.includes('--login')
const root = process.cwd()

const log = (message: string) => console.log(`  ${message}`)

/** KEY=value lines from a git-ignored .env file, if there is one. */
function dotenv(): Record<string, string> {
  const path = join(root, '.env')
  if (!existsSync(path)) return {}
  return Object.fromEntries(
    readFileSync(path, 'utf8')
      .split('\n')
      .map((line) => /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line))
      .filter((match): match is RegExpExecArray => Boolean(match))
      .map((match) => [match[1], match[2]!.replace(/^(['"])(.*)\1$/, '$2')]),
  )
}

const secrets = { ...dotenv(), ...process.env }
const auth = (config.auth ?? {}) as { providers?: string[] }
const providers = auth.providers?.length ? auth.providers : ['microsoft']

/**
 * The whole site is public: the app shows its own sign-in screen and the API checks
 * every request. Built-in sign-ins the organiser didn't enable are switched off.
 */
function writeSwaConfig(): string {
  const blocked = ['twitter', ...(providers.includes('microsoft') ? [] : ['aad']), ...(providers.includes('github') ? [] : ['github'])]
  const swa = {
    platform: { apiRuntime: `node:${API_NODE_VERSION}` },
    routes: [
      ...blocked.map((provider) => ({ route: `/.auth/login/${provider}`, statusCode: 404 })),
      { route: '/assets/*', headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      { route: '/index.html', headers: { 'cache-control': 'no-cache' } },
    ],
    globalHeaders: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  }
  const dir = join(root, '.deploy')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'staticwebapp.config.json'), `${JSON.stringify(swa, null, 2)}\n`)
  return dir
}

/** Creates the resource group and static web app on first deploy; returns its hostname. */
function ensureApp(target: string[]): string {
  try {
    return az('staticwebapp', 'show', ...target, '--query', 'defaultHostname', '-o', 'tsv')
  } catch {
    log(`Creating ${settings.name} (${settings.sku}) in ${settings.location}…`)
  }
  const sub = ['--subscription', settings.subscriptionId]
  az('provider', 'register', '--namespace', 'Microsoft.Web', '--wait', ...sub)
  az('group', 'create', '--name', settings.resourceGroup, '--location', settings.location, '-o', 'none', ...sub)
  return az('staticwebapp', 'create', ...target, '--location', settings.location, '--sku', settings.sku, '--query', 'defaultHostname', '-o', 'tsv')
}

/** Points the API at storage and pushes the organiser's settings. */
function configureApi(target: string[]): void {
  const listed = JSON.parse(az('staticwebapp', 'appsettings', 'list', ...target, '-o', 'json')) as { properties?: Record<string, string> }
  const existing = listed.properties ?? {}
  const { event, messages } = config as { event?: unknown; messages?: unknown }

  const next: Record<string, string> = {
    STORAGE_CONNECTION_STRING: storageConnection(),
    SANTA_CONFIG: JSON.stringify({ event, messages, auth: config.auth }),
  }
  if (providers.includes('google')) {
    if (secrets.GOOGLE_CLIENT_ID && secrets.GOOGLE_CLIENT_SECRET) {
      next.GOOGLE_CLIENT_ID = secrets.GOOGLE_CLIENT_ID
      next.GOOGLE_CLIENT_SECRET = secrets.GOOGLE_CLIENT_SECRET
    } else if (!existing.GOOGLE_CLIENT_ID) {
      log('⚠ Google sign-in is enabled but GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET aren’t set — the Google button stays hidden until they are.')
    }
  }
  const changed = Object.entries(next).filter(([key, value]) => existing[key] !== value)
  if (!changed.length) return
  log(`Updating app settings: ${changed.map(([key]) => key).join(', ')}`)
  az('staticwebapp', 'appsettings', 'set', ...target, '--setting-names', ...changed.map(([key, value]) => `${key}=${value}`), '-o', 'none')
}

function main() {
  for (const built of ['dist/index.html', 'dist-api/index.js']) {
    if (!existsSync(join(root, built))) throw new Error(`${built} not found — run \`npm run build\` first.`)
  }
  if (login || !signedIn()) signIn()

  const target = ['--name', settings.name, '--resource-group', settings.resourceGroup, '--subscription', subscription()]
  console.log(`\nPublishing to Azure Static Web Apps (${settings.sku})`)
  const host = ensureApp(target)
  configureApi(target)
  const swaConfig = writeSwaConfig()

  log('Uploading dist/ and dist-api/…')
  const token = az('staticwebapp', 'secrets', 'list', ...target, '--query', 'properties.apiKey', '-o', 'tsv')
  const result = spawnSync(
    'npx',
    ['--yes', SWA_CLI, 'deploy', 'dist', '--api-location', 'dist-api', '--api-language', 'node', '--api-version', API_NODE_VERSION,
      '--env', 'production', '--swa-config-location', swaConfig],
    { env: { ...process.env, SWA_CLI_DEPLOYMENT_TOKEN: token, SWA_CLI_CAPTURE_TELEMETRY: 'false' }, stdio: 'inherit' },
  )
  if (result.status !== 0) throw new Error('The Static Web Apps CLI could not deploy.')

  console.log(`\n✓ Deployed “${settings.name}”\n  https://${host}\n`)
  if (providers.includes('google')) console.log(`  Google OAuth redirect URI: https://${host}/api/auth/google/callback\n`)
}

try {
  main()
} catch (error) {
  console.error(`\n✗ ${(error as Error).message}\n`)
  process.exit(1)
}
