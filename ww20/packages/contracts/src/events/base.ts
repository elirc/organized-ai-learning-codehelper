/**
 * What this file does:
 * Defines the shared event envelope shape so every producer and consumer speaks the same metadata contract.
 * What calls it:
 * `packages/contracts/src/events/user-events.ts`, `billing-events.ts`, and `notification-events.ts`.
 * What it calls:
 * The `zod` package only.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating event metadata as optional, which breaks tracing, replay, and tenant isolation downstream.
 */
import { z } from "zod";

export const eventMetadataSchema = z.object({
  eventId: z.string().uuid(),
  eventName: z.string(),
  schemaVersion: z.number().int().positive(),
  tenantId: z.string().uuid(),
  producer: z.string(),
  occurredAt: z.string().datetime(),
  correlationId: z.string().uuid(),
  causationId: z.string().uuid().nullable(),
  traceId: z.string().min(1)
});

export const eventEnvelopeSchema = <TPayload extends z.ZodTypeAny>(
  eventName: string,
  schemaVersion: number,
  payloadSchema: TPayload
) =>
  z.object({
    metadata: eventMetadataSchema.extend({
      eventName: z.literal(eventName),
      schemaVersion: z.literal(schemaVersion)
    }),
    payload: payloadSchema
  });

// ⚠️ SENIOR NOTE: Versioning belongs in the envelope, not only the topic name, because replay and DLQ tools often inspect payloads without broker context.

export type EventEnvelope<TPayload> = {
  metadata: z.infer<typeof eventMetadataSchema>;
  payload: TPayload;
};
