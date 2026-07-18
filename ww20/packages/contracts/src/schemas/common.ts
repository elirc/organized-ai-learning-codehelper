/**
 * What this file does:
 * Defines the shared synchronous request schemas that gateway and service routes use as their validation boundary.
 * What calls it:
 * Gateway route files and service route files across `services/gateway`, `services/users-service`,
 * and `services/billing-service`.
 * What it calls:
 * `packages/contracts/src/events/billing-events.ts` and `packages/contracts/src/events/user-events.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Validating only in the UI and assuming internal services can trust every caller.
 */
import { z } from "zod";

import { invoiceStatusSchema } from "../events/billing-events.js";
import { membershipRoleSchema } from "../events/user-events.js";

export const tenantScopedParamsSchema = z.object({
  tenantId: z.string().uuid()
});

export const inviteMemberInputSchema = z.object({
  email: z.email(),
  role: membershipRoleSchema
});

export const createInvoiceInputSchema = z.object({
  amountCents: z.number().int().positive(),
  currency: z.string().length(3),
  externalReference: z.string().min(1)
});

export const updateInvoiceStatusInputSchema = z.object({
  // We forbid transitional states here because clients should request a business outcome, not overwrite the whole state machine.
  nextStatus: invoiceStatusSchema.exclude(["draft", "issued"])
});
