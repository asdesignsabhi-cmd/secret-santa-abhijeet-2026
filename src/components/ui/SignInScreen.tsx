import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChristmasButton } from './ChristmasButton'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { celebration } from '../../config/event'
import { azureApi, signInUrl } from '../../services/azureApi'
import type { ConfigResponse, Provider } from '../../services/azureApi'

const LABELS: Record<Exclude<Provider, 'invite'>, string> = {
  microsoft: 'Continue with Microsoft',
  google: 'Continue with Google',
  github: 'Continue with GitHub',
}

/** Reads (and clears) a `#signin-error=…` left by a failed Google sign-in or invite link. */
function takeSignInError(): string | null {
  const match = /^#signin-error=(.*)$/.exec(window.location.hash)
  if (!match) return null
  window.history.replaceState(null, '', window.location.pathname)
  try {
    return decodeURIComponent(match[1] ?? '')
  } catch {
    return 'Sign-in didn’t work. Please try again.'
  }
}

const field =
  'mt-1.5 h-11 w-full rounded-xl bg-forest-950/60 px-4 font-sans text-sm text-snow ring-1 ring-inset ring-gold-500/30 placeholder:text-ivory/35 focus:outline-none focus:ring-gold-300'

function JoinWithCode() {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      await azureApi.joinWithCode({ code, name, ...(location.trim() ? { location } : {}) })
      window.location.assign('/#/village')
      window.location.reload()
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That didn’t work — please try again.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 text-left">
      <label className="block font-sans text-xs text-ivory/70">
        Join code from your organiser
        <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH" autoComplete="off" className={`${field} uppercase tracking-[0.2em]`} />
      </label>
      <label className="mt-3 block font-sans text-xs text-ivory/70">
        Your full name
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" className={field} />
      </label>
      {celebration.locations.length > 0 && (
        <label className="mt-3 block font-sans text-xs text-ivory/70">
          Office <span className="text-ivory/40">(optional)</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} list="signin-locations" maxLength={60} className={field} />
          <datalist id="signin-locations">
            {celebration.locations.map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
        </label>
      )}
      {problem && (
        <p role="alert" className="mt-3 font-sans text-xs text-berry-300">
          {problem}
        </p>
      )}
      <ChristmasButton type="submit" size="md" className="mt-5 w-full" disabled={busy}>
        {busy ? 'Joining…' : 'Register myself'}
      </ChristmasButton>
    </form>
  )
}

function SignInPanel({ config }: { config: ConfigResponse }) {
  const [error] = useState(takeSignInError)
  const buttons = config.providers.filter((provider): provider is Exclude<Provider, 'invite'> => provider !== 'invite')
  const invite = config.providers.includes('invite')
  const domains = config.domains.length ? config.domains.map((domain) => `@${domain}`).join(', ') : null

  return (
    <>
      <SnowflakeMark size={34} strokeWidth={3} className="mx-auto text-gold-500" />
      <p className="mt-5 font-sans text-[0.66rem] uppercase tracking-[0.28em] text-gold-300">{celebration.tagline}</p>
      <h1 id="connection-title" className="mt-3 font-serif text-3xl text-snow sm:text-4xl">
        {celebration.name}
      </h1>
      <p className="mt-4 font-sans text-sm leading-relaxed text-ivory/75">
        Sign in to join the Secret Santa, write your wish and draw your snowflake.
        {domains && buttons.some((provider) => provider !== 'github') && <> Use your {domains} account.</>}
      </p>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-berry-500/15 px-4 py-3 font-sans text-xs text-berry-300 ring-1 ring-inset ring-berry-500/30">
          {error}
        </p>
      )}
      <div className="mt-7 flex flex-col gap-3">
        {buttons.map((provider) => (
          <ChristmasButton key={provider} size="md" variant={provider === buttons[0] ? 'gold' : 'ghost'} onClick={() => window.location.assign(signInUrl(provider))}>
            {LABELS[provider]}
          </ChristmasButton>
        ))}
      </div>
      {config.joinWithCode && (
        <details className="mt-6 rounded-2xl bg-forest-900/40 px-5 py-4 text-left ring-1 ring-inset ring-gold-500/20" open={buttons.length === 0}>
          <summary className="cursor-pointer font-sans text-sm text-ivory">New here? Register with a join code</summary>
          <JoinWithCode />
        </details>
      )}
      {invite && (
        <p className="mt-6 font-sans text-xs leading-relaxed text-ivory/55">
          Got a personal invite link from your organiser? Just open it — it signs you straight in.
        </p>
      )}
    </>
  )
}

/** Shown instead of the experience until the visitor is signed in, or when the live API can't be reached. */
export function SignInScreen({ connection, config }: { connection: 'error' | 'signin'; config: ConfigResponse | null }) {
  return (
    <div role="alertdialog" aria-labelledby="connection-title" className="fixed inset-0 z-[85] overflow-y-auto bg-forest-950/85 px-6 py-16 backdrop-blur-md">
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center text-center">
        {connection === 'signin' && config ? (
          <SignInPanel config={config} />
        ) : (
          <>
            <h1 id="connection-title" className="font-serif text-3xl text-snow">
              The village records are waking up
            </h1>
            <p className="mt-4 font-sans text-sm leading-relaxed text-ivory/75">
              We couldn’t load the participant list just now. Please try again in a moment. If it keeps happening, sign out
              and sign in again.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ChristmasButton size="md" onClick={() => window.location.reload()}>
                Try again
              </ChristmasButton>
              <ChristmasButton variant="ghost" size="md" onClick={() => window.location.assign('/api/auth/logout')}>
                Sign out
              </ChristmasButton>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
