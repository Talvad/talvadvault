'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  LogOut,
  Plus,
  Search,
  Vault,
} from 'lucide-react'
import { logoutAction } from '@/app/admin/actions'
import { CloseItemDialog } from '@/components/CloseItemDialog'
import { CreateItemDialog } from '@/components/CreateItemDialog'
import {
  calculatePayoffSummary,
  formatCurrency,
  type PawnItem,
} from '@/lib/pawn'

type FilterTab = 'ALL' | 'ACTIVE' | 'OVERDUE' | 'CLOSED'

interface AdminDashboardClientProps {
  initialItems: PawnItem[]
  adminEmail: string
  configWarning?: string | null
}

export function AdminDashboardClient({
  initialItems,
  adminEmail,
  configWarning,
}: AdminDashboardClientProps) {
  const [items, setItems] = useState<PawnItem[]>(initialItems)
  const [tab, setTab] = useState<FilterTab>('ALL')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<PawnItem | null>(null)

  const enrichedItems = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        payoff: item.payoff ?? calculatePayoffSummary(item),
      })),
    [items],
  )

  const stats = useMemo(() => {
    let activeCount = 0
    let overdueCount = 0
    let closedCount = 0
    let activePrincipal = 0

    for (const item of enrichedItems) {
      if (item.status === 'CLOSED') {
        closedCount += 1
      } else {
        activeCount += 1
        activePrincipal += item.amountGiven
        if (item.payoff.isOverdue) {
          overdueCount += 1
        }
      }
    }

    return { activeCount, overdueCount, closedCount, activePrincipal }
  }, [enrichedItems])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedItems.filter((item) => {
      if (tab === 'ACTIVE' && item.status !== 'ACTIVE') return false
      if (tab === 'CLOSED' && item.status !== 'CLOSED') return false
      if (tab === 'OVERDUE' && !(item.status === 'ACTIVE' && item.payoff.isOverdue)) {
        return false
      }

      if (!q) return true
      return (
        item.ticketNumber.toLowerCase().includes(q) ||
        item.itemSummary.toLowerCase().includes(q) ||
        item.personInfo.name.toLowerCase().includes(q) ||
        item.personInfo.contact.toLowerCase().includes(q) ||
        item.personInfo.address.toLowerCase().includes(q)
      )
    })
  }, [enrichedItems, tab, search])

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-stone-100">
            Pawn Brokerage Ledger
          </h1>
          <p className="mt-1 text-xs text-stone-400">
            Signed in as <span className="text-gold-300">{adminEmail}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-300"
          >
            <Plus className="h-4 w-4" />
            New Pawn Item
          </button>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-obsidian-700 bg-obsidian-900 px-3.5 py-2.5 text-xs font-medium text-stone-300 hover:border-red-500/40 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </form>
        </div>
      </div>

      {configWarning && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">Backend Connection Notice</p>
            <p className="mt-1 text-amber-100/80">{configWarning}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/80 p-5">
          <p className="text-xs text-stone-400">Active Principal Out</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-gold-300">
            {formatCurrency(stats.activePrincipal)}
          </p>
        </div>
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/80 p-5">
          <p className="text-xs text-stone-400">Active Tickets</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-stone-100">
            {stats.activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/80 p-5">
          <p className="text-xs text-stone-400">Overdue Tickets</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-amber-400">
            {stats.overdueCount}
          </p>
        </div>
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/80 p-5">
          <p className="text-xs text-stone-400">Closed / Redeemed</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-400">
            {stats.closedCount}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-obsidian-800 bg-obsidian-900 p-1">
          {(['ALL', 'ACTIVE', 'OVERDUE', 'CLOSED'] as FilterTab[]).map(
            (filterKey) => (
              <button
                key={filterKey}
                type="button"
                onClick={() => setTab(filterKey)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  tab === filterKey
                    ? 'bg-gold-500/20 text-gold-300'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {filterKey}
              </button>
            ),
          )}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket, chain-1, name, phone..."
            className="w-full rounded-xl border border-obsidian-800 bg-obsidian-900 py-2 pl-9 pr-3 text-sm text-stone-100 placeholder:text-stone-500 focus:border-gold-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-obsidian-800 bg-obsidian-900/70">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Vault className="h-10 w-10 text-stone-600" />
            <p className="mt-3 text-sm font-medium text-stone-300">
              No pawn items match this view
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Click &ldquo;New Pawn Item&rdquo; to register a pledged asset.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-obsidian-800 bg-obsidian-950/60 text-xs uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-4 py-3.5">Ticket / ID</th>
                  <th className="px-4 py-3.5">Item Details</th>
                  <th className="px-4 py-3.5">Person Information</th>
                  <th className="px-4 py-3.5">Principal &amp; Rate</th>
                  <th className="px-4 py-3.5">Start / End Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-800/80">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-obsidian-800/40"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-mono text-xs font-semibold text-gold-300">
                        {item.ticketNumber}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-stone-500">
                        {item.id.slice(0, 8)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-stone-100">
                        {item.itemSummary}
                      </p>
                      {item.storageLocation && (
                        <p className="mt-0.5 text-xs text-stone-400">
                          Bin: {item.storageLocation}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-stone-100">
                        {item.personInfo.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        {item.personInfo.contact}
                      </p>
                      <p className="mt-0.5 max-w-[220px] truncate text-xs text-stone-500">
                        {item.personInfo.address}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top tabular-nums">
                      <p className="font-semibold text-stone-100">
                        {formatCurrency(item.amountGiven)}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        {item.interestRate}% /{' '}
                        {item.interestPeriod === 'annual' ? 'yr' : 'mo'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs tabular-nums text-stone-300">
                      <p>{item.startDate}</p>
                      <p className="mt-0.5 text-stone-400">→ {item.endDate}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {item.status === 'CLOSED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          CLOSED
                        </span>
                      ) : item.payoff.isOverdue ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          OVERDUE ({item.payoff.daysPastMaturity}d)
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-gold-500/30 bg-gold-500/10 px-2.5 py-0.5 text-xs font-medium text-gold-300">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-1.5 text-xs font-medium text-stone-200 transition-colors hover:border-gold-500/50 hover:text-gold-300"
                      >
                        {item.status === 'ACTIVE' ? 'Close / Inspect' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateItemDialog
        key={createOpen ? 'create-open' : 'create-closed'}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => setItems((prev) => [created, ...prev])}
      />

      <CloseItemDialog
        key={selectedItem?.id ?? 'none'}
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onClosed={(updated) =>
          setItems((prev) =>
            prev.map((row) => (row.id === updated.id ? updated : row)),
          )
        }
      />
    </div>
  )
}
