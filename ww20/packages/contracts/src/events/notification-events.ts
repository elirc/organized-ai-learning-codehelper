/**
 * What this file does:
 * Defines notification-delivery event contracts for the async notification side of the platform.
 * What calls it:
 * `packages/contracts/src/index.ts` and `packages/contracts/src/events/registry.notifications.ts`.
 * What it calls:
 * `packages/contracts/src/events/base.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Emitting notification events without tenant metadata, which makes operator replay unsafe.
 */
import { z } from "zod";

import { eventEnvelopeSchema } from "./base.js";

export const notificationStatusSchema = z.enum(["queued", "sent", "failed", "dead_lettered"]);

export const notificationQueuedPayloadSchema = z.object({
  notificationId: z.string().uuid(),
  tenantId: z.string().uuid(),
  channel: z.enum(["email", "webhook"]),
  template: z.string().min(1)
});

export const notificationQueuedEventV1Schema = eventEnvelopeSchema(
  "notifications.delivery.queued",
  1,
  notificationQueuedPayloadSchema
);

export type NotificationQueuedEventV1 = z.infer<typeof notificationQueuedEventV1Schema>;
