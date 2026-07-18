/**
 * What this file does:
 * Exposes a development-only login endpoint that mints a shared JWT for the demo platform.
 * What calls it:
 * `apps/web/src/lib/api-client.ts` during sign-in.
 * What it calls:
 * `packages/platform/src/auth/session.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mixing dev-login behavior into production auth code without an explicit boundary.
 */
import { signSession } from "@platform/core";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { gatewayConfig } from "../lib/config.js";

const devLoginSchema = z.object({
  userId: z.string().uuid(),
  email: z.email(),
  tenantId: z.string().uuid(),
  role: z.enum([
    "platform_admin",
    "tenant_admin",
    "billing_manager",
    "support_agent",
    "tenant_member"
  ])
});

export const registerAuthRoutes = (app: FastifyInstance) => {
  app.post("/api/auth/dev-login", async (request, reply) => {
    const session = devLoginSchema.parse(request.body);
    const accessToken = signSession(session, gatewayConfig.jwtSecret);

    return reply.send({ accessToken, session });
  });
};
