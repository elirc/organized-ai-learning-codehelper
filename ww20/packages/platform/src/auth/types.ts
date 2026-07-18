/**
 * What this file does:
 * Defines the shared auth/session types that every HTTP layer and service uses.
 * What calls it:
 * `packages/platform/src/auth/session.ts`, `packages/platform/src/auth/permissions.ts`,
 * and the route files in `services/gateway/src/routes` and each domain service.
 * What it calls:
 * No local code; this is the root vocabulary for auth context.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating roles as free-form strings, which quietly breaks authorization reviews later.
 */
export const roleHierarchy = [
  "platform_admin",
  "tenant_admin",
  "billing_manager",
  "support_agent",
  "tenant_member"
] as const;

export type Role = (typeof roleHierarchy)[number];

export type SessionContext = {
  userId: string;
  email: string;
  tenantId: string;
  role: Role;
};

export type AuthenticatedRequestContext = {
  session: SessionContext;
  traceId: string;
  correlationId: string;
};
