import type { APIGatewayProxyResultV2 } from "aws-lambda";
import { ForbiddenError, UnauthorizedError } from "./auth";
import { ItemAlreadyClosedError, ItemNotFoundError } from "./dynamo";

export function jsonResponse(
  statusCode: number,
  body: unknown,
): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  };
}

export function handleError(error: unknown): APIGatewayProxyResultV2 {
  if (
    error instanceof UnauthorizedError ||
    error instanceof ForbiddenError ||
    error instanceof ItemNotFoundError ||
    error instanceof ItemAlreadyClosedError
  ) {
    return jsonResponse(error.statusCode, { error: error.message });
  }

  console.error("Unhandled Lambda error:", error);
  return jsonResponse(500, { error: "Internal server error" });
}
