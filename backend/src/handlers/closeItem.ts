import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from "aws-lambda";
import { requireAdminIdentity } from "../lib/auth";
import { closePawnItem, getPawnItemById } from "../lib/dynamo";
import { handleError, jsonResponse } from "../lib/http";
import { calculatePayoffSummary, ClosePawnItemInputSchema } from "../lib/pawn";

export async function handler(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): Promise<APIGatewayProxyResultV2> {
  try {
    const admin = requireAdminIdentity(event);

    const id = event.pathParameters?.id;
    if (!id) {
      return jsonResponse(400, { error: "Missing item id path parameter" });
    }

    let rawBody: unknown = {};
    if (event.body) {
      try {
        rawBody = JSON.parse(event.body);
      } catch {
        return jsonResponse(400, { error: "Invalid JSON request body" });
      }
    }

    const parsed = ClosePawnItemInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonResponse(400, {
        error: "Validation failed",
        issues: parsed.error.flatten(),
      });
    }

    const existing = await getPawnItemById(id);
    if (!existing) {
      return jsonResponse(404, { error: "Pawn item not found" });
    }
    if (existing.status === "CLOSED") {
      return jsonResponse(409, { error: "Pawn item is already closed" });
    }

    const closedAt = parsed.data.closedAt ?? new Date().toISOString();
    const computedPayoff = calculatePayoffSummary(existing, closedAt);
    const settlementAmount =
      parsed.data.settlementAmount ?? computedPayoff.totalPayoff;

    const closed = await closePawnItem({
      id,
      closedAt,
      settlementAmount,
      closureNotes: parsed.data.closureNotes,
      closedBy: admin.email,
    });

    return jsonResponse(200, {
      item: {
        ...closed,
        payoff: calculatePayoffSummary(closed, closedAt),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
