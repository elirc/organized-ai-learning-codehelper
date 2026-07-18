/**
 * What this file does:
 * Enforces invoice lifecycle rules, creates billing events, and coordinates the billing repository.
 * What calls it:
 * `services/billing-service/src/routes/invoices.ts`.
 * What it calls:
 * `services/billing-service/src/repositories/invoice-repository.ts` and `packages/platform/src/events/publisher.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating status strings as CRUD updates instead of protecting valid state transitions.
 */
import { randomUUID } from "node:crypto";

import {
  createInvoiceInputSchema,
  updateInvoiceStatusInputSchema
} from "@platform/contracts";
import type { AuthenticatedRequestContext, EventPublisher } from "@platform/core";
import type { z } from "zod";

import type { InvoiceRepository } from "../repositories/invoice-repository.js";

type CreateInvoiceInput = z.infer<typeof createInvoiceInputSchema>;
type UpdateInvoiceStatusInput = z.infer<typeof updateInvoiceStatusInputSchema>;

const allowedTransitions = {
  issued: new Set(["paid", "failed", "void"]),
  paid: new Set<string>(),
  failed: new Set(["paid", "void"]),
  void: new Set<string>()
} as const;

export const createInvoiceService = (
  repository: InvoiceRepository,
  eventPublisher: EventPublisher
) => ({
  async listInvoices(context: AuthenticatedRequestContext) {
    return repository.listInvoicesByTenant(context.session.tenantId);
  },

  async createInvoice(context: AuthenticatedRequestContext, input: CreateInvoiceInput) {
    const invoiceId = randomUUID();
    const event = {
      metadata: {
        eventId: randomUUID(),
        eventName: "billing.invoice.issued",
        schemaVersion: 1,
        tenantId: context.session.tenantId,
        producer: "billing-service",
        occurredAt: new Date().toISOString(),
        correlationId: context.correlationId,
        causationId: null,
        traceId: context.traceId
      },
      payload: {
        invoiceId,
        tenantId: context.session.tenantId,
        externalReference: input.externalReference,
        amountCents: input.amountCents,
        currency: input.currency,
        issuedByUserId: context.session.userId
      }
    };

    const invoice = await repository.createInvoice({
      invoiceId,
      tenantId: context.session.tenantId,
      externalReference: input.externalReference,
      amountCents: input.amountCents,
      currency: input.currency,
      issuedByUserId: context.session.userId,
      outboxEvent: {
        topic: "billing.invoice-events",
        eventName: event.metadata.eventName,
        schemaVersion: event.metadata.schemaVersion,
        payload: event.payload,
        metadata: event.metadata
      }
    });

    await eventPublisher.publish("billing.invoice-events", event);

    return invoice;
  },

  async updateInvoiceStatus(
    context: AuthenticatedRequestContext,
    invoiceId: string,
    input: UpdateInvoiceStatusInput
  ) {
    const invoice = await repository.findTenantInvoiceOrThrow(
      context.session.tenantId,
      invoiceId
    );

    const transitions = allowedTransitions[invoice.status as keyof typeof allowedTransitions];

    // We validate transitions in the service layer because the rule depends on current persisted state, not only request shape.
    if (!transitions?.has(input.nextStatus)) {
      throw new Error("INVALID_STATUS_TRANSITION");
    }

    const event = {
      metadata: {
        eventId: randomUUID(),
        eventName: "billing.invoice.status_changed",
        schemaVersion: 1,
        tenantId: context.session.tenantId,
        producer: "billing-service",
        occurredAt: new Date().toISOString(),
        correlationId: context.correlationId,
        causationId: invoice.id,
        traceId: context.traceId
      },
      payload: {
        invoiceId: invoice.id,
        tenantId: context.session.tenantId,
        previousStatus: invoice.status,
        nextStatus: input.nextStatus,
        changedByUserId: context.session.userId
      }
    };

    // ⚠️ SENIOR NOTE: Without checking the current stored status first, two concurrent updates can both look valid from stale client state and silently corrupt the lifecycle.
    const updatedInvoice = await repository.updateInvoiceStatus(
      context.session.tenantId,
      invoice.id,
      input.nextStatus,
      {
        topic: "billing.invoice-events",
        eventName: event.metadata.eventName,
        schemaVersion: event.metadata.schemaVersion,
        payload: event.payload,
        metadata: event.metadata
      }
    );

    await eventPublisher.publish("billing.invoice-events", event);

    return updatedInvoice;
  }
});
