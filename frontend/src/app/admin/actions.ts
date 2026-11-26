"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearAdminSessionCookies,
  completeNewPasswordChallenge,
  getAdminSession,
  loginWithCognito,
  setAdminSessionCookies,
} from "@/lib/auth";
import { closePawnItemApi, createPawnItemApi } from "@/lib/api";
import {
  ClosePawnItemInputSchema,
  CreatePawnItemInputSchema,
  type PawnItem,
} from "@/lib/pawn";

export interface LoginActionState {
  error?: string;
  challenge?: {
    type: "NEW_PASSWORD_REQUIRED";
    session: string;
    email: string;
  };
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    const result = await loginWithCognito(email, password);
    if (result.status === "NEW_PASSWORD_REQUIRED") {
      return {
        challenge: {
          type: "NEW_PASSWORD_REQUIRED",
          session: result.session,
          email: result.email,
        },
      };
    }

    await setAdminSessionCookies(
      result.idToken,
      result.refreshToken,
      result.expiresIn,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to sign in.";
    return { error: message };
  }

  redirect("/admin");
}

export async function completeNewPasswordAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const session = String(formData.get("session") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  if (!email || !session || newPassword.length < 10) {
    return {
      error: "New password must be at least 10 characters.",
      challenge: { type: "NEW_PASSWORD_REQUIRED", session, email },
    };
  }

  try {
    const result = await completeNewPasswordChallenge(
      email,
      newPassword,
      session,
    );
    await setAdminSessionCookies(
      result.idToken,
      result.refreshToken,
      result.expiresIn,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update password.";
    return {
      error: message,
      challenge: { type: "NEW_PASSWORD_REQUIRED", session, email },
    };
  }

  redirect("/admin");
}

export async function logoutAction() {
  await clearAdminSessionCookies();
  redirect("/admin/login");
}

export interface MutationResult {
  ok: boolean;
  error?: string;
  item?: PawnItem;
}

export async function createPawnItemAction(
  payload: unknown,
): Promise<MutationResult> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      error: "Your admin session has expired. Please sign in again.",
    };
  }

  const parsed = CreatePawnItemInputSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Please check the form fields.",
    };
  }

  try {
    const item = await createPawnItemApi(session.idToken, parsed.data);
    updateTag("admin-items");
    revalidatePath("/admin");
    return { ok: true, item };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create item.",
    };
  }
}

export async function closePawnItemAction(
  id: string,
  payload: unknown,
): Promise<MutationResult> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      error: "Your admin session has expired. Please sign in again.",
    };
  }

  const parsed = ClosePawnItemInputSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Invalid closure payload.",
    };
  }

  try {
    const item = await closePawnItemApi(session.idToken, id, parsed.data);
    updateTag("admin-items");
    revalidatePath("/admin");
    return { ok: true, item };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to close item.",
    };
  }
}
