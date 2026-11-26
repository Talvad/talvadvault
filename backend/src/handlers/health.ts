import type { APIGatewayProxyResultV2 } from "aws-lambda";
import { jsonResponse } from "../lib/http";

export async function handler(): Promise<APIGatewayProxyResultV2> {
  return jsonResponse(200, {
    ok: true,
    service: "vault-pawn-backend",
    timestamp: new Date().toISOString(),
  });
}
