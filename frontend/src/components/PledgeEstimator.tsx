'use client'

import { useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { calculateAccruedInterest, formatCurrency } from '@/lib/pawn'

export function PledgeEstimator() {
  const [amount, setAmount] = useState(1500)
  const [rate, setRate] = useState(2.25)
  const [days, setDays] = useState(60)

  const summary = useMemo(() => {
    const start = '2026-01-01'
    const endDate = new Date(Date.UTC(2026, 0, 1 + days))
    const { accruedInterest } = calculateAccruedInterest(
      amount,
      rate,
      'monthly',
      start,
      endDate,
    )
    return {
      accruedInterest,
      totalPayoff: Math.round((amount + accruedInterest) * 100) / 100,
    }
  }, [amount, rate, days])

  return (
    <div className="rounded-2xl border border-obsidian-700/80 bg-obsidian-900/90 p-6 sm:p-8 shadow-2xl shadow-black/40">
      <div className="flex items-center gap-3 border-b border-obsidian-700/70 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/15 text-gold-300">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-stone-100">
            Instant Payoff Estimator
          </h3>
          <p className="text-xs text-stone-400">
            Prorated daily simple interest — zero hidden redemption fees
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <div className="flex justify-between text-sm">
            <label htmlFor="est-amount" className="text-stone-300">
              Loan Principal
            </label>
            <span className="font-semibold tabular-nums text-gold-300">
              {formatCurrency(amount)}
            </span>
          </div>
          <input
            id="est-amount"
            type="range"
            min={100}
            max={25000}
            step={100}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-2 w-full accent-gold-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="est-rate"
              className="block text-xs font-medium text-stone-400"
            >
              Monthly Rate (%)
            </label>
            <input
              id="est-rate"
              type="number"
              min={0.5}
              max={15}
              step={0.25}
              value={rate}
              onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
              className="mt-1.5 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="est-days"
              className="block text-xs font-medium text-stone-400"
            >
              Duration (Days)
            </label>
            <input
              id="est-days"
              type="number"
              min={1}
              max={365}
              step={1}
              value={days}
              onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
              className="mt-1.5 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-gold-500/20 bg-obsidian-950/80 p-4">
          <div>
            <p className="text-xs text-stone-400">Estimated Interest</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-stone-100">
              {formatCurrency(summary.accruedInterest)}
            </p>
          </div>
          <div className="border-l border-obsidian-700/70 pl-4">
            <p className="text-xs text-stone-400">Total Redemption</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-gold-300">
              {formatCurrency(summary.totalPayoff)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
