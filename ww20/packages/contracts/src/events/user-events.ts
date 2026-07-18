/**
 * What this file does:
 * Declares the versioned user and membership event schemas shared between producers and consumers.
 * What calls it:
 * `packages/contracts/src/index.ts`, `packages/contracts/src/events/registry.users.ts`,
 * and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
 * What it calls:
 * `packages/contracts/src/events/base.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reusing HTTP DTOs as event payloads instead of defining a stable, versioned contract.
 */
import { z } from "zod";

import { eventEnvelopeSchema } from "./base.js";

export const membershipRoleSchema = z.enum([
  "platform_admin",
  "tenant_admin",
  "billing_manager",
  "support_agent",
  "tenant_member"
]);

export const userInvitedPayloadSchema = z.object({
  membershipId: z.string().uuid(),
  tenantId: z.string().uuid(),
  email: z.email(),
  invitedByUserId: z.string().uuid(),
  role: membershipRoleSchema
});

export const userInvitedEventV1Schema = eventEnvelopeSchema(
  "platform.user.invited",
  1,
  userInvitedPayloadSchema
);

export type UserInvitedEventV1 = z.infer<typeof userInvitedEventV1Schema>;
