/**
 * What this file does:
 * Contains notification read operations and the async write workflow for event-driven deliveries.
 * What calls it:
 * `services/notifications-service/src/routes/notifications.ts`
 * and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
 * What it calls:
 * `services/notifications-service/src/repositories/notification-repository.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Writing notifications directly in the consumer without a service layer, which makes policy drift inevitable.
 */
import type {
  InvoiceIssuedEventV1,
  InvoiceStatusChangedEventV1,
  UserInvitedEventV1
} from "@platform/contracts";
import type { AuthenticatedRequestContext } from "@platform/core";

import type { NotificationRepository } from "../repositories/notification-repository.js";

export const createNotificationService = (repository: NotificationRepository) => ({
  async listTenantNotifications(context: AuthenticatedRequestContext) {
    return repository.listTenantNotifications(context.session.tenantId);
  },

  async listDeadLetters() {
    return repository.listDeadLetters();
  },

  async handleUserInvited(event: UserInvitedEventV1) {
    if (await repository.hasProcessedEvent(event.metadata.eventId)) {
      return { deduped: true };
    }

    return repository.recordNotification({
      tenantId: event.metadata.tenantId,
      sourceEventId: event.metadata.eventId,
      template: "welcome-invite",
      recipient: event.payload.email,
      channel: "email",
      payload: event.payload
    });
  },

  async handleInvoiceIssued(event: InvoiceIssuedEventV1) {
    if (await repository.hasProcessedEvent(event.metadata.eventId)) {
      return { deduped: true };
    }

    return repository.recordNotification({
      tenantId: event.metadata.tenantId,
      sourceEventId: event.metadata.eventId,
      template: "invoice-issued",
      recipient: "billing-contact@example.com",
      channel: "email",
      payload: event.payload
    });
  },

  async handleInvoiceStatusChanged(event: InvoiceStatusChangedEventV1) {
    if (await repository.hasProcessedEvent(event.metadata.eventId)) {
      return { deduped: true };
    }

    // We keep delivery templates explicit here so notification behavior stays reviewable instead of being inferred from event names deep in infrastructure code.
    return repository.recordNotification({
      tenantId: event.metadata.tenantId,
      sourceEventId: event.metadata.eventId,
      template: "invoice-status-changed",
      recipient: "billing-contact@example.com",
      channel: "email",
      payload: event.payload
    });
  }
});
