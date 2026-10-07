# Guided Reading Path

## Step 1 — `packages/platform/src/auth/types.ts`
**Why read this:** This file defines the session and role vocabulary that the whole platform builds on.
**What to look for:** `SessionContext` and `AuthenticatedRequestContext`, especially the fact that `tenantId` is part of auth context.
**What to trace:** Read next into `packages/platform/src/auth/session.ts`, then `packages/platform/src/http/with-auth.ts`.
**What a junior would likely miss:** If `tenantId` is not part of the authenticated session, every handler starts re-trusting user input.

## Step 2 — `packages/platform/src/auth/permissions.ts`
**Why read this:** This is the single source of truth for RBAC.
**What to look for:** `permissionMatrix` and `can()`.
**What to trace:** See where `authorizeRequest()` in `packages/platform/src/http/with-auth.ts` uses it, then follow any protected route in `services/gateway/src/routes`.
**What a junior would likely miss:** The value here is not the array itself; it is that every route consults the same table.

## Step 3 — `packages/platform/src/auth/session.ts`
**Why read this:** This is where JWTs become trusted request identity.
**What to look for:** `signSession()`, `verifySessionToken()`, `requireSession()`, and `requirePermission()`.
**What to trace:** Jump to `services/gateway/src/routes/auth.ts`, then back to any protected route such as `services/billing-service/src/routes/invoices.ts`.
**What a junior would likely miss:** Downstream services re-check the token too; the gateway is not the only trust boundary.

## Step 4 — `packages/platform/src/http/with-auth.ts`
**Why read this:** This is the thin but important wrapper that keeps auth out of the service layer.
**What to look for:** `authorizeRequest()` returning `session`, `traceId`, and `correlationId`.
**What to trace:** Follow it into `services/gateway/src/routes/memberships.ts` and `services/billing-service/src/routes/invoices.ts`.
**What a junior would likely miss:** Tracing context is established at the same boundary as auth, not later in business logic.

## Step 5 — `packages/contracts/src/schemas/common.ts`
**Why read this:** This is the synchronous validation boundary for command-style HTTP APIs.
**What to look for:** `inviteMemberInputSchema`, `createInvoiceInputSchema`, and `updateInvoiceStatusInputSchema`.
**What to trace:** See them parsed in `services/gateway/src/routes/memberships.ts` and `services/billing-service/src/routes/invoices.ts`.
**What a junior would likely miss:** Validation here catches shape problems only; state-machine rules still belong in services.

## Step 6 — `packages/contracts/src/events/base.ts`
**Why read this:** This file shows how the async part of the system stays tenant-aware and traceable.
**What to look for:** `eventMetadataSchema` and `eventEnvelopeSchema()`.
**What to trace:** Then read `packages/contracts/src/events/billing-events.ts` and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
**What a junior would likely miss:** `schemaVersion` is a first-class field, not just a comment or topic suffix.

## Step 7 — `services/gateway/src/routes/invoices.ts`
**Why read this:** This is the cleanest example of the gateway’s job: auth, validation, forward.
**What to look for:** The separation between `authorizeRequest()`, Zod parse, and `ServiceClient.request()`.
**What to trace:** Read `services/gateway/src/clients/service-client.ts`, then `services/billing-service/src/routes/invoices.ts`.
**What a junior would likely miss:** The gateway does not own billing rules; it only protects and forwards commands.

## Step 8 — `services/users-service/src/services/user-service.ts`
**Why read this:** This is the simplest service-layer workflow in the repo.
**What to look for:** `createUserService().inviteMember()` building IDs, event metadata, and repository input in one place.
**What to trace:** See `services/users-service/src/routes/memberships.ts` call it and `services/users-service/src/repositories/user-repository.ts` persist its decisions.
**What a junior would likely miss:** Event creation is business logic here, not infrastructure noise.

## Step 9 — `services/users-service/src/repositories/user-repository.ts`
**Why read this:** This file shows explicit tenant scoping and transaction boundaries.
**What to look for:** `listMembershipsByTenant()` and `inviteMembership()`.
**What to trace:** Compare with `tests/users/tenant-isolation.test.ts`.
**What a junior would likely miss:** Tenant filters belong in repositories too, even after auth already ran.

## Step 10 — `services/billing-service/src/services/invoice-service.ts`
**Why read this:** This is the strongest example of service-layer rule enforcement.
**What to look for:** `allowedTransitions`, `createInvoice()`, and `updateInvoiceStatus()`.
**What to trace:** Read `services/billing-service/src/routes/invoices.ts`, then `services/billing-service/src/repositories/invoice-repository.ts`, then `tests/billing/invoice-status.test.ts`.
**What a junior would likely miss:** Status transitions are not validation-schema concerns; they depend on stored state.

## Step 11 — `services/billing-service/src/repositories/invoice-repository.ts`
**Why read this:** This file shows how write-side tenant scoping is repeated inside the transaction itself.
**What to look for:** `findTenantInvoiceOrThrow()` and `updateInvoiceStatus()`.
**What to trace:** Compare the read-before-write in `services/billing-service/src/services/invoice-service.ts`.
**What a junior would likely miss:** Re-checking tenant scope inside the update transaction prevents stale-authority bugs.

