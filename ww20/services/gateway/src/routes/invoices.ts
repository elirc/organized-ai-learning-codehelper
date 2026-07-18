/**
 * What this file does:
 * Accepts invoice commands from the UI and forwards them to the billing service with shared auth and tracing.
 * What calls it:
 * `services/gateway/src/app.ts` and `apps/web/src/hooks/use-platform-api.ts`.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts`, `packages/contracts/src/schemas/common.ts`,
 * and `services/gateway/src/clients/service-client.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the UI choose the invoice tenant instead of deriving it from auth context.
 */
import { authorizeRequest } from "@platform/core";
import {
  createInvoiceInputSchema,
  updateInvoiceStatusInputSchema
} from "@platform/contracts";
import type { FastifyInstance } from "fastify";

import { ServiceClient } from "../clients/service-client.js";
import { gatewayConfig } from "../lib/config.js";

const billingClient = new ServiceClient({ baseUrl: gatewayConfig.billingServiceUrl });

export const registerInvoiceRoutes = (app: FastifyInstance) => {
  app.get("/api/tenant/invoices", async (request, reply) => {
    const auth = authorizeRequest(request, reply, gatewayConfig.jwtSecret, "listInvoices");

    if (!auth) {
      return reply;
    }

    const data = await billingClient.request("/internal/tenant/invoices", {
      method: "GET",
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.send(data);
  });

  app.post("/api/tenant/invoices", async (request, reply) => {
    const auth = authorizeRequest(request, reply, gatewayConfig.jwtSecret, "createInvoice");

    if (!auth) {
      return reply;
    }

    const input = createInvoiceInputSchema.parse(request.body);
    const data = await billingClient.request("/internal/tenant/invoices", {
      method: "POST",
      body: JSON.stringify(input),
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.code(201).send(data);
  });

  app.post("/api/tenant/invoices/:invoiceId/status", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      gatewayConfig.jwtSecret,
      "updateInvoiceStatus"
    );

    if (!auth) {
      return reply;
    }

    const input = updateInvoiceStatusInputSchema.parse(request.body);
    const invoiceId = (request.params as { invoiceId: string }).invoiceId;

    const data = await billingClient.request(`/internal/tenant/invoices/${invoiceId}/status`, {
      method: "POST",
      body: JSON.stringify(input),
      accessToken: request.headers.authorization!.slice("Bearer ".length),
      traceId: auth.traceId,
      correlationId: auth.correlationId
    });

    return reply.send(data);
  });
};
