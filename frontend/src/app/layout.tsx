import type { Metadata } from 'next'
import './globals.css'

const brokerageName =
  process.env.NEXT_PUBLIC_BROKERAGE_NAME || 'Aurelia Vault & Pawn Brokerage'

export const metadata: Metadata = {
  title: `${brokerageName} — Collateral Lending & Asset Custody`,
  description:
    'Trusted collateral-backed loans for gold, jewelry, luxury watches, and bullion with transparent interest terms and insured vault custody.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-obsidian-950 text-stone-100 antialiased selection:bg-gold-500/30 selection:text-gold-300">
        {children}
      </body>
    </html>
  )
}
