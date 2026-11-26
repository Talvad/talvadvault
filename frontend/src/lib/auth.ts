import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { cookies } from "next/headers";
import { connection } from "next/server";

export const ADMIN_TOKEN_COOKIE = "vault_admin_token";
export const ADMIN_REFRESH_COOKIE = "vault_admin_refresh";

export interface AdminSession {
  sub: string;
  email: string;
  groups: string[];
  idToken: string;
}

function getCognitoConfig() {
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;
  const region = process.env.AWS_REGION || "us-east-1";

  if (!userPoolId || !clientId) {
    throw new Error(
      "Missing COGNITO_USER_POOL_ID or COGNITO_CLIENT_ID environment variables.",
    );
  }

  return { userPoolId, clientId, region };
}

function getCognitoClient() {
  const { region } = getCognitoConfig();
  return new CognitoIdentityProviderClient({ region });
}

let cachedVerifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;

function getJwtVerifier() {
  const { userPoolId, clientId } = getCognitoConfig();
  if (!cachedVerifier) {
    cachedVerifier = CognitoJwtVerifier.create({
      userPoolId,
      tokenUse: "id",
      clientId,
    });
  }
  return cachedVerifier;
}

export type LoginResult =
  | {
      status: "AUTHENTICATED";
      idToken: string;
      refreshToken?: string;
      expiresIn: number;
    }
  | {
      status: "NEW_PASSWORD_REQUIRED";
      session: string;
      email: string;
    };

export async function loginWithCognito(
  email: string,
  password: string,
): Promise<LoginResult> {
  const { clientId } = getCognitoConfig();
  const client = getCognitoClient();

  const response = await client.send(
    new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: clientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    }),
  );

  if (response.ChallengeName === "NEW_PASSWORD_REQUIRED" && response.Session) {
    return {
      status: "NEW_PASSWORD_REQUIRED",
      session: response.Session,
      email,
    };
  }

  const idToken = response.AuthenticationResult?.IdToken;
  if (!idToken) {
    throw new Error("Authentication did not return an ID token.");
  }

  await verifyAdminIdToken(idToken);

  return {
    status: "AUTHENTICATED",
    idToken,
    refreshToken: response.AuthenticationResult?.RefreshToken,
    expiresIn: response.AuthenticationResult?.ExpiresIn ?? 3600,
  };
}

export async function completeNewPasswordChallenge(
  email: string,
  newPassword: string,
  session: string,
): Promise<{ idToken: string; refreshToken?: string; expiresIn: number }> {
  const { clientId } = getCognitoConfig();
  const client = getCognitoClient();

  const response = await client.send(
    new RespondToAuthChallengeCommand({
      ClientId: clientId,
      ChallengeName: "NEW_PASSWORD_REQUIRED",
      Session: session,
      ChallengeResponses: {
        USERNAME: email,
        NEW_PASSWORD: newPassword,
      },
    }),
  );

  const idToken = response.AuthenticationResult?.IdToken;
  if (!idToken) {
    throw new Error("Password update did not return an ID token.");
  }

  await verifyAdminIdToken(idToken);

  return {
    idToken,
    refreshToken: response.AuthenticationResult?.RefreshToken,
    expiresIn: response.AuthenticationResult?.ExpiresIn ?? 3600,
  };
}

export async function verifyAdminIdToken(
  idToken: string,
): Promise<AdminSession> {
  await connection();
  const verifier = getJwtVerifier();
  const payload = await verifier.verify(idToken);
  const rawGroups = payload["cognito:groups"];
  const groups = Array.isArray(rawGroups) ? rawGroups.map(String) : [];

  if (!groups.includes("Admins")) {
    throw new Error(
      "Access denied: account does not belong to the Admins group.",
    );
  }

  return {
    sub: String(payload.sub),
    email:
      typeof payload.email === "string"
        ? payload.email
        : String(payload["cognito:username"] ?? payload.sub),
    groups,
    idToken,
  };
}

export async function setAdminSessionCookies(
  idToken: string,
  refreshToken?: string,
  expiresIn = 3600,
) {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(ADMIN_TOKEN_COOKIE, idToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
  });

  if (refreshToken) {
    cookieStore.set(ADMIN_REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export async function clearAdminSessionCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_TOKEN_COOKIE);
  cookieStore.delete(ADMIN_REFRESH_COOKIE);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return null;
  }

  try {
    return await verifyAdminIdToken(token);
  } catch {
    const refreshToken = cookieStore.get(ADMIN_REFRESH_COOKIE)?.value;
    if (!refreshToken) {
      return null;
    }
    try {
      const { clientId } = getCognitoConfig();
      const client = getCognitoClient();
      const refreshed = await client.send(
        new InitiateAuthCommand({
          AuthFlow: "REFRESH_TOKEN_AUTH",
          ClientId: clientId,
          AuthParameters: {
            REFRESH_TOKEN: refreshToken,
          },
        }),
      );
      const nextIdToken = refreshed.AuthenticationResult?.IdToken;
      if (!nextIdToken) {
        return null;
      }
      const verified = await verifyAdminIdToken(nextIdToken);
      return verified;
    } catch {
      return null;
    }
  }
}
