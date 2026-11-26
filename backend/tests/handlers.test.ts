import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import {
  calculateAccruedInterest,
  calculatePayoffSummary,
  CreatePawnItemInputSchema,
  formatItemSummary,
  type PawnItem,
} from '../src/lib/pawn.js'
import * as dynamo from '../src/lib/dynamo.js'
import { handler as createHandler } from '../src/handlers/createItem.js'
import { handler as closeHandler } from '../src/handlers/closeItem.js'
import { handler as listHandler } from '../src/handlers/listItems.js'

function makeJwtEvent(
  overrides: Partial<APIGatewayProxyEventV2WithJWTAuthorizer> = {},
  groups: string[] | string = ['Admins'],
): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    version: '2.0',
    routeKey: 'POST /items',
    rawPath: '/items',
    rawQueryString: '',
    headers: {},
    requestContext: {
      accountId: '123456789012',
      apiId: 'api-id',
      domainName: 'example.com',
      domainPrefix: 'api',
      http: {
        method: 'POST',
        path: '/items',
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'vitest',
      },
      requestId: 'req-1',
      routeKey: 'POST /items',
      stage: 'dev',
      time: '25/Nov/2026:12:00:00 +0000',
      timeEpoch: 1795608000000,
      authorizer: {
        principalId: 'admin-sub',
        integrationLatency: 0,
        jwt: {
          claims: {
            sub: 'admin-sub',
            email: 'admin@vaultpawn.example',
            'cognito:groups': groups as unknown as string,
          },
          scopes: [],
        },
      },
    },
    isBase64Encoded: false,
    ...overrides,
  }
}

describe('pawn domain calculations & validation', () => {
  it('formats item summaries cleanly as name-quantity', () => {
    expect(
      formatItemSummary([
        { name: 'chain', category: 'Gold & Jewelry', quantity: 1 },
        { name: 'ring', category: 'Gold & Jewelry', quantity: 2 },
      ]),
    ).toBe('chain-1, ring-2')
  })

  it('computes monthly simple interest prorated daily', () => {
    const { elapsedDays, accruedInterest } = calculateAccruedInterest(
      1000,
      3,
      'monthly',
      '2026-10-01',
      '2026-10-31',
    )
    expect(elapsedDays).toBe(30)
    expect(accruedInterest).toBe(30)
  })

  it('flags overdue active items past endDate', () => {
    const payoff = calculatePayoffSummary(
      {
        amountGiven: 500,
        interestRate: 2,
        interestPeriod: 'monthly',
        startDate: '2026-09-01',
        endDate: '2026-10-01',
        status: 'ACTIVE',
      },
      '2026-10-16',
    )
    expect(payoff.isOverdue).toBe(true)
    expect(payoff.daysPastMaturity).toBe(15)
    expect(payoff.totalPayoff).toBe(515)
  })

  it('rejects endDate earlier than startDate', () => {
    const result = CreatePawnItemInputSchema.safeParse({
      items: [{ name: 'chain', category: 'Gold & Jewelry', quantity: 1 }],
      personInfo: {
        name: 'John Doe',
        address: '123 Market Street',
        contact: '555-0100',
      },
      amountGiven: 400,
      interestRate: 2,
      interestPeriod: 'monthly',
      startDate: '2026-11-10',
      endDate: '2026-11-01',
    })
    expect(result.success).toBe(false)
  })
})

