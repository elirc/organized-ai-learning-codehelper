/**
 * What this file does:
 * Owns all membership persistence and guarantees every tenant-owned query is explicitly scoped by `tenantId`.
 * What calls it:
 * `services/users-service/src/services/user-service.ts`.
 * What it calls:
 * `services/users-service/src/lib/db.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Querying by `id` alone and assuming uniqueness implies authorization safety across tenants.
 */
import type { PrismaClient } from "@prisma/client";

type InviteMembershipRecord = {
  tenantId: string;
  membershipId: string;
  email: string;
  role: string;
  userId: string;
  invitedByUserId: string;
  outboxEvent: {
    topic: string;
    eventName: string;
    schemaVersion: number;
    payload: Record<string, unknown>;
    metadata: Record<string, unknown>;
  };
};

export type UserRepository = ReturnType<typeof createUserRepository>;

export const createUserRepository = (db: PrismaClient) => ({
  async listMembershipsByTenant(tenantId: string) {
    // Tenant scoping lives in the repository so every caller gets the same isolation guarantee.
    return db.membership.findMany({
      where: {
        tenantId
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  },

  async inviteMembership(record: InviteMembershipRecord) {
    return db.$transaction(async (tx) => {
      const membership = await tx.membership.create({
        data: {
          id: record.membershipId,
          tenantId: record.tenantId,
          email: record.email,
          role: record.role,
          userId: record.userId,
          status: "invited",
          invitedByUserId: record.invitedByUserId
        }
      });

      await tx.outboxEvent.create({
        data: {
          tenantId: record.tenantId,
          topic: record.outboxEvent.topic,
          eventName: record.outboxEvent.eventName,
          schemaVersion: record.outboxEvent.schemaVersion,
          payload: record.outboxEvent.payload,
          metadata: record.outboxEvent.metadata
        }
      });

      // ⚠️ SENIOR NOTE: The membership row and outbox row must commit together; splitting them across calls creates untraceable event-loss bugs.
      return membership;
    });
  }
});
