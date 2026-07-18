import { describe, expect, test, vi } from "vitest";

import { createUserRepository } from "../../services/users-service/src/repositories/user-repository.js";

describe("tenant isolation", () => {
  test("user repository always scopes membership reads by tenantId", async () => {
    // This test matters because a missing tenant filter in one repository query is enough to leak another customer's member list in production.
    const findMany = vi.fn().mockResolvedValue([]);
    const repository = createUserRepository({
      membership: {
        findMany
      }
    } as never);

    await repository.listMembershipsByTenant("tenant-a");

    expect(findMany).toHaveBeenCalledWith({
      where: {
        tenantId: "tenant-a"
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  });
});
