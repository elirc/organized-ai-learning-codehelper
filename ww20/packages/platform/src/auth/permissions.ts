/**
 * What this file does:
 * Centralizes permission policies so role checks stay out of React components and scattered handlers.
 * What calls it:
 * `packages/platform/src/auth/session.ts`, gateway route files, and service route files.
 * What it calls:
 * `packages/platform/src/auth/types.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Duplicating ad-hoc `if (role === ...)` checks in handlers until the rules drift apart.
 */
import type { Role } from "./types.js";

export const permissionMatrix = {
  inviteMember: ["platform_admin", "tenant_admin"],
  listMembers: ["platform_admin", "tenant_admin", "support_agent"],
  createInvoice: ["platform_admin", "tenant_admin", "billing_manager"],
  updateInvoiceStatus: ["platform_admin", "billing_manager"],
  listInvoices: ["platform_admin", "tenant_admin", "billing_manager", "support_agent"],
  listNotifications: ["platform_admin", "tenant_admin", "support_agent"],
  listDeadLetters: ["platform_admin", "support_agent"]
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof permissionMatrix;

export const can = (role: Role, permission: Permission) =>
  // ⚠️ SENIOR NOTE: Permission tables like this are easy to review centrally; once checks spread into handlers, weak roles inevitably gain accidental access over time.
  permissionMatrix[permission].includes(role);
