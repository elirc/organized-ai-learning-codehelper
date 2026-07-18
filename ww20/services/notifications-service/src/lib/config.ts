/**
 * What this file does:
 * Centralizes notifications-service runtime configuration.
 * What calls it:
 * `services/notifications-service/src/app.ts`, `services/notifications-service/src/server.ts`, and `services/notifications-service/src/lib/db.ts`.
 * What it calls:
 * No local code.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Hiding environment assumptions in consumers and route handlers instead of one config boundary.
 */
const databaseUrl =
  process.env.NOTIFICATIONS_DATABASE_URL ??
  "postgresql://platform:platform@localhost:5432/notifications_service?schema=public";

export const notificationsServiceConfig = {
  port: Number(process.env.NOTIFICATIONS_SERVICE_PORT ?? 4103),
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret",
  databaseUrl
};
