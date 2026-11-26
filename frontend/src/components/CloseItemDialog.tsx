'use client'

import { useMemo, useState, useTransition } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { closePawnItemAction } from '@/app/admin/actions'
import {
  calculatePayoffSummary,
  formatCurrency,
  type PawnItem,
} from '@/lib/pawn'

interface CloseItemDialogProps {
  item: PawnItem | null
  onClose: () => void
  onClosed: (updated: PawnItem) => void
}

export function CloseItemDialog({
  item,
  onClose,
  onClosed,
}: CloseItemDialogProps) {
  const payoff = useMemo(
    () => (item ? calculatePayoffSummary(item) : null),
    [item],
  )
  const [settlementAmount, setSettlementAmount] = useState('')
  const [closureNotes, setClosureNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  if (!item || !payoff) return null

  const effectiveSettlement =
    settlementAmount !== '' ? settlementAmount : String(payoff.totalPayoff)

  const handleCloseItem = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    startTransition(async () => {
      const result = await closePawnItemAction(item.id, {
        settlementAmount: Number(effectiveSettlement),
        closureNotes: closureNotes.trim() || undefined,
      })

      if (!result.ok || !result.item) {
        setError(result.error || 'Unable to close item.')
        return
      }
      onClosed(result.item)
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-obsidian-700 bg-obsidian-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-obsidian-800 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              {item.ticketNumber}
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-stone-100">
              {item.status === 'ACTIVE'
                ? 'Inspect & Close Pawn Item'
                : 'Closed Pawn Record'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-obsidian-800 hover:text-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Pledger & Asset Summary */}
          <div className="grid gap-4 rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-400">
                Pledger
              </p>
              <p className="mt-1 font-medium text-stone-100">
                {item.personInfo.name}
              </p>
              <p className="mt-0.5 text-xs text-stone-400">
                {item.personInfo.contact}
              </p>
              <p className="mt-0.5 text-xs text-stone-400">
                {item.personInfo.address}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-400">
                Collateral &amp; Dates
              </p>
              <p className="mt-1 font-medium text-gold-300">
                {item.itemSummary}
              </p>
              <p className="mt-0.5 text-xs text-stone-400">
                {item.startDate} → {item.endDate}
              </p>
              {item.storageLocation && (
                <p className="mt-0.5 text-xs text-stone-400">
                  Vault: {item.storageLocation}
                </p>
              )}
            </div>
          </div>

          {/* Itemized Assets */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Itemized Assets
            </p>
            <ul className="mt-2 divide-y divide-obsidian-800 rounded-xl border border-obsidian-800 bg-obsidian-950/50">
              {item.items.map((asset, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between px-3.5 py-2 text-xs"
                >
                  <span className="font-medium text-stone-200">
                    {asset.name} ({asset.category})
                  </span>
                  <span className="tabular-nums text-stone-400">
                    Qty {asset.quantity}
                    {asset.weightGrams ? ` • ${asset.weightGrams}g` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Financial Calculation */}
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-gold-500/20 bg-obsidian-950/80 p-4">
            <div>
              <p className="text-[11px] text-stone-400">Principal</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-stone-100">
                {formatCurrency(payoff.principal)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-stone-400">
                Accrued ({payoff.elapsedDays}d @ {item.interestRate}%/{item.interestPeriod === 'annual' ? 'yr' : 'mo'})
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-stone-100">
                {formatCurrency(payoff.accruedInterest)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-stone-400">Calculated Payoff</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-gold-300">
                {formatCurrency(payoff.totalPayoff)}
              </p>
            </div>
          </div>

          {item.status === 'CLOSED' ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Closed &amp; Redeemed
              </div>
              <div className="mt-2 space-y-1 text-emerald-100/90">
                <p>
                  Settlement Collected:{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(item.settlementAmount ?? payoff.totalPayoff)}
                  </strong>
                </p>
                <p>Closed At: {item.closedAt?.slice(0, 10)}</p>
                {item.closedBy && <p>Closed By: {item.closedBy}</p>}
                {item.closureNotes && <p>Notes: {item.closureNotes}</p>}
              </div>
            </div>
          ) : (
            <form onSubmit={handleCloseItem} className="space-y-4 border-t border-obsidian-800 pt-4">
              <div>
                <label className="block text-xs font-medium text-stone-300">
                  Final Settlement Amount Collected *
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={effectiveSettlement}
                  onChange={(e) => setSettlementAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">
                  Closure / Redemption Notes
                </label>
                <input
                  type="text"
                  value={closureNotes}
                  onChange={(e) => setClosureNotes(e.target.value)}
                  placeholder="e.g., Paid in full via cash, seal verified intact"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-obsidian-700 px-4 py-2 text-sm font-medium text-stone-300 hover:bg-obsidian-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
                >
                  {isPending ? 'Closing Ticket...' : 'Confirm & Close Item'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
