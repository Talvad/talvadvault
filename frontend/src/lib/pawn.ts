import { z } from "zod";

export const ITEM_STATUSES = ["ACTIVE", "CLOSED"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const INTEREST_PERIODS = ["monthly", "annual"] as const;
export type InterestPeriod = (typeof INTEREST_PERIODS)[number];

export const PLEDGED_CATEGORIES = [
  "Gold & Jewelry",
  "Watches",
  "Electronics",
  "Bullion",
  "Musical Instruments",
  "Collectibles",
  "Other",
] as const;

export const PledgedAssetSchema = z.object({
  name: z.string().trim().min(1, "Asset name is required").max(120),
  category: z.string().trim().min(1).max(60).default("Gold & Jewelry"),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(1000),
  weightGrams: z.coerce.number().nonnegative().max(100000).optional(),
  purity: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(300).optional(),
});

export type PledgedAsset = z.infer<typeof PledgedAssetSchema>;

export const PersonInfoSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(120),
  address: z.string().trim().min(5, "Address is required").max(300),
  contact: z.string().trim().min(6, "Primary contact is required").max(40),
  alternateContact: z.string().trim().max(40).optional(),
  governmentIdLast4: z.string().trim().max(20).optional(),
});

export type PersonInfo = z.infer<typeof PersonInfoSchema>;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const CreatePawnItemInputSchema = z
  .object({
    items: z
      .array(PledgedAssetSchema)
      .min(1, "At least one pledged item is required")
      .max(25),
    personInfo: PersonInfoSchema,
    amountGiven: z.coerce
      .number()
      .positive("Amount given must be greater than 0")
      .max(10_000_000),
    estimatedValue: z.coerce.number().positive().max(50_000_000).optional(),
    interestRate: z.coerce
      .number()
      .nonnegative("Interest rate cannot be negative")
      .max(100),
    interestPeriod: z.enum(INTEREST_PERIODS).default("monthly"),
    startDate: z.string().regex(isoDateRegex, "Start date must be YYYY-MM-DD"),
    endDate: z.string().regex(isoDateRegex, "End date must be YYYY-MM-DD"),
    storageLocation: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export type CreatePawnItemInput = z.infer<typeof CreatePawnItemInputSchema>;

export const ClosePawnItemInputSchema = z.object({
  settlementAmount: z.coerce
    .number()
    .nonnegative("Settlement amount cannot be negative")
    .max(100_000_000)
    .optional(),
  closureNotes: z.string().trim().max(1000).optional(),
  closedAt: z.string().datetime().optional(),
});

export type ClosePawnItemInput = z.infer<typeof ClosePawnItemInputSchema>;

export interface PayoffSummary {
  principal: number;
  elapsedDays: number;
  accruedInterest: number;
  totalPayoff: number;
  isOverdue: boolean;
  daysPastMaturity: number;
}

export interface PawnItem {
  id: string;
  ticketNumber: string;
  items: PledgedAsset[];
  itemSummary: string;
  personInfo: PersonInfo;
  amountGiven: number;
  estimatedValue?: number;
  interestRate: number;
  interestPeriod: InterestPeriod;
  startDate: string;
  endDate: string;
  status: ItemStatus;
  storageLocation?: string;
  notes?: string;
  closedAt?: string;
  settlementAmount?: number;
  closureNotes?: string;
  closedBy?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  payoff?: PayoffSummary;
}

export function formatItemSummary(items: PledgedAsset[]): string {
  return items
    .map((asset) => `${asset.name.trim()}-${asset.quantity}`)
    .join(", ");
}

function parseUtcDateOnly(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function toUtcDateOnlyString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function calculateAccruedInterest(
  amountGiven: number,
  interestRate: number,
  interestPeriod: InterestPeriod,
  startDate: string,
  asOfDate: Date | string = new Date(),
): { elapsedDays: number; accruedInterest: number } {
  const startMs = parseUtcDateOnly(startDate);
  const asOfString =
    typeof asOfDate === "string"
      ? asOfDate.slice(0, 10)
      : toUtcDateOnlyString(asOfDate);
  const asOfMs = parseUtcDateOnly(asOfString);

  const elapsedDays = Math.max(0, Math.floor((asOfMs - startMs) / 86_400_000));
  const periodDays = interestPeriod === "annual" ? 365 : 30;
  const rawInterest =
    amountGiven * (interestRate / 100) * (elapsedDays / periodDays);
  const accruedInterest = Math.round(rawInterest * 100) / 100;

  return { elapsedDays, accruedInterest };
}

export function calculatePayoffSummary(
  item: Pick<
    PawnItem,
    | "amountGiven"
    | "interestRate"
    | "interestPeriod"
    | "startDate"
    | "endDate"
    | "status"
    | "closedAt"
  >,
  asOfDate: Date | string = item.status === "CLOSED" && item.closedAt
    ? item.closedAt
    : new Date(),
): PayoffSummary {
  const asOfString =
    typeof asOfDate === "string"
      ? asOfDate.slice(0, 10)
      : toUtcDateOnlyString(asOfDate);
  const { elapsedDays, accruedInterest } = calculateAccruedInterest(
    item.amountGiven,
    item.interestRate,
    item.interestPeriod,
    item.startDate,
    asOfString,
  );

  const endMs = parseUtcDateOnly(item.endDate);
  const asOfMs = parseUtcDateOnly(asOfString);
  const daysPastMaturity = Math.max(
    0,
    Math.floor((asOfMs - endMs) / 86_400_000),
  );

  return {
    principal: item.amountGiven,
    elapsedDays,
    accruedInterest,
    totalPayoff: Math.round((item.amountGiven + accruedInterest) * 100) / 100,
    isOverdue: item.status === "ACTIVE" && daysPastMaturity > 0,
    daysPastMaturity,
  };
}

export function formatCurrency(amount: number): string {
  const currency = process.env.NEXT_PUBLIC_CURRENCY || "USD";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIsoDate(isoDate: string, days: number): string {
  const ms = parseUtcDateOnly(isoDate) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}
