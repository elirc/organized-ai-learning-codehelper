/**
 * What this file does:
 * Receives authenticated membership requests inside the users service and hands them to the service layer.
 * What calls it:
 * `services/users-service/src/app.ts`, normally via the gateway in `services/gateway/src/routes/memberships.ts`.
 * What it calls:
 * `packages/platform/src/http/with-auth.ts`, `packages/contracts/src/schemas/common.ts`,
 * and `services/users-service/src/services/user-service.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Parsing input in the service layer after side effects already began.
 */
import {
  LoggingEventPublisher,
  authorizeRequest,
  buildLogger
} from "@platform/core";
import { inviteMemberInputSchema } from "@platform/contracts";
import type { FastifyInstance } from "fastify";

import { usersServiceConfig } from "../lib/config.js";
import { usersDb } from "../lib/db.js";
import { createUserRepository } from "../repositories/user-repository.js";
import { createUserService } from "../services/user-service.js";

const repository = createUserRepository(usersDb);
const service = createUserService(
  repository,
  new LoggingEventPublisher(buildLogger("users-service"))
);

export const registerMembershipRoutes = (app: FastifyInstance) => {
  app.get("/internal/tenant/memberships", async (request, reply) => {
    const auth = authorizeRequest(request, reply, usersServiceConfig.jwtSecret, "listMembers");

    if (!auth) {
      return reply;
    }

    const memberships = await service.listMemberships(auth);

    return reply.send({ memberships });
  });

  app.post("/internal/tenant/memberships/invite", async (request, reply) => {
    const auth = authorizeRequest(request, reply, usersServiceConfig.jwtSecret, "inviteMember");

    if (!auth) {
      return reply;
    }

    const input = inviteMemberInputSchema.parse(request.body);
    // We validate before the service call so no domain side effects begin from invalid payloads.
    const membership = await service.inviteMember(auth, input);

    return reply.code(201).send({ membership });
  });
};