describe('Lambda handler authorization & DynamoDB flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    process.env.PAWN_ITEMS_TABLE = 'test-pawn-items'
    process.env.ADMIN_GROUP_NAME = 'Admins'
  })

  it('returns 403 when user is not in Admins group', async () => {
    const res = await listHandler(makeJwtEvent({}, ['Users']))
    expect(typeof res === 'object' && 'statusCode' in res ? res.statusCode : 0).toBe(403)
  })

  it('creates a new pawn item when authorized', async () => {
    const createSpy = vi
      .spyOn(dynamo, 'createPawnItem')
      .mockImplementation(async (item) => item)

    const event = makeJwtEvent({
      body: JSON.stringify({
        items: [
          { name: 'chain', category: 'Gold & Jewelry', quantity: 1, weightGrams: 18.5 },
          { name: 'ring', category: 'Gold & Jewelry', quantity: 2, weightGrams: 9.2 },
        ],
        personInfo: {
          name: 'Elena Rostova',
          address: '442 Oakwood Ave, Suite 4',
          contact: '+1-555-0192',
        },
        amountGiven: 1200,
        estimatedValue: 1850,
        interestRate: 2.5,
        interestPeriod: 'monthly',
        startDate: '2026-11-01',
        endDate: '2026-12-01',
        storageLocation: 'Vault A-12',
      }),
    })

    const res = (await createHandler(event)) as { statusCode: number; body: string }
    expect(res.statusCode).toBe(201)
    expect(createSpy).toHaveBeenCalledTimes(1)
    const parsed = JSON.parse(res.body)
    expect(parsed.item.itemSummary).toBe('chain-1, ring-2')
    expect(parsed.item.status).toBe('ACTIVE')
    expect(parsed.item.createdBy).toBe('admin@vaultpawn.example')
  })

  it('returns 409 when closing an already closed item', async () => {
    const closedItem: PawnItem = {
      id: 'item-1',
      ticketNumber: 'PB-20261101-ABCD',
      items: [{ name: 'chain', category: 'Gold & Jewelry', quantity: 1 }],
      itemSummary: 'chain-1',
      personInfo: {
        name: 'Elena Rostova',
        address: '442 Oakwood Ave',
        contact: '+1-555-0192',
      },
      amountGiven: 1200,
      interestRate: 2.5,
      interestPeriod: 'monthly',
      startDate: '2026-11-01',
      endDate: '2026-12-01',
      status: 'CLOSED',
      closedAt: '2026-11-20T10:00:00.000Z',
      settlementAmount: 1219,
      closedBy: 'admin@vaultpawn.example',
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-20T10:00:00.000Z',
      createdBy: 'admin@vaultpawn.example',
    }

    vi.spyOn(dynamo, 'getPawnItemById').mockResolvedValue(closedItem)

    const res = (await closeHandler(
      makeJwtEvent({
        pathParameters: { id: 'item-1' },
        body: JSON.stringify({ closureNotes: 'Duplicate attempt' }),
      }),
    )) as { statusCode: number; body: string }

    expect(res.statusCode).toBe(409)
  })

  it('closes an active item with computed settlement', async () => {
    const activeItem: PawnItem = {
      id: 'item-2',
      ticketNumber: 'PB-20261101-WXYZ',
      items: [{ name: 'ring', category: 'Gold & Jewelry', quantity: 2 }],
      itemSummary: 'ring-2',
      personInfo: {
        name: 'Marcus Vance',
        address: '78 Pine Lane',
        contact: '+1-555-0144',
      },
      amountGiven: 1000,
      interestRate: 3,
      interestPeriod: 'monthly',
      startDate: '2026-10-01',
      endDate: '2026-11-01',
      status: 'ACTIVE',
      createdAt: '2026-10-01T09:00:00.000Z',
      updatedAt: '2026-10-01T09:00:00.000Z',
      createdBy: 'admin@vaultpawn.example',
    }

    vi.spyOn(dynamo, 'getPawnItemById').mockResolvedValue(activeItem)
    vi.spyOn(dynamo, 'closePawnItem').mockImplementation(async (params) => ({
      ...activeItem,
      status: 'CLOSED',
      closedAt: params.closedAt,
      settlementAmount: params.settlementAmount,
      closureNotes: params.closureNotes,
      closedBy: params.closedBy,
      updatedAt: params.closedAt,
    }))

    const res = (await closeHandler(
      makeJwtEvent({
        pathParameters: { id: 'item-2' },
        body: JSON.stringify({
          closedAt: '2026-10-31T12:00:00.000Z',
          closureNotes: 'Paid in full by cash',
        }),
      }),
    )) as { statusCode: number; body: string }

    expect(res.statusCode).toBe(200)
    const parsed = JSON.parse(res.body)
    expect(parsed.item.status).toBe('CLOSED')
    expect(parsed.item.settlementAmount).toBe(1030)
  })
})
