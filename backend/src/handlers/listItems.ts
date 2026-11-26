import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from "aws-lambda";
import { requireAdminIdentity } from "../lib/auth";
import { listPawnItems } from "../lib/dynamo";
import { handleError, jsonResponse } from "../lib/http";
import {
  calculatePayoffSummary,
  ITEM_STATUSES,
  type ItemStatus,
} from "../lib/pawn";

export async function handler(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): Promise<APIGatewayProxyResultV2> {
  try {
    requireAdminIdentity(event);

    const rawStatus = event.queryStringParameters?.status?.toUpperCase();
    const status: ItemStatus | undefined =
      rawStatus && (ITEM_STATUSES as readonly string[]).includes(rawStatus)
        ? (rawStatus as ItemStatus)
        : undefined;
    const search = event.queryStringParameters?.search;

    const items = await listPawnItems({ status, search });
    const enriched = items.map((item) => ({
      ...item,
      payoff: calculatePayoffSummary(item),
    }));

    return jsonResponse(200, {
      items: enriched,
      count: enriched.length,
    });
  } catch (error) {
    return handleError(error);
  }
}
