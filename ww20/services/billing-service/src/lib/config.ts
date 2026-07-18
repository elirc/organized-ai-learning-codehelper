/**
 * What this file does:
 * Holds billing-service runtime configuration and database connection defaults.
 * What calls it:
 * `services/billing-service/src/app.ts`, `services/billing-service/src/server.ts`, and `services/billing-service/src/lib/db.ts`.
 * What it calls:
 * No local code.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Hardcoding service URLs or secrets directly in business-logic files.
 */
const databaseUrl =
  process.env.BILLING_DATABASE_URL ??
  "postgresql://platform:platform@localhost:5432/billing_service?schema=public";

export const billingServiceConfig = {
  port: Number(process.env.BILLING_SERVICE_PORT ?? 4102),
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret",
  databaseUrl
};
