import { randomUUID } from "node:crypto";

import type { Role, SessionContext } from "../auth/types.js";

export const buildSession = (overrides: Partial<SessionContext> = {}): SessionContext => ({
  userId: randomUUID(),
  email: "engineer@example.com",
  tenantId: randomUUID(),
  role: "tenant_admin" satisfies Role,
  ...overrides
});
