import type {
  ClosePawnItemInput,
  CreatePawnItemInput,
  ItemStatus,
  PawnItem,
} from "./pawn";

function getApiBaseUrl(): string {
  const url = process.env.PAWN_API_URL;
  if (!url) {
    throw new Error(
      "PAWN_API_URL is not configured. Deploy the AWS SAM backend and set PAWN_API_URL in .env.local.",
    );
  }
  return url.replace(/\/+$/, "");
}

async function apiRequest<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!response.ok) {
    throw new Error(
      data.error || `Backend request failed (${response.status})`,
    );
  }

  return data;
}

export async function fetchPawnItems(
  token: string,
  params: { status?: ItemStatus; search?: string } = {},
): Promise<PawnItem[]> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const data = await apiRequest<{ items: PawnItem[] }>(
    `/items${suffix}`,
    token,
  );
  return data.items;
}

export async function createPawnItemApi(
  token: string,
  input: CreatePawnItemInput,
): Promise<PawnItem> {
  const data = await apiRequest<{ item: PawnItem }>("/items", token, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.item;
}

export async function closePawnItemApi(
  token: string,
  id: string,
  input: ClosePawnItemInput,
): Promise<PawnItem> {
  const data = await apiRequest<{ item: PawnItem }>(
    `/items/${id}/close`,
    token,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return data.item;
}
