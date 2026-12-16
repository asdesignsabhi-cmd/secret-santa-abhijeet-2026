/**
 * A few questions in the terminal that fill in santa.config.json, so nobody has
 * to edit JSON before their first deploy. Everything else (dates, budget, venue,
 * people) is set on the website's setup wizard afterwards.
 *
 *   npm run setup                 ask, showing the current answers as defaults
 *   node scripts/setup.ts --if-needed   only ask while the example placeholders are still there
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'

/** Example domains from the sample config; reserved, so never a real organiser. */
const PLACEHOLDERS = ['example.com', 'yourcompany.com']
const isPlaceholder = (value: string) => PLACEHOLDERS.some((domain) => value === domain || value.endsWith(`@${domain}`))
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const PROVIDERS = ['microsoft', 'google', 'github', 'invite']
/** Where Azure Static Web Apps can be created. */
const REGIONS = ['westeurope', 'eastus2', 'centralus', 'westus2', 'eastasia']
/** Personal mail domains: never a good guess for "only my company can join". */
const PUBLIC_MAIL = /^(gmail|googlemail|outlook|hotmail|live|yahoo|icloud|me|proton|protonmail|aol)\./i

interface Config {
  event?: Record<string, unknown>
  auth?: { providers?: string[]; allowedDomains?: string[]; selfRegistration?: boolean; admins?: string[] }
  azure?: Record<string, unknown>
  [key: string]: unknown
}

const path = join(process.cwd(), 'santa.config.json')
const config = JSON.parse(readFileSync(path, 'utf8')) as Config
const auth = (config.auth ??= {})

const list = (value: string) =>
  value
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

const needsSetup = () =>
  !auth.admins?.length || auth.admins.some(isPlaceholder) || Boolean(auth.allowedDomains?.some(isPlaceholder))

async function main() {
  if (process.argv.includes('--if-needed') && !needsSetup()) return
  if (!process.stdin.isTTY) {
    throw new Error('santa.config.json still has the example organiser (organiser@example.com). Run `npm run setup` in a terminal, or edit the file.')
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const ask = async (question: string, fallback = '') => (await rl.question(fallback ? `${question} [${fallback}]: ` : `${question}: `)).trim() || fallback

  console.log('\n❄️  Let’s set up your Secret Santa. Press Enter to keep the value in [brackets].\n')
  try {
    const event = (config.event ??= {})
    event.name = await ask('Event name', String(event.name ?? `Secret Santa ${new Date().getFullYear()}`))

    const currentAdmins = (auth.admins ?? []).filter((admin) => !isPlaceholder(admin)).join(', ')
    let admins: string[] = []
    while (!admins.length) {
      admins = list(await ask('Your email — you’ll be the organiser (add more, separated by commas)', currentAdmins))
      const wrong = admins.find((admin) => !EMAIL.test(admin) && !admin.startsWith('github:'))
      if (wrong) {
        console.log(`  “${wrong}” isn’t an email address (or github:username).`)
        admins = []
      }
    }
    auth.admins = admins

    const ownDomain = admins.map((admin) => admin.split('@')[1]).find((domain) => domain && !PUBLIC_MAIL.test(domain))
    const currentDomains = (auth.allowedDomains ?? []).filter((domain) => !isPlaceholder(domain)).join(', ')
    console.log('\n  Who can join? Give your company email domain(s), or type “anyone” to let in')
    console.log('  anyone who can sign in (handy with join codes and invite links).')
    const domains = await ask('Company email domain(s)', currentDomains || ownDomain || 'anyone')
    auth.allowedDomains = /^any(one)?$/i.test(domains) ? [] : list(domains).map((domain) => domain.replace(/^@/, ''))

    console.log(`\n  Sign-in options: ${PROVIDERS.join(', ')} (“invite” = join codes and personal links, no account needed).`)
    console.log('  Google also needs an OAuth client — see the README.')
    let providers: string[] = []
    while (!providers.length) {
      providers = list(await ask('Which sign-in options', (auth.providers?.length ? auth.providers : ['microsoft', 'invite']).join(', ')))
      const unknown = providers.find((provider) => !PROVIDERS.includes(provider))
      if (unknown) {
        console.log(`  “${unknown}” isn’t one of: ${PROVIDERS.join(', ')}.`)
        providers = []
      }
    }
    auth.providers = [...new Set(providers)]

    const azure = (config.azure ??= {})
    console.log(`\n  Azure region closest to your office: ${REGIONS.join(', ')}.`)
    let region = ''
    while (!REGIONS.includes(region)) {
      region = (await ask('Azure region', String(azure.location ?? 'westeurope'))).toLowerCase()
      if (!REGIONS.includes(region)) console.log(`  Static Web Apps runs in: ${REGIONS.join(', ')}.`)
    }
    azure.location = region
    azure.name = (await ask('Name for the site in Azure (letters, numbers, dashes)', String(azure.name ?? 'secret-santa'))).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'secret-santa'
  } finally {
    rl.close()
  }

  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`)
  console.log('\n✓ Saved santa.config.json. You’ll set dates, budget, venue and people on the website after deploying.\n')
}

main().catch((error: unknown) => {
  console.error(`\n✗ ${(error as Error).message}\n`)
  process.exit(1)
})
