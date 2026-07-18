/**
 * What this file does:
 * Persists notification deliveries, inbox dedupe records, and dead-letter entries with explicit tenant scoping.
 * What calls it:
 * `services/notifications-service/src/services/notification-service.ts`
 * and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
 * What it calls:
 * `services/notifications-service/src/lib/db.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Forgetting idempotency storage for consumed events, which causes duplicate notifications on retries.
 */
import type { PrismaClient } from "@prisma/client";

export type NotificationRepository = ReturnType<typeof createNotificationRepository>;

export const createNotificationRepository = (db: PrismaClient) => ({
  async listTenantNotifications(tenantId: string) {
    return db.notificationDelivery.findMany({
      where: {
        tenantId
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  },

  async listDeadLetters() {
    return db.deadLetterEvent.findMany({
      orderBy: {
        createdAt: "desc"
      }
    });
  },

  async hasProcessedEvent(sourceEvent: string) {
    const inboxEntry = await db.eventInbox.findUnique({
      where: {
        sourceEvent
      }
    });

    return Boolean(inboxEntry);
  },

  async recordNotification(record: {
    tenantId: string;
    sourceEventId: string;
    template: string;
    recipient: string;
    channel: string;
    payload: Record<string, unknown>;
  }) {
    return db.$transaction(async (tx) => {
      await tx.eventInbox.create({
        data: {
          tenantId: record.tenantId,
          sourceEvent: record.sourceEventId,
          eventName: record.template
        }
      });

      return tx.notificationDelivery.create({
        data: {
          tenantId: record.tenantId,
          sourceEventId: record.sourceEventId,
          template: record.template,
          recipient: record.recipient,
          channel: record.channel,
          status: "queued",
          payload: record.payload
        }
      });
    });
  },

  async writeDeadLetter(record: {
    tenantId: string;
    eventName: string;
    payload: Record<string, unknown>;
    errorMessage: string;
    attempts: number;
  }) {
    // ⚠️ SENIOR NOTE: DLQ entries need the original tenant so operators can safely replay only the affected customer's traffic.
    return db.deadLetterEvent.create({
      data: {
        tenantId: record.tenantId,
        eventName: record.eventName,
        payload: record.payload,
        errorMessage: record.errorMessage,
        attempts: record.attempts
      }
    });
  }
});
