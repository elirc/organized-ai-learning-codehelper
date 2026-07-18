/**
 * What this file does:
 * Wraps a route with session verification and permission enforcement so handlers stay focused on business logic.
 * What calls it:
 * Every protected route in `services/gateway/src/routes`, `services/users-service/src/routes`,
 * `services/billing-service/src/routes`, and `services/notifications-service/src/routes`.
 * What it calls:
 * `packages/platform/src/auth/session.ts` and `packages/platform/src/http/route-context.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Calling the service layer before auth runs, which can leak timing and existence information.
 */
import type { FastifyReply, FastifyRequest } from "fastify";

import { requirePermission, requireSession } from "../auth/session.js";
import type { Permission } from "../auth/permissions.js";
import { buildRequestTrace } from "./route-context.js";

export const authorizeRequest = (
  request: FastifyRequest,
  reply: FastifyReply,
  secret: string,
  permission: Permission
) => {
  const session = requireSession(request, reply, secret);

  if (!session) {
    return undefined;
  }

  if (!requirePermission(session.role, permission, reply)) {
    return undefined;
  }

  // We derive the request context only after auth succeeds so downstream code cannot accidentally log or act on unauthenticated identity data.
  return {
    session,
    ...buildRequestTrace(request)
  };
};
