/**
 * What this file does:
 * Defines the event publishing contract and a local development publisher that logs emissions.
 * What calls it:
 * Domain services such as `services/users-service/src/services/user-service.ts`
 * and `services/billing-service/src/services/invoice-service.ts`.
 * What it calls:
 * `packages/platform/src/observability/logger.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Hiding publish failures, which makes eventual consistency bugs impossible to diagnose.
 */
import type { EventEnvelope } from "@platform/contracts";

import type { PlatformLogger } from "../observability/logger.js";

export interface EventPublisher {
  publish<TPayload>(topic: string, event: EventEnvelope<TPayload>): Promise<void>;
}

export class LoggingEventPublisher implements EventPublisher {
  constructor(private readonly logger: PlatformLogger) {}

  async publish<TPayload>(topic: string, event: EventEnvelope<TPayload>) {
    this.logger.info(
      {
        topic,
        eventName: event.metadata.eventName,
        tenantId: event.metadata.tenantId,
        traceId: event.metadata.traceId
      },
      "publishing event"
    );
  }
}
