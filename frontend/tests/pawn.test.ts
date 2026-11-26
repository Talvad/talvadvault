import { describe, expect, it } from 'vitest'
import {
  calculateAccruedInterest,
  calculatePayoffSummary,
  CreatePawnItemInputSchema,
  formatItemSummary,
} from '../src/lib/pawn'

describe('frontend pawn utilities', () => {
  it('formats pledged asset summaries cleanly', () => {
    expect(
      formatItemSummary([
        { name: 'chain', category: 'Gold & Jewelry', quantity: 1 },
        { name: 'ring', category: 'Gold & Jewelry', quantity: 2 },
      ]),
    ).toBe('chain-1, ring-2')
  })

  it('calculates prorated monthly interest and total payoff', () => {
    const { elapsedDays, accruedInterest } = calculateAccruedInterest(
      2000,
      2.5,
      'monthly',
      '2026-10-01',
      '2026-10-31',
    )
    expect(elapsedDays).toBe(30)
    expect(accruedInterest).toBe(50)

    const payoff = calculatePayoffSummary(
      {
        amountGiven: 2000,
        interestRate: 2.5,
        interestPeriod: 'monthly',
        startDate: '2026-10-01',
        endDate: '2026-10-15',
        status: 'ACTIVE',
      },
      '2026-10-31',
    )
    expect(payoff.isOverdue).toBe(true)
    expect(payoff.daysPastMaturity).toBe(16)
    expect(payoff.totalPayoff).toBe(2050)
  })

  it('rejects invalid date ranges in CreatePawnItemInputSchema', () => {
    const res = CreatePawnItemInputSchema.safeParse({
      items: [{ name: 'chain', category: 'Gold & Jewelry', quantity: 1 }],
      personInfo: {
        name: 'Alice Smith',
        address: '101 Gold St',
        contact: '555-1234',
      },
      amountGiven: 500,
      interestRate: 2,
      interestPeriod: 'monthly',
      startDate: '2026-11-20',
      endDate: '2026-11-10',
    })
    expect(res.success).toBe(false)
  })
})
