import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from "aws-lambda";
import { v4 as uuidv4 } from "uuid";
import { requireAdminIdentity } from "../lib/auth";
import { createPawnItem } from "../lib/dynamo";
import { handleError, jsonResponse } from "../lib/http";
import {
  calculatePayoffSummary,
  CreatePawnItemInputSchema,
  formatItemSummary,
  generateTicketNumber,
  type PawnItem,
} from "../lib/pawn";

export async function handler(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): Promise<APIGatewayProxyResultV2> {
  try {
    const admin = requireAdminIdentity(event);

    let rawBody: unknown;
    try {
      rawBody = event.body ? JSON.parse(event.body) : {};
    } catch {
      return jsonResponse(400, { error: "Invalid JSON request body" });
    }

    const parsed = CreatePawnItemInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonResponse(400, {
        error: "Validation failed",
        issues: parsed.error.flatten(),
      });
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const id = uuidv4();
    const input = parsed.data;

    const item: PawnItem = {
      id,
      ticketNumber: generateTicketNumber(now, id.slice(0, 4)),
      items: input.items,
      itemSummary: formatItemSummary(input.items),
      personInfo: input.personInfo,
      amountGiven: input.amountGiven,
      estimatedValue: input.estimatedValue,
      interestRate: input.interestRate,
      interestPeriod: input.interestPeriod,
      startDate: input.startDate,
      endDate: input.endDate,
      status: "ACTIVE",
      storageLocation: input.storageLocation,
      notes: input.notes,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: admin.email,
    };

    await createPawnItem(item);

    return jsonResponse(201, {
      item: {
        ...item,
        payoff: calculatePayoffSummary(item),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
