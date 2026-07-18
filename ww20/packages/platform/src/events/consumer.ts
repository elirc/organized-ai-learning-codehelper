/**
 * What this file does:
 * Wraps an event handler with schema validation, retries, and dead-letter behavior.
 * What calls it:
 * `services/notifications-service/src/consumers/billing-events-consumer.ts`.
 * What it calls:
 * `packages/platform/src/observability/logger.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Retrying forever without a dead-letter path, which turns poison messages into outages.
 */
import type { ZodType } from "zod";

import type { EventEnvelope } from "@platform/contracts";

import type { PlatformLogger } from "../observability/logger.js";

type RetryPolicy = {
  maxAttempts: number;
};

export type DeadLetterWriter<TPayload> = (
  event: EventEnvelope<TPayload>,
  error: Error,
  attempts: number
) => Promise<void>;

export const consumeWithRetry = async <TPayload>(
  rawEvent: unknown,
  schema: ZodType<EventEnvelope<TPayload>>,
  logger: PlatformLogger,
  retryPolicy: RetryPolicy,
  deadLetterWriter: DeadLetterWriter<TPayload>,
  handler: (event: EventEnvelope<TPayload>) => Promise<void>
) => {
  const event = schema.parse(rawEvent);
  let attempt = 0;

  while (attempt < retryPolicy.maxAttempts) {
    attempt += 1;

    try {
      await handler(event);
      return;
    } catch (error) {
      logger.warn(
        {
          attempt,
          eventName: event.metadata.eventName,
          tenantId: event.metadata.tenantId
        },
        "event handler failed"
      );

      if (attempt >= retryPolicy.maxAttempts) {
        // ⚠️ SENIOR NOTE: DLQ write failures are operationally critical because they erase the evidence needed to replay poison messages.
        await deadLetterWriter(event, error as Error, attempt);
        throw error;
      }
    }
  }
};
