/**
 * What this file does:
 * Collects users-service runtime config in one place so routes and repositories share the same assumptions.
 * What calls it:
 * `services/users-service/src/app.ts`, `services/users-service/src/server.ts`, and `services/users-service/src/lib/db.ts`.
 * What it calls:
 * No local code.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reconstructing connection strings in multiple files and drifting between environments.
 */
const databaseUrl =
  process.env.USERS_DATABASE_URL ??
  "postgresql://platform:platform@localhost:5432/users_service?schema=public";

export const usersServiceConfig = {
  port: Number(process.env.USERS_SERVICE_PORT ?? 4101),
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret",
  databaseUrl
};
