'use client'

import { useMemo, useState, useTransition } from 'react'
import { Plus, Trash2, X, AlertCircle } from 'lucide-react'
import { createPawnItemAction } from '@/app/admin/actions'
import {
  addDaysIsoDate,
  calculateAccruedInterest,
  formatCurrency,
  getTodayIsoDate,
  PLEDGED_CATEGORIES,
  type InterestPeriod,
  type PawnItem,
  type PledgedAsset,
} from '@/lib/pawn'

interface CreateItemDialogProps {
  open: boolean
  onClose: () => void
  onCreated: (item: PawnItem) => void
}

function emptyAsset(): PledgedAsset {
  return {
    name: '',
    category: 'Gold & Jewelry',
    quantity: 1,
    weightGrams: undefined,
    purity: '',
    notes: '',
  }
}

export function CreateItemDialog({
  open,
  onClose,
  onCreated,
}: CreateItemDialogProps) {
  const today = useMemo(() => getTodayIsoDate(), [])
  const defaultEnd = useMemo(() => addDaysIsoDate(today, 30), [today])

  const [items, setItems] = useState<PledgedAsset[]>([
    { name: 'chain', category: 'Gold & Jewelry', quantity: 1 },
  ])
  const [personName, setPersonName] = useState('')
  const [address, setAddress] = useState('')
  const [contact, setContact] = useState('')
  const [alternateContact, setAlternateContact] = useState('')
  const [governmentIdLast4, setGovernmentIdLast4] = useState('')
  const [amountGiven, setAmountGiven] = useState('1000')
  const [estimatedValue, setEstimatedValue] = useState('')
  const [interestRate, setInterestRate] = useState('2.25')
  const [interestPeriod, setInterestPeriod] = useState<InterestPeriod>('monthly')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(defaultEnd)
  const [storageLocation, setStorageLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const maturityPreview = useMemo(() => {
    const principal = Number(amountGiven) || 0
    const rate = Number(interestRate) || 0
    if (principal <= 0 || !startDate || !endDate || endDate < startDate) {
      return null
    }
    const { elapsedDays, accruedInterest } = calculateAccruedInterest(
      principal,
      rate,
      interestPeriod,
      startDate,
      endDate,
    )
    return {
      elapsedDays,
      accruedInterest,
      total: Math.round((principal + accruedInterest) * 100) / 100,
    }
  }, [amountGiven, interestRate, interestPeriod, startDate, endDate])

  if (!open) return null

  const updateAsset = (index: number, patch: Partial<PledgedAsset>) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    )
  }

  const removeAsset = (index: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const payload = {
      items: items.map((asset) => ({
        name: asset.name.trim(),
        category: asset.category,
        quantity: Number(asset.quantity) || 1,
        weightGrams:
          asset.weightGrams !== undefined && String(asset.weightGrams) !== ''
            ? Number(asset.weightGrams)
            : undefined,
        purity: asset.purity?.trim() || undefined,
        notes: asset.notes?.trim() || undefined,
      })),
      personInfo: {
        name: personName.trim(),
        address: address.trim(),
        contact: contact.trim(),
        alternateContact: alternateContact.trim() || undefined,
        governmentIdLast4: governmentIdLast4.trim() || undefined,
      },
      amountGiven: Number(amountGiven),
      estimatedValue: estimatedValue ? Number(estimatedValue) : undefined,
      interestRate: Number(interestRate),
      interestPeriod,
      startDate,
      endDate,
      storageLocation: storageLocation.trim() || undefined,
      notes: notes.trim() || undefined,
    }

    startTransition(async () => {
      const result = await createPawnItemAction(payload)
      if (!result.ok || !result.item) {
        setError(result.error || 'Failed to create pawn item.')
        return
      }
      onCreated(result.item)
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-obsidian-700 bg-obsidian-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-obsidian-800 bg-obsidian-900/95 px-6 py-4 backdrop-blur">
          <div>
            <h2 className="text-lg font-semibold text-stone-100">
              Create New Pawn Ticket
            </h2>
            <p className="text-xs text-stone-400">
              Record pledged assets, pledger identity, principal, and interest window.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-obsidian-800 hover:text-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {/* Pledged Items */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
                Pledged Item Details (e.g., chain-1, ring-2)
              </h3>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, emptyAsset()])}
                className="inline-flex items-center gap-1 rounded-lg border border-gold-500/30 bg-gold-500/10 px-2.5 py-1 text-xs font-medium text-gold-300 hover:bg-gold-500/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Asset Row
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((asset, idx) => (
                <div
                  key={idx}
                  className="grid gap-2.5 rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-stone-400">
                      Item Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="chain, ring, watch..."
                      value={asset.name}
                      onChange={(e) => updateAsset(idx, { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-stone-400">
                      Category
                    </label>
                    <select
                      value={asset.category}
                      onChange={(e) =>
                        updateAsset(idx, { category: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                    >
                      {PLEDGED_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-stone-400">
                      Qty *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={asset.quantity}
                      onChange={(e) =>
                        updateAsset(idx, { quantity: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-stone-400">
                      Weight (g)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="0.00"
                      value={asset.weightGrams ?? ''}
                      onChange={(e) =>
                        updateAsset(idx, {
                          weightGrams: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() => removeAsset(idx)}
                      className="rounded-lg p-2 text-stone-400 hover:bg-obsidian-800 hover:text-red-400 disabled:opacity-30"
                      title="Remove item row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Person Info */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
              Person Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-stone-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Primary Contact *
                </label>
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="+1 555-0192"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-stone-300">
                  Residential Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="442 Oakwood Ave, Apt 4B"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Alternate Contact
                </label>
                <input
                  type="text"
                  value={alternateContact}
                  onChange={(e) => setAlternateContact(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Gov ID Last 4 / Ref
                </label>
                <input
                  type="text"
                  value={governmentIdLast4}
                  onChange={(e) => setGovernmentIdLast4(e.target.value)}
                  placeholder="e.g., DL-4829"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Financial & Schedule */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
              Loan Terms &amp; Vault Custody
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-stone-300">
                  Amount Given *
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={amountGiven}
                  onChange={(e) => setAmountGiven(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Interest Rate (%) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.05"
                  required
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Rate Period
                </label>
                <select
                  value={interestPeriod}
                  onChange={(e) =>
                    setInterestPeriod(e.target.value as InterestPeriod)
                  }
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                >
                  <option value="monthly">Monthly (% / 30d)</option>
                  <option value="annual">Annual (% / 365d)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  End / Maturity Date *
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Estimated Collateral Value
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm tabular-nums text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300">
                  Vault Bin / Storage Location
                </label>
                <input
                  type="text"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder="e.g., Vault A-14"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-stone-300">
                  Appraisal &amp; Pledge Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hallmark stamps, pouch seal #, condition remarks"
                  className="mt-1 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>

            {maturityPreview && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gold-500/25 bg-gold-500/10 px-4 py-3 text-xs">
                <span className="text-stone-300">
                  Term Duration: <strong>{maturityPreview.elapsedDays} days</strong>
                </span>
                <span className="text-stone-300">
                  Interest at Maturity:{' '}
                  <strong className="tabular-nums text-stone-100">
                    {formatCurrency(maturityPreview.accruedInterest)}
                  </strong>
                </span>
                <span className="text-gold-300">
                  Projected Payoff:{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(maturityPreview.total)}
                  </strong>
                </span>
              </div>
            )}
          </section>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-obsidian-800 pt-4">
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
              className="rounded-xl bg-gold-400 px-5 py-2 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-300 disabled:opacity-60"
            >
              {isPending ? 'Saving Ticket...' : 'Create Pawn Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
