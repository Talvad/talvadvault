import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'

export interface AdminIdentity {
  sub: string
  email: string
  groups: string[]
}

export class ForbiddenError extends Error {
  readonly statusCode = 403
  constructor(message = 'Admin privileges required') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

export class UnauthorizedError extends Error {
  readonly statusCode = 401
  constructor(message = 'Authentication required') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

function parseGroupsClaim(rawGroups: unknown): string[] {
  if (Array.isArray(rawGroups)) {
    return rawGroups.map((group) => String(group))
  }
  if (typeof rawGroups === 'string') {
    const trimmed = rawGroups.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          return parsed.map((g) => String(g))
        }
      } catch {
        // Fallback to comma-separated / bracket-stripped parsing
      }
      return trimmed
        .slice(1, -1)
        .split(/[,\s]+/)
        .map((s) => s.replace(/^["']|["']$/g, '').trim())
        .filter(Boolean)
    }
    return trimmed.split(/[,\s]+/).filter(Boolean)
  }
  return []
}

export function requireAdminIdentity(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): AdminIdentity {
  const claims = event.requestContext?.authorizer?.jwt?.claims as
    | Record<string, unknown>
    | undefined

  if (!claims || !claims.sub) {
    throw new UnauthorizedError('Missing or invalid JWT claims')
  }

  const requiredGroup = process.env.ADMIN_GROUP_NAME || 'Admins'
  const groups = parseGroupsClaim(claims['cognito:groups'])

  if (!groups.includes(requiredGroup)) {
    throw new ForbiddenError(`User is not a member of the ${requiredGroup} group`)
  }

  const email =
    typeof claims.email === 'string'
      ? claims.email
      : typeof claims['cognito:username'] === 'string'
        ? claims['cognito:username']
        : String(claims.sub)

  return {
    sub: String(claims.sub),
    email,
    groups,
  }
}
