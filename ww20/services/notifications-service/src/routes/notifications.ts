/**
 * What this file does:
 * Exposes tenant notification reads and platform dead-letter reads from the notifications service.
 * What calls it:
 * `services/notifications-service/src/app.ts`, typically through `services/gateway/src/routes/notifications.ts`.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts` and `services/notifications-service/src/services/notification-service.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Exposing dead-letter data with the same tenant-level permission as ordinary notification reads.
 */
import { authorizeRequest } from "@platform/core";
import type { FastifyInstance } from "fastify";

import { notificationsServiceConfig } from "../lib/config.js";
import { notificationsDb } from "../lib/db.js";
import { createNotificationRepository } from "../repositories/notification-repository.js";
import { createNotificationService } from "../services/notification-service.js";

const repository = createNotificationRepository(notificationsDb);
const service = createNotificationService(repository);

export const registerNotificationRoutes = (app: FastifyInstance) => {
  app.get("/internal/tenant/notifications", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      notificationsServiceConfig.jwtSecret,
      "listNotifications"
    );

    if (!auth) {
      return reply;
    }

    const notifications = await service.listTenantNotifications(auth);

    return reply.send({ notifications });
  });

  app.get("/internal/platform/dead-letters", async (request, reply) => {
    const auth = authorizeRequest(
      request,
      reply,
      notificationsServiceConfig.jwtSecret,
      "listDeadLetters"
    );

    if (!auth) {
      return reply;
    }

    const deadLetters = await service.listDeadLetters();

    return reply.send({ deadLetters });
  });
};
