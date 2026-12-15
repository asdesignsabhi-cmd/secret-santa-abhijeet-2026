import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect } from 'react'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { SoundToggle } from './SoundToggle'
import { celebration } from '../../config/event'
import { cn } from '../../lib/cn'
import { signOutUrl } from '../../services/azureApi'
import { velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { findYourSnowflake, navigate } from '../../state/router'
import type { StageId } from '../../types'

interface NavItem {
  label: string
  stages: StageId[]
  go: () => void
}

const items: NavItem[] = [
  { label: 'The Celebration', stages: ['celebration'], go: () => navigate('celebration') },
  { label: 'How It Works', stages: ['how-it-works'], go: () => navigate('how-it-works') },
  { label: 'Participants', stages: ['participants'], go: () => navigate('participants') },
  {
    label: 'Find Your Snowflake',
    stages: ['identify', 'chamber', 'reveal'],
    go: findYourSnowflake,
  },
]

export function Logo({ onClick }: { onClick?: () => void }) {
  // Re-render once the organiser's settings (and so the event name) have loaded.
  useExperience((state) => state.hydrated && state.connection)
  // Re-render the brand mark when the organiser renames the event.
  useExperience((state) => state.config)
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 rounded-full py-2 text-ivory"
      aria-label={`${celebration.shortName} — back to the beginning`}
    >
      <SnowflakeMark size={20} strokeWidth={3.4} className="text-gold-500 transition-transform duration-[1.2s] ease-[var(--ease-velvet)] group-hover:rotate-[60deg]" />
      <span className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="font-serif text-[0.9rem] font-semibold uppercase tracking-[0.24em] sm:text-[0.98rem] sm:tracking-mark">
          {celebration.shortName}
        </span>
      </span>
    </button>
  )
}

/** Who the visitor is signed in as on the live site, with a way to switch account. */
function ViewerBadge({ className }: { className?: string }) {
  const platform = useExperience((state) => state.platform)
  if (platform.host !== 'azure') return null
  const label = platform.viewer?.name ?? platform.viewerName ?? platform.viewerEmail ?? 'you'
  return (
    <div className={cn('flex min-w-0 items-center gap-2 font-sans text-[0.68rem] text-ivory/70', className)} title={platform.viewerEmail ?? undefined}>
      <span className="truncate">
        Signed in as <strong className="font-medium text-ivory">{label}</strong>
      </span>
      {platform.admin && (
        <button type="button" onClick={() => navigate('admin')} className="shrink-0 text-gold-300 underline-offset-4 hover:underline">
          Organiser
        </button>
      )}
      <a href={signOutUrl} className="shrink-0 text-gold-300 underline-offset-4 hover:underline">
        Sign out
      </a>
    </div>
  )
}

/** Restrained top navigation that never competes with the village. */
export function SiteNav() {
  const stage = useExperience((state) => state.stage)
  const worldReady = useExperience((state) => state.worldReady)
  const menuOpen = useExperience((state) => state.menuOpen)
  const setMenuOpen = useExperience((state) => state.setMenuOpen)
  const scrolled = useExperience((state) => state.scrolled)
  const admin = useExperience((state) => state.platform.admin)
  const navItems = admin
    ? [...items.slice(0, -1), { label: 'Organiser', stages: ['admin'] as StageId[], go: () => navigate('admin') }, ...items.slice(-1)]
    : items

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, setMenuOpen])

  return (
    <>
      <motion.header
        className="pointer-events-none fixed inset-x-0 top-0 z-50"
        initial={{ opacity: 0, y: -16 }}
        animate={worldReady ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 1.1, ease: velvetEase, delay: stage === 'landing' ? 1.1 : 0.2 }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-forest-950/55 to-transparent" />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-0 top-0 h-[5.25rem] border-b border-gold-500/15 bg-forest-950/70 backdrop-blur-xl transition-opacity duration-500',
            scrolled ? 'opacity-100' : 'opacity-0',
          )}
        />
        <nav
          aria-label="Main"
          className="pointer-events-auto relative mx-auto grid h-[5.25rem] grid-cols-[1fr_auto] items-center px-[clamp(1.1rem,3.2vw,3rem)] lg:grid-cols-[1fr_auto_1fr]"
        >
          <div className="justify-self-start">
            <Logo onClick={() => navigate('landing')} />
          </div>

          <ul className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = item.stages.includes(stage)
              const primary = item.label === 'Find Your Snowflake'
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={item.go}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 font-sans text-[0.68rem] font-medium uppercase tracking-label transition-colors duration-500',
                      active ? 'text-gold-300' : 'text-ivory/70 hover:text-ivory',
                      primary && 'ml-2 text-ivory ring-1 ring-inset ring-gold-500/40 hover:ring-gold-300/80',
                    )}
                  >
                    {primary && <SnowflakeMark size={11} strokeWidth={4} className="text-gold-500" />}
                    {item.label}
                    {!primary && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute inset-x-4 bottom-1.5 h-px origin-left bg-gold-500/80 transition-transform duration-700 ease-[var(--ease-velvet)]',
                          active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                        )}
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="flex items-center justify-self-end gap-2">
            <ViewerBadge className="mr-2 hidden max-w-[15rem] min-[1440px]:flex" />
            <span className="sm:hidden">
              <SoundToggle showLabel={false} />
            </span>
            <span className="hidden sm:block">
              <SoundToggle />
            </span>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ivory ring-1 ring-inset ring-gold-500/30 lg:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} strokeWidth={1.6} />
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-[60] flex flex-col bg-forest-900/95 px-6 pb-10 pt-5 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center justify-between">
              <Logo onClick={() => navigate('landing')} />
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ivory ring-1 ring-inset ring-gold-500/30"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={18} strokeWidth={1.6} />
              </button>
            </div>
            <ul className="mt-auto space-y-2">
              {[{ label: 'The Village', stages: ['village'] as StageId[], go: () => navigate('village') }, ...navItems].map((item, index) => (
                <motion.li
                  key={item.label}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: velvetEase, delay: 0.08 + index * 0.07 }}
                >
                  <button
                    type="button"
                    onClick={item.go}
                    className="flex w-full items-baseline gap-4 py-2 text-left font-serif text-[2.6rem] leading-none text-snow"
                  >
                    <span className="font-sans text-xs tracking-label text-gold-500">0{index + 1}</span>
                    {item.label}
                  </button>
                </motion.li>
              ))}
            </ul>
            <ViewerBadge className="mt-10 text-sm" />
            <p className="mt-6 font-serif text-lg italic text-ivory/60">Keep the surprise a secret.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
