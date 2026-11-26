import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { ItemStatus, PawnItem } from "./pawn";

const client = new DynamoDBClient({});
const defaultDocClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const STATUS_INDEX_NAME = "StatusCreatedAtIndex";

function getTableName(): string {
  const tableName = process.env.PAWN_ITEMS_TABLE;
  if (!tableName) {
    throw new Error("PAWN_ITEMS_TABLE environment variable is not configured");
  }
  return tableName;
}

export async function listPawnItems(
  options: { status?: ItemStatus; search?: string } = {},
  docClient: DynamoDBDocumentClient = defaultDocClient,
): Promise<PawnItem[]> {
  const tableName = getTableName();
  let items: PawnItem[] = [];

  if (options.status) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: tableName,
        IndexName: STATUS_INDEX_NAME,
        KeyConditionExpression: "#status = :status",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": options.status,
        },
        ScanIndexForward: false,
      }),
    );
    items = (result.Items ?? []) as PawnItem[];
  } else {
    const result = await docClient.send(
      new ScanCommand({
        TableName: tableName,
      }),
    );
    items = ((result.Items ?? []) as PawnItem[]).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  if (options.search && options.search.trim().length > 0) {
    const needle = options.search.trim().toLowerCase();
    items = items.filter((item) => {
      return (
        item.id.toLowerCase().includes(needle) ||
        item.ticketNumber.toLowerCase().includes(needle) ||
        item.itemSummary.toLowerCase().includes(needle) ||
        item.personInfo.name.toLowerCase().includes(needle) ||
        item.personInfo.contact.toLowerCase().includes(needle) ||
        item.personInfo.address.toLowerCase().includes(needle)
      );
    });
  }

  return items;
}

export async function getPawnItemById(
  id: string,
  docClient: DynamoDBDocumentClient = defaultDocClient,
): Promise<PawnItem | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: getTableName(),
      Key: { id },
    }),
  );
  return (result.Item as PawnItem | undefined) ?? null;
}

export async function createPawnItem(
  item: PawnItem,
  docClient: DynamoDBDocumentClient = defaultDocClient,
): Promise<PawnItem> {
  await docClient.send(
    new PutCommand({
      TableName: getTableName(),
      Item: item,
      ConditionExpression: "attribute_not_exists(id)",
    }),
  );
  return item;
}

export class ItemAlreadyClosedError extends Error {
  readonly statusCode = 409;
  constructor(message = "Pawn item is already closed") {
    super(message);
    this.name = "ItemAlreadyClosedError";
  }
}

export class ItemNotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message = "Pawn item not found") {
    super(message);
    this.name = "ItemNotFoundError";
  }
}

export async function closePawnItem(
  params: {
    id: string;
    closedAt: string;
    settlementAmount: number;
    closureNotes?: string;
    closedBy: string;
  },
  docClient: DynamoDBDocumentClient = defaultDocClient,
): Promise<PawnItem> {
  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: getTableName(),
        Key: { id: params.id },
        ConditionExpression: "attribute_exists(id) AND #status = :active",
        UpdateExpression:
          "SET #status = :closed, closedAt = :closedAt, settlementAmount = :settlementAmount, closedBy = :closedBy, updatedAt = :updatedAt" +
          (params.closureNotes !== undefined
            ? ", closureNotes = :closureNotes"
            : ""),
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":active": "ACTIVE",
          ":closed": "CLOSED",
          ":closedAt": params.closedAt,
          ":settlementAmount": params.settlementAmount,
          ":closedBy": params.closedBy,
          ":updatedAt": params.closedAt,
          ...(params.closureNotes !== undefined
            ? { ":closureNotes": params.closureNotes }
            : {}),
        },
        ReturnValues: "ALL_NEW",
      }),
    );

    return result.Attributes as PawnItem;
  } catch (error: unknown) {
    const errName = (error as { name?: string })?.name;
    if (errName === "ConditionalCheckFailedException") {
      const existing = await getPawnItemById(params.id, docClient);
      if (!existing) {
        throw new ItemNotFoundError();
      }
      throw new ItemAlreadyClosedError();
    }
    throw error;
  }
}
