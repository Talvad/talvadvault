import { cacheLife, cacheTag } from 'next/cache'
import { ShieldCheck, Percent, Clock } from 'lucide-react'

interface RateTier {
  category: string
  ltvRange: string
  monthlyRate: string
  termWindow: string
}

async function getPublishedRateTiers(): Promise<{
  updatedLabel: string
  tiers: RateTier[]
}> {
  'use cache'
  cacheLife('hours')
  cacheTag('public-rates')

  return {
    updatedLabel: 'Standard Published Brokerage Schedule',
    tiers: [
      {
        category: '22K / 24K Gold & Bullion',
        ltvRange: 'Up to 80% LTV',
        monthlyRate: '1.75% / mo',
        termWindow: '30 – 180 days',
      },
      {
        category: 'Fine Jewelry & Chains / Rings',
        ltvRange: 'Up to 75% LTV',
        monthlyRate: '2.25% / mo',
        termWindow: '30 – 120 days',
      },
      {
        category: 'Luxury Swiss Timepieces',
        ltvRange: 'Up to 70% LTV',
        monthlyRate: '2.50% / mo',
        termWindow: '30 – 90 days',
      },
      {
        category: 'High-Value Electronics & Gear',
        ltvRange: 'Up to 60% LTV',
        monthlyRate: '3.00% / mo',
        termWindow: '30 – 60 days',
      },
    ],
  }
}

export async function BrokerageRatesCard() {
  const schedule = await getPublishedRateTiers()

  return (
    <section
      id="rates"
      className="rounded-2xl border border-obsidian-700/80 bg-obsidian-900/90 p-6 sm:p-8 shadow-2xl shadow-black/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-obsidian-700/70 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Transparent Terms
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-stone-100">
            Collateral Loan Schedule
          </h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-3.5 py-1.5 text-xs font-medium text-gold-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          {schedule.updatedLabel}
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {schedule.tiers.map((tier) => (
          <div
            key={tier.category}
            className="rounded-xl border border-obsidian-700/60 bg-obsidian-950/70 p-4 transition-colors hover:border-gold-500/40"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium text-stone-100">{tier.category}</h3>
              <span className="shrink-0 rounded-md bg-gold-500/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-gold-300">
                {tier.monthlyRate}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <Percent className="h-3.5 w-3.5 text-gold-400" />
                {tier.ltvRange}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-gold-400" />
                {tier.termWindow}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
