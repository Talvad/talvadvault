import Link from 'next/link'
import { Scale, ArrowLeft } from 'lucide-react'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-obsidian-950 text-stone-100">
      <header className="sticky top-0 z-30 border-b border-obsidian-800/80 bg-obsidian-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300">
                <Scale className="h-4 w-4" />
              </span>
              <div>
                <span className="block text-sm font-semibold text-stone-100">
                  Vault Ledger Admin
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-gold-400">
                  Cognito Secured Desk
                </span>
              </div>
            </Link>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-obsidian-700 px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-gold-500/40 hover:text-gold-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public Storefront
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  )
}
