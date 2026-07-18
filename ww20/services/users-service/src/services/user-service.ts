/**
 * What this file does:
 * Implements membership business rules, builds domain events, and keeps route handlers free of cross-cutting logic.
 * What calls it:
 * `services/users-service/src/routes/memberships.ts`.
 * What it calls:
 * `services/users-service/src/repositories/user-repository.ts` and `packages/platform/src/events/publisher.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the controller assemble events and persistence data instead of keeping the workflow in one service boundary.
 */
import { randomUUID } from "node:crypto";

import { inviteMemberInputSchema } from "@platform/contracts";
import type { AuthenticatedRequestContext, EventPublisher } from "@platform/core";
import type { z } from "zod";

import type { UserRepository } from "../repositories/user-repository.js";

type InviteMemberInput = z.infer<typeof inviteMemberInputSchema>;

export const createUserService = (
  repository: UserRepository,
  eventPublisher: EventPublisher
) => ({
  async listMemberships(context: AuthenticatedRequestContext) {
    return repository.listMembershipsByTenant(context.session.tenantId);
  },

  async inviteMember(context: AuthenticatedRequestContext, input: InviteMemberInput) {
    const membershipId = randomUUID();
    const userId = randomUUID();
    const event = {
      metadata: {
        eventId: randomUUID(),
        eventName: "platform.user.invited",
        schemaVersion: 1,
        tenantId: context.session.tenantId,
        producer: "users-service",
        occurredAt: new Date().toISOString(),
        correlationId: context.correlationId,
        causationId: null,
        traceId: context.traceId
      },
      payload: {
        membershipId,
        tenantId: context.session.tenantId,
        email: input.email,
        invitedByUserId: context.session.userId,
        role: input.role
      }
    };

    const membership = await repository.inviteMembership({
      membershipId,
      tenantId: context.session.tenantId,
      email: input.email,
      role: input.role,
      userId,
      invitedByUserId: context.session.userId,
      outboxEvent: {
        topic: "users.membership-events",
        eventName: event.metadata.eventName,
        schemaVersion: event.metadata.schemaVersion,
        payload: event.payload,
        metadata: event.metadata
      }
    });

    // ⚠️ SENIOR NOTE: This demo publishes after the transaction commits; production systems should add an outbox dispatcher worker so publish failures cannot strand committed data.
    await eventPublisher.publish("users.membership-events", event);

    return membership;
  }
});
