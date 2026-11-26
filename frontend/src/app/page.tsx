import { Suspense } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  Gem,
  Lock,
  Scale,
  Shield,
  Sparkles,
  Watch,
} from 'lucide-react'
import { BrokerageRatesCard } from '@/components/BrokerageRatesCard'
import { PledgeEstimator } from '@/components/PledgeEstimator'

const brokerageName =
  process.env.NEXT_PUBLIC_BROKERAGE_NAME || 'Aurelia Vault & Pawn Brokerage'

const acceptedCollateral = [
  {
    icon: Gem,
    title: 'Gold & Fine Jewelry',
    description:
      'Chains, rings, bangles, and estate pieces appraised non-destructively with XRF purity testing.',
  },
  {
    icon: Watch,
    title: 'Luxury Timepieces',
    description:
      'Authenticated mechanical watches stored in climate-controlled, individually sealed vault drawers.',
  },
  {
    icon: Sparkles,
    title: 'Certified Bullion',
    description:
      'Gold and silver bars or sovereign coins with instant liquidity up to 80% of spot appraisal.',
  },
]

const processSteps = [
  {
    step: '01',
    title: 'Private Appraisal',
    detail:
      'Bring your items (chains, rings, watches, or bullion) for a transparent 10-minute valuation.',
  },
  {
    step: '02',
    title: 'Instant Disbursement',
    detail:
      'Agree on principal, interest rate, and maturity window; receive immediate funds and a serialized ticket.',
  },
  {
    step: '03',
    title: 'Sealed Vault Redemption',
    detail:
      'Repay principal plus prorated interest anytime on or before the end date to reclaim your sealed assets.',
  },
]

function RatesSkeleton() {
  return (
    <div className="h-64 animate-pulse rounded-2xl border border-obsidian-700/60 bg-obsidian-900/60 p-8" />
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-obsidian-950 text-stone-100">
      {/* Static Shell Header */}
      <header className="sticky top-0 z-30 border-b border-obsidian-800/80 bg-obsidian-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300">
              <Scale className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-semibold tracking-wide text-stone-100">
                {brokerageName}
              </span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-gold-400">
                Licensed Collateral Lending
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-6 text-sm">
            <a
              href="#collateral"
              className="hidden text-stone-300 transition-colors hover:text-gold-300 sm:inline"
            >
              Collateral
            </a>
            <a
              href="#rates"
              className="hidden text-stone-300 transition-colors hover:text-gold-300 sm:inline"
            >
              Rates
            </a>
            <a
              href="#process"
              className="hidden text-stone-300 transition-colors hover:text-gold-300 sm:inline"
            >
              Process
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold-300 transition-all hover:bg-gold-500/25"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Portal
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-obsidian-800/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(226,184,87,0.12),transparent_48%)]" />
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 sm:py-24 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-3.5 py-1 text-xs font-medium text-gold-300">
                <Shield className="h-3.5 w-3.5" />
                Insured Vault Custody &bull; Same-Day Liquidity
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-stone-50 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Discreet Collateral Lending Backed by{' '}
                <span className="text-gold-300">Trusted Appraisal</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-300 sm:text-lg">
                Unlock immediate capital against your gold chains, rings, luxury
                watches, and bullion without credit checks. Every pledged item is
                serialized, insured, and sealed in our dual-custody vault.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#rates"
                  className="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-5 py-3 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-300"
                >
                  View Loan Rates
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-xl border border-obsidian-700 bg-obsidian-900 px-5 py-3 text-sm font-medium text-stone-200 transition-colors hover:border-gold-500/50 hover:text-gold-300"
                >
                  Broker Admin Sign-In
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-obsidian-800/80 pt-6">
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-gold-300">
                    10 min
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    On-site XRF valuation
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-gold-300">
                    100%
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Tamper-sealed storage
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-gold-300">
                    0%
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Early payoff penalty
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <PledgeEstimator />
            </div>
          </div>
        </section>

        {/* Collateral Types */}
        <section id="collateral" className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Accepted Assets
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-stone-100">
              What We Appraise &amp; Hold in Custody
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {acceptedCollateral.map((entry) => {
              const Icon = entry.icon
              return (
                <div
                  key={entry.title}
                  className="rounded-2xl border border-obsidian-800 bg-obsidian-900/70 p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-stone-100">
                    {entry.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-400">
                    {entry.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Cached Component wrapped in Suspense for Next.js 16 PPR */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <Suspense fallback={<RatesSkeleton />}>
            <BrokerageRatesCard />
          </Suspense>
        </section>

        {/* 3-Step Pledge Process */}
        <section
          id="process"
          className="border-t border-obsidian-800/80 bg-obsidian-900/40"
        >
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                How It Works
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-stone-100">
                Simple, Auditable Pledge Lifecycle
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {processSteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-obsidian-800 bg-obsidian-950/70 p-6"
                >
                  <span className="text-xs font-bold tracking-[0.2em] text-gold-400">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-stone-100">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-obsidian-800/80 bg-obsidian-950">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-stone-400 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-4 w-4 text-gold-400" />
            <span>{brokerageName} &bull; Insured &amp; Bonded Collateral Desk</span>
          </div>
          <p>Mon – Sat &bull; 9:30 AM – 6:30 PM &bull; Private Appraisal Suite</p>
        </div>
      </footer>
    </div>
  )
}
