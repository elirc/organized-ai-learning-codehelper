# Testing Rationale

The suite is four `test(...)` cases in four files under `tests/`, run with `pnpm test` (`vitest run`, config in `vitest.config.ts`) after `pnpm install`. None needs a database: the billing and users tests inject `vi.fn()` repositories, the contracts test calls a Zod schema directly, and the gateway test uses Fastify's `app.inject` with a token signed by the default `dev-only-secret`. (Counted 2026-10-06; not executed in that documentation pass because dependencies were not installed.)

## `tenant_member cannot update invoice status through the protected gateway route` in `tests/gateway/permissions.test.ts`
This is worth testing because authorization bugs at the gateway edge can still trigger downstream side effects even when the UI looks correct. The test forces a low-privilege role through a real protected route and confirms the rejection happens before any forwarding logic. In a fuller production suite, I would add matrix coverage for every role against every gateway permission and at least one downstream service route to prove defense in depth.

## `createInvoiceInputSchema rejects a malformed invoice command` in `tests/contracts/validation.test.ts`
This matters because bad input should fail at the contract boundary, not halfway through billing logic after some state has already been constructed. The production bug this catches is schema drift or accidental loosening of required fields. In a fuller suite, I would add table-driven cases for missing fields, bad currency codes, oversized strings, and route-level tests proving the HTTP status mapping stays correct.

## `invoice service rejects an invalid paid -> failed transition` in `tests/billing/invoice-status.test.ts`
This is worth testing because lifecycle rules are exactly where CRUD-shaped codebases quietly become unsafe. The bug class here is “valid JSON, invalid business move”: the request shape is fine, but the current stored state makes the command illegal. In a fuller suite, I would add concurrency-oriented tests, event emission assertions, and repository integration tests proving the transaction does not persist changes on rejected transitions.

## `user repository always scopes membership reads by tenantId` in `tests/users/tenant-isolation.test.ts`
This matters because one missing tenant filter is a real data leak, not a cosmetic defect. The bug class is accidental cross-tenant read exposure from a repository method that looks harmless in code review. In a fuller suite, I would add integration tests against a real database, write-path tests for cross-tenant update attempts, and similar assertions for billing and notification repositories.
