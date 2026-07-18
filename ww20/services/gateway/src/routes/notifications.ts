/**
 * What this file does:
 * Exposes notification and dead-letter read APIs for operators through the gateway.
 * What calls it:
 * `services/gateway/src/app.ts` and the UI dashboard in `apps/web/src/app/page.tsx`.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts` and `services/gateway/src/clients/service-client.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reusing the same permission for tenant notifications and global dead-letter visibility.
 */
import { authorizeRequest } from "@platform/core";
import type { FastifyInstance } from "fastify";

import { ServiceClient } from "../clients/service-client.js";
import { gatewayConfig } from "../lib/config.js";

const notificationsClient = new ServiceClient({
  baseUrl: gatewayConfig.notificationsServiceUrl
});

export const registerNotificationRoutes = (app: FastifyInstance) => {
  app.get("/api/tenant/notifications", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      gatewayConfig.jwtSecret,
      "listNotifications"
    );

    if (!auth) {
      return reply;
    }

    const data = await notificationsClient.request("/internal/tenant/notifications", {
      method: "GET",
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.send(data);
  });

  app.get("/api/platform/dead-letters", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      gatewayConfig.jwtSecret,
      "listDeadLetters"
    );

    if (!auth) {
      return reply;
    }

    const data = await notificationsClient.request("/internal/platform/dead-letters", {
      method: "GET",
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.send(data);
  });
};
