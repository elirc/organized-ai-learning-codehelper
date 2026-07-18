/**
 * What this file does:
 * Signs and verifies the shared session token, then enforces role-based permissions at the HTTP edge.
 * What calls it:
 * Service route files such as `services/gateway/src/routes/auth.ts` and `services/billing-service/src/routes/invoices.ts`.
 * What it calls:
 * `packages/platform/src/auth/permissions.ts` and `packages/platform/src/auth/types.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Verifying the JWT but forgetting to verify tenant context, which creates cross-tenant data leak risk.
 */
import jwt from "jsonwebtoken";
import { z } from "zod";

import type { FastifyReply, FastifyRequest } from "fastify";

import { can, type Permission } from "./permissions.js";
import { type Role, type SessionContext, roleHierarchy } from "./types.js";

const sessionPayloadSchema = z.object({
  userId: z.string().uuid(),
  email: z.email(),
  tenantId: z.string().uuid(),
  role: z.enum(roleHierarchy)
});

export const signSession = (session: SessionContext, secret: string) =>
  jwt.sign(session, secret, { expiresIn: "8h" });

export const verifySessionToken = (token: string, secret: string) =>
  sessionPayloadSchema.parse(jwt.verify(token, secret));

export const requireSession = (
  request: FastifyRequest,
  reply: FastifyReply,
  secret: string
): SessionContext | undefined => {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;

  if (!token) {
    reply.code(401).send({ error: "AUTH_REQUIRED" });
    return undefined;
  }

  try {
    return verifySessionToken(token, secret);
  } catch {
    // ⚠️ SENIOR NOTE: Returning the same class of auth failure for malformed and expired tokens avoids leaking token-validity details to attackers.
    reply.code(401).send({ error: "INVALID_SESSION" });
    return undefined;
  }
};

export const requirePermission = (
  role: Role,
  permission: Permission,
  reply: FastifyReply
): boolean => {
  if (!can(role, permission)) {
    reply.code(403).send({ error: "FORBIDDEN", permission });
    return false;
  }

  return true;
};
