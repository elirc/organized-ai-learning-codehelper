/**
 * What this file does:
 * Reads gateway-specific environment variables in one place so runtime assumptions stay reviewable.
 * What calls it:
 * `services/gateway/src/app.ts` and `services/gateway/src/server.ts`.
 * What it calls:
 * No local code.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reading `process.env` ad hoc in route handlers until different defaults appear across the app.
 */
export const gatewayConfig = {
  port: Number(process.env.GATEWAY_PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret",
  usersServiceUrl: process.env.USERS_SERVICE_URL ?? "http://localhost:4101",
  billingServiceUrl: process.env.BILLING_SERVICE_URL ?? "http://localhost:4102",
  notificationsServiceUrl: process.env.NOTIFICATIONS_SERVICE_URL ?? "http://localhost:4103"
};