## Step 12 — `services/notifications-service/src/consumers/billing-events-consumer.ts`
**Why read this:** This is where the system becomes event-driven instead of request/response only.
**What to look for:** `handleInvoiceIssuedEvent()`, `handleInvoiceStatusChangedEvent()`, and the shared `deadLetterWriter`.
**What to trace:** Follow into `packages/platform/src/events/consumer.ts`, then `services/notifications-service/src/services/notification-service.ts`, then `services/notifications-service/src/repositories/notification-repository.ts`.
**What a junior would likely miss:** Retries and DLQ behavior are not optional extras; they are part of the consumer contract.

## Step 13 — `apps/web/src/hooks/use-platform-api.ts`
**Why read this:** This is the frontend boundary that keeps page components thin.
**What to look for:** Each mutation invalidating only the relevant query keys.
**What to trace:** Compare the hooks to `apps/web/src/lib/api-client.ts` and the page in `apps/web/src/app/page.tsx`.
**What a junior would likely miss:** Putting fetch logic in the page would make the UI harder to reason about than the backend.

## Practice after the reading path

Each exercise has a **Goal**, an optional **Hint**, and a **Check** you can confirm against the code as it is. Checks 1-6 need only reading or `grep`; 7-8 need `pnpm install` first (they were designed against the code but not executed in the 2026-10-06 documentation pass).

**1. Name the trust source (easy).**
- Goal: Find where `tenantId` for an invite comes from.
- Check: `services/gateway/src/routes/memberships.ts` parses only `email` and `role` with `inviteMemberInputSchema` (line 46); `tenantId` comes from the verified session built by `requireSession()` (`packages/platform/src/auth/session.ts:32-52`). Write one sentence on why a `tenantId` in the request body would be a vulnerability.

**2. Read the matrix (easy).**
- Goal: List every role that can call `updateInvoiceStatus`.
- Check: `packages/platform/src/auth/permissions.ts:17` - `platform_admin` and `billing_manager` only. Explain why `tenant_admin` can create but not change status.

**3. Find the defence in depth (easy).**
- Goal: Confirm that billing re-checks auth even though the gateway already did.
- Check: `grep -n "authorizeRequest" services/billing-service/src/routes/invoices.ts` shows a call in each of its three routes (lines 36, 48, 61).

**4. Where does a 409 go? (medium).**
- Goal: Follow `INVALID_STATUS_TRANSITION` from the billing service to the browser.
- Check: billing maps it to 409 (`services/billing-service/src/routes/invoices.ts:79-81`); the gateway's `ServiceClient.request()` throws on any non-2xx (`services/gateway/src/clients/service-client.ts:42-45`); `grep -rn "setErrorHandler" services` finds nothing. Conclude what status the browser sees (500) and propose where to map upstream errors.

**5. The outbox nobody reads (medium).**
- Goal: Decide whether events are delivered via the outbox.
- Check: `grep -rn "outboxEvent." --include=*.ts services` finds three `tx.outboxEvent.create` calls (two in the billing repository, one in the users repository) and the record fields passed to them - no `findMany`, no `update` of `status` or `publishedAt` (`services/billing-service/prisma/schema.prisma:44-47`). The real "publish" is a log line called after commit (`services/billing-service/src/services/invoice-service.ts:80`, `137`). Write down what happens to the event if the process dies between commit and that call.

**6. A race the transaction does not stop (hard).**
- Goal: Show that two concurrent status changes can both succeed.
- Hint: compare the predicate in `updateMany` (`services/billing-service/src/repositories/invoice-repository.ts:98-106`) with where the transition rule is checked (`services/billing-service/src/services/invoice-service.ts:90-100`).
- Check: your timeline has both requests reading `issued`, both passing `allowedTransitions.issued`, and both `updateMany` calls returning `count === 1`. Your fix adds `status: <the status that was read>` to the `where` and maps `count === 0` to a 409.

**7. Pin the race fix with a unit test (hard; needs `pnpm install`).**
- Goal: In `tests/billing/`, write a test (same shape as `tests/billing/invoice-status.test.ts`) that starts from an `issued` invoice, moves it to `paid`, and asserts that `repository.updateInvoiceStatus` was asked to update *only if the status is still `issued`*.
- Check: today the call is `updateInvoiceStatus(tenantId, invoiceId, nextStatus, outboxRecord)` (`invoice-service.ts:124-135`); the previous status appears only inside the event payload, never as an update condition, so an assertion on an explicit expected-status argument fails. After your fix it passes and `pnpm test` reports 5 tests.

**8. Tenant-scope the dead letters (hard; needs `pnpm install`).**
- Goal: Make `listDeadLetters` tenant-scoped for `support_agent` while keeping a global view for `platform_admin`.
- Check: a new test in the style of `tests/users/tenant-isolation.test.ts` asserts `deadLetterEvent.findMany` is called with `where: { tenantId }` for a support agent's session. Before your change, `services/notifications-service/src/repositories/notification-repository.ts:28-34` calls it with no `where`.
