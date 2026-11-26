import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from "aws-lambda";
import { requireAdminIdentity } from "../lib/auth";
import { getPawnItemById } from "../lib/dynamo";
import { handleError, jsonResponse } from "../lib/http";
import { calculatePayoffSummary } from "../lib/pawn";

export async function handler(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): Promise<APIGatewayProxyResultV2> {
  try {
    requireAdminIdentity(event);

    const id = event.pathParameters?.id;
    if (!id) {
      return jsonResponse(400, { error: "Missing item id path parameter" });
    }

    const item = await getPawnItemById(id);
    if (!item) {
      return jsonResponse(404, { error: "Pawn item not found" });
    }

    return jsonResponse(200, {
      item: {
        ...item,
        payoff: calculatePayoffSummary(item),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
