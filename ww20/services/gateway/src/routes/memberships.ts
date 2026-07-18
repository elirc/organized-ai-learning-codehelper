/**
 * What this file does:
 * Handles membership reads and invite commands at the platform edge, then forwards them to the users service.
 * What calls it:
 * `services/gateway/src/app.ts` and the React Query hooks in `apps/web/src/hooks/use-platform-api.ts`.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts`, `packages/contracts/src/schemas/common.ts`,
 * and `services/gateway/src/clients/service-client.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trusting tenant IDs from the browser instead of using the authenticated session tenant.
 */
import { authorizeRequest } from "@platform/core";
import { inviteMemberInputSchema } from "@platform/contracts";
import type { FastifyInstance } from "fastify";

import { ServiceClient } from "../clients/service-client.js";
import { gatewayConfig } from "../lib/config.js";

const usersClient = new ServiceClient({ baseUrl: gatewayConfig.usersServiceUrl });

export const registerMembershipRoutes = (app: FastifyInstance) => {
  app.get("/api/tenant/memberships", async (request, reply) => {
    const auth = authorizeRequest(request, reply, gatewayConfig.jwtSecret, "listMembers");

    if (!auth) {
      return reply;
    }

    const data = await usersClient.request("/internal/tenant/memberships", {
      method: "GET",
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.send(data);
  });

  app.post("/api/tenant/memberships/invite", async (request, reply) => {
    const auth = authorizeRequest(request, reply, gatewayConfig.jwtSecret, "inviteMember");

    if (!auth) {
      return reply;
    }

    const input = inviteMemberInputSchema.parse(request.body);

    // We intentionally ignore any tenant ID from the browser and trust the verified session tenant instead.
    const data = await usersClient.request("/internal/tenant/memberships/invite", {
      method: "POST",
      body: JSON.stringify(input),
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.code(201).send(data);
  });
};
