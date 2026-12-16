/**
 * Shared Azure CLI plumbing for the deploy script. Settings live in the `azure`
 * section of santa.config.json. Set `cliProfile` (e.g. "~/.azure-santa") to keep
 * this deployment's sign-in separate from your everyday `az` account.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export interface AzureSettings {
  /** Static Web App name; also the start of its *.azurestaticapps.net address. */
  name: string
  resourceGroup: string
  location: string
  sku: 'Free' | 'Standard'
  /** Storage account for participants, wishes and draws; generated on first deploy when empty. */
  storageAccount: string
  /** Picked automatically when your account has exactly one subscription. */
  subscriptionId: string
  /** Optional: the Azure tenant to sign in to with `--login`. */
  tenantId: string
  cliProfile?: string
}

interface Subscription {
  id: string
  name: string
  state: string
  tenantId: string
}

const configPath = join(process.cwd(), 'santa.config.json')
export const config = JSON.parse(readFileSync(configPath, 'utf8')) as Record<string, unknown> & { azure?: Partial<AzureSettings> }
export const settings: AzureSettings = {
  name: 'secret-santa',
  resourceGroup: 'rg-secret-santa',
  location: 'westeurope',
  sku: 'Free',
  storageAccount: '',
  subscriptionId: '',
  tenantId: '',
  ...config.azure,
}

/** Writes values the scripts worked out (subscription, storage account) back to santa.config.json. */
function remember(change: Partial<AzureSettings>): void {
  Object.assign(settings, change)
  config.azure = { ...config.azure, ...change }
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`)
}

const env = settings.cliProfile ? { ...process.env, AZURE_CONFIG_DIR: settings.cliProfile.replace(/^~(?=\/|$)/, homedir()) } : process.env

export function az(...command: string[]): string {
  try {
    return execFileSync('az', [...command, '--only-show-errors'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 << 20 }).trim()
  } catch (error) {
    const { code, stderr } = error as { code?: string; stderr?: string }
    if (code === 'ENOENT') throw new Error('Azure CLI not found — install it from https://aka.ms/azure-cli.', { cause: error })
    throw new Error(stderr?.trim() || `az ${command.slice(0, 2).join(' ')} failed.`, { cause: error })
  }
}

/** Whether the Azure CLI already has a signed-in account. */
export function signedIn(): boolean {
  try {
    az('account', 'show', '-o', 'none')
    return true
  } catch (error) {
    if ((error as Error).message.startsWith('Azure CLI not found')) throw error
    return false
  }
}

export function signIn(): void {
  const tenant = settings.tenantId ? ['--tenant', settings.tenantId] : []
  // The scripts pick the subscription themselves, so skip az's interactive picker.
  const result = spawnSync('az', ['login', ...tenant, '--use-device-code', '-o', 'none'], {
    env: { ...env, AZURE_CORE_LOGIN_EXPERIENCE_V2: 'off' },
    stdio: 'inherit',
  })
  if (result.status !== 0) throw new Error('Azure sign-in did not complete.')
}

/** The subscription to use; remembered in santa.config.json once there is exactly one. */
export function subscription(): string {
  let all: Subscription[]
  try {
    all = JSON.parse(az('account', 'list', '-o', 'json')) as Subscription[]
  } catch {
    all = []
  }
  const usable = all.filter((sub) => sub.state === 'Enabled' && (!settings.tenantId || sub.tenantId === settings.tenantId))
  const relogin = 'Run `npm run deploy:azure -- --login` to sign in.'

  if (settings.subscriptionId) {
    if (usable.some((sub) => sub.id === settings.subscriptionId)) return settings.subscriptionId
    throw new Error(`Not signed in to subscription ${settings.subscriptionId}. ${relogin}`)
  }
  if (usable.length === 0) throw new Error(`No enabled Azure subscription found. ${relogin} New accounts can start free at https://azure.com/free.`)
  if (usable.length > 1) {
    const choices = usable.map((sub) => `\n    ${sub.id}  ${sub.name}`).join('')
    throw new Error(`Several subscriptions found — set "azure.subscriptionId" in santa.config.json to one of:${choices}`)
  }
  remember({ subscriptionId: usable[0]!.id })
  return settings.subscriptionId
}

/** Creates the storage account on first use and returns its connection string. */
export function storageConnection(): string {
  // Storage account names are global, 3–24 lowercase letters and digits.
  if (!settings.storageAccount) remember({ storageAccount: `santa${randomBytes(6).toString('hex')}` })
  const target = ['--name', settings.storageAccount, '--resource-group', settings.resourceGroup, '--subscription', subscription()]
  try {
    az('storage', 'account', 'show', ...target, '--query', 'name', '-o', 'tsv')
  } catch {
    console.log(`  Creating storage account ${settings.storageAccount}…`)
    az('provider', 'register', '--namespace', 'Microsoft.Storage', '--wait', '--subscription', settings.subscriptionId)
    az('storage', 'account', 'create', ...target, '--location', settings.location, '--sku', 'Standard_LRS', '--kind', 'StorageV2',
      '--min-tls-version', 'TLS1_2', '--allow-blob-public-access', 'false', '-o', 'none')
  }
  return az('storage', 'account', 'show-connection-string', ...target, '--query', 'connectionString', '-o', 'tsv')
}
