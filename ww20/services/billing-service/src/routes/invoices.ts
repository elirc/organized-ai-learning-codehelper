/**
 * What this file does:
 * Parses billing requests, enforces permissions, and delegates invoice workflows to the billing service layer.
 * What calls it:
 * `services/billing-service/src/app.ts`, typically through the gateway.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts`, `packages/contracts/src/schemas/common.ts`,
 * and `services/billing-service/src/services/invoice-service.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Returning raw repository errors directly instead of normalizing workflow errors into API responses.
 */
import {
  LoggingEventPublisher,
  authorizeRequest,
  buildLogger
} from "@platform/core";
import {
  createInvoiceInputSchema,
  updateInvoiceStatusInputSchema
} from "@platform/contracts";
import type { FastifyInstance } from "fastify";

import { billingServiceConfig } from "../lib/config.js";
import { billingDb } from "../lib/db.js";
import { createInvoiceRepository } from "../repositories/invoice-repository.js";
import { createInvoiceService } from "../services/invoice-service.js";

const repository = createInvoiceRepository(billingDb);
const service = createInvoiceService(
  repository,
  new LoggingEventPublisher(buildLogger("billing-service"))
);

export const registerInvoiceRoutes = (app: FastifyInstance) => {
  app.get("/internal/tenant/invoices", async (request, reply) => {
    const auth = authorizeRequest(request, reply, billingServiceConfig.jwtSecret, "listInvoices");

    if (!auth) {
      return reply;
    }

    const invoices = await service.listInvoices(auth);

    return reply.send({ invoices });
  });

  app.post("/internal/tenant/invoices", async (request, reply) => {
    const auth = authorizeRequest(request, reply, billingServiceConfig.jwtSecret, "createInvoice");

    if (!auth) {
      return reply;
    }

    const input = createInvoiceInputSchema.parse(request.body);
    const invoice = await service.createInvoice(auth, input);

    return reply.code(201).send({ invoice });
  });

  app.post("/internal/tenant/invoices/:invoiceId/status", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      billingServiceConfig.jwtSecret,
      "updateInvoiceStatus"
    );

    if (!auth) {
      return reply;
    }

    const invoiceId = (request.params as { invoiceId: string }).invoiceId;
    const input = updateInvoiceStatusInputSchema.parse(request.body);

    try {
      const invoice = await service.updateInvoiceStatus(auth, invoiceId, input);
      return reply.send({ invoice });
    } catch (error) {
      if ((error as Error).message === "INVALID_STATUS_TRANSITION") {
        // Invalid transitions are business conflicts, not malformed input, because the payload can be valid while the current state is not.
        return reply.code(409).send({ error: "INVALID_STATUS_TRANSITION" });
      }

      if ((error as Error).message === "INVOICE_NOT_FOUND") {
        return reply.code(404).send({ error: "INVOICE_NOT_FOUND" });
      }

      throw error;
    }
  });
};
