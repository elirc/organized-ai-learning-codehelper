/**
 * What this file does:
 * Defines the versioned billing event contracts used for invoice issuance and invoice lifecycle changes.
 * What calls it:
 * `packages/contracts/src/index.ts`, `packages/contracts/src/events/registry.billing.ts`,
 * and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
 * What it calls:
 * `packages/contracts/src/events/base.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Publishing raw model rows without preserving the previous state that consumers need for workflow logic.
 */
import { z } from "zod";

import { eventEnvelopeSchema } from "./base.js";

export const invoiceStatusSchema = z.enum(["draft", "issued", "paid", "failed", "void"]);

export const invoiceIssuedPayloadSchema = z.object({
  invoiceId: z.string().uuid(),
  tenantId: z.string().uuid(),
  externalReference: z.string().min(1),
  amountCents: z.number().int().positive(),
  currency: z.string().length(3),
  issuedByUserId: z.string().uuid()
});

export const invoiceStatusChangedPayloadSchema = z.object({
  invoiceId: z.string().uuid(),
  tenantId: z.string().uuid(),
  previousStatus: invoiceStatusSchema,
  nextStatus: invoiceStatusSchema,
  changedByUserId: z.string().uuid()
});

// ⚠️ SENIOR NOTE: Consumers often need both `previousStatus` and `nextStatus`; without both, they cannot safely detect skipped or duplicate transitions.

export const invoiceIssuedEventV1Schema = eventEnvelopeSchema(
  "billing.invoice.issued",
  1,
  invoiceIssuedPayloadSchema
);

export const invoiceStatusChangedEventV1Schema = eventEnvelopeSchema(
  "billing.invoice.status_changed",
  1,
  invoiceStatusChangedPayloadSchema
);

export type InvoiceIssuedEventV1 = z.infer<typeof invoiceIssuedEventV1Schema>;
export type InvoiceStatusChangedEventV1 = z.infer<typeof invoiceStatusChangedEventV1Schema>;
