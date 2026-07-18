/**
 * What this file does:
 * Demonstrates the async event-consumer path with schema validation, retries, idempotency, and dead-letter writes.
 * What calls it:
 * A future message-broker adapter would call these functions after receiving Kafka records.
 * What it calls:
 * `packages/platform/src/events/consumer.ts`, event schemas in `packages/contracts/src/events/*`,
 * and `services/notifications-service/src/services/notification-service.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trusting the broker payload shape without validating the event version first.
 */
import { consumeWithRetry, buildLogger } from "@platform/core";
import {
  invoiceIssuedEventV1Schema,
  invoiceStatusChangedEventV1Schema,
  userInvitedEventV1Schema
} from "@platform/contracts";

import { notificationsDb } from "../lib/db.js";
import { createNotificationRepository } from "../repositories/notification-repository.js";
import { createNotificationService } from "../services/notification-service.js";

const logger = buildLogger("notifications-service");
const repository = createNotificationRepository(notificationsDb);
const service = createNotificationService(repository);

const deadLetterWriter = async (
  event: { metadata: { tenantId: string; eventName: string }; payload: Record<string, unknown> },
  error: Error,
  attempts: number
) => {
  // ⚠️ SENIOR NOTE: Dead-letter writes must happen in the consumer boundary, not only in the broker adapter, or local replay tools will miss failures raised by business logic.
  await repository.writeDeadLetter({
    tenantId: event.metadata.tenantId,
    eventName: event.metadata.eventName,
    payload: event.payload,
    errorMessage: error.message,
    attempts
  });
};

export const handleUserInvitedEvent = async (rawEvent: unknown) =>
  consumeWithRetry(
    rawEvent,
    userInvitedEventV1Schema,
    logger,
    { maxAttempts: 3 },
    deadLetterWriter,
    (event) => service.handleUserInvited(event)
  );

export const handleInvoiceIssuedEvent = async (rawEvent: unknown) =>
  consumeWithRetry(
    rawEvent,
    invoiceIssuedEventV1Schema,
    logger,
    { maxAttempts: 3 },
    deadLetterWriter,
    (event) => service.handleInvoiceIssued(event)
  );

export const handleInvoiceStatusChangedEvent = async (rawEvent: unknown) =>
  consumeWithRetry(
    rawEvent,
    invoiceStatusChangedEventV1Schema,
    logger,
    { maxAttempts: 3 },
    deadLetterWriter,
    (event) => service.handleInvoiceStatusChanged(event)
  );
