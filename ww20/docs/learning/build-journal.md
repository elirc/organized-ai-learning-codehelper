# Build Journal

## Stage 1 — Choose the platform shape
Built: the monorepo layout and the decision to use a gateway plus three domain services.
Decision: use REST for commands and versioned events for cross-service reactions.
Why: command ownership stays explicit, while async consumers still demonstrate eventual consistency.

## Stage 2 — Lock auth, RBAC, and tenant context first
Built: [packages/platform/src/auth/types.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/types.ts), [packages/platform/src/auth/session.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/session.ts), [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts), and [packages/platform/src/http/with-auth.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/http/with-auth.ts).
Decision: `tenantId` lives in the session context instead of being passed as arbitrary input.
Why: every service can enforce isolation from the same trusted context.

## Stage 3 — Define shared contracts before services
Built: [packages/contracts/src/schemas/common.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/schemas/common.ts) and the event files in [packages/contracts/src/events](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events).
Decision: keep request DTO schemas separate from event schemas.
Why: HTTP commands and async events evolve at different rates and should not be accidentally coupled.

## Stage 4 — Build write-side services with repositories
Built: the users and billing service layers plus their repositories and Prisma schemas.
Decision: one Postgres container, but separate service databases and separate Prisma schemas.
Why: it teaches service ownership without making the local learning setup too heavy.

## Stage 5 — Build the async notification side
Built: [services/notifications-service/src/services/notification-service.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/services/notification-service.ts), [services/notifications-service/src/consumers/billing-events-consumer.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/consumers/billing-events-consumer.ts), and the inbox/DLQ repository.
Decision: model retries and dead letters in shared consumer infrastructure instead of burying them in each handler.
Why: consumer reliability policy should be consistent across handlers.

## Stage 6 — Add the operator console and targeted tests
Built: the Next.js dashboard in [apps/web/src/app/page.tsx](/c:/Users/Owner/Desktop/ww20/apps/web/src/app/page.tsx) plus focused tests in [tests](/c:/Users/Owner/Desktop/ww20/tests).
Decision: keep the UI thin and route everything through the gateway.
Why: the project’s learning value is in backend boundaries, not frontend-local business logic.

## Major Decisions

### Decision: Separate service databases on one Postgres instance
Why this matters: database ownership is one of the most important signals of whether a microservice boundary is real.
Options considered:
1. One shared database and shared tables. Easiest locally, but it encourages cross-service joins and hidden coupling.
2. One Postgres container with a separate database per service. Preserves ownership while keeping local setup light.
3. A separate Postgres container per service. Strongest isolation, but heavy for a learning repo.
Choice: option 2.
Why this choice won: it keeps service boundaries real without making Docker compose noisy.
What junior/mid/senior engineers notice differently:
1. Junior: sees a simpler local setup than many-service-many-database Docker.
2. Mid: notices schema ownership and migration blast radius are clearer.
3. Senior: cares that data ownership lines now match deployment and incident boundaries later.

### Decision: REST for commands, events for reactions
Why this matters: the transport split shapes how easy it is to reason about ownership and eventual consistency.
Options considered:
1. REST only. Simpler, but it would fake the event-driven part of the project.
2. Events only. Good for async design, but awkward for user-initiated command flows.
3. REST for commands plus versioned events for cross-service reactions. Best fit for this platform.
Choice: option 3.
Why this choice won: the UI gets predictable request/response behavior while services still react asynchronously to domain events.
What junior/mid/senior engineers notice differently:
1. Junior: sees a clean mental model for “button click” versus “background reaction.”
2. Mid: notices the validation boundaries differ between HTTP commands and event contracts.
3. Senior: worries about idempotency, schema versioning, and replay long before production.

### Decision: Prisma instead of Drizzle
Why this matters: the repository layer and schema files are a major teaching surface in this codebase.
Options considered:
1. Prisma. Strong schema visibility, good learning ergonomics, conventional service repositories.
2. Drizzle. Closer-to-SQL control, but slightly more moving parts for juniors reading service boundaries from scratch.
3. Raw SQL helpers. Most explicit, but too much incidental complexity for this project’s goals.
Choice: Prisma.
Why this choice won: the `schema.prisma` files make service-owned data models very legible for someone leveling up in backend CRUD systems.
What junior/mid/senior engineers notice differently:
1. Junior: learns to separate schema, repository, and service concerns clearly.
2. Mid: notices where Prisma ergonomics stop and transaction discipline begins.
3. Senior: watches for where generated-client convenience can hide query-shape or concurrency issues.

## PR Slices

### Slice 1 — Shared auth, RBAC, and contracts
Purpose in one sentence: establish the trust and validation boundaries that every later service depends on.
Novel logic files:
- `packages/platform/src/auth/types.ts`
- `packages/platform/src/auth/session.ts`
- `packages/platform/src/auth/permissions.ts`
- `packages/platform/src/http/with-auth.ts`
- `packages/contracts/src/schemas/common.ts`
- `packages/contracts/src/events/base.ts`
- `packages/contracts/src/events/billing-events.ts`
- `packages/contracts/src/events/user-events.ts`
Reviewer focus:
- Check `requireSession()` and `requirePermission()` in `packages/platform/src/auth/session.ts`, near the middle, to verify failures return `401` and `403` cleanly.
- Check `permissionMatrix` in `packages/platform/src/auth/permissions.ts`, near the top, to confirm role scope matches product intent.
- Check `updateInvoiceStatusInputSchema` in `packages/contracts/src/schemas/common.ts`, near the bottom, to confirm request validation does not accidentally replace service-layer lifecycle checks.
What a stronger reviewer would flag: a junior reviewer might approve tenant context living outside the signed session because the demo still works locally.

### Slice 2 — Gateway and synchronous service flows
Purpose in one sentence: wire the web-facing gateway to the users and billing services through explicit route, service, and repository layers.
Novel logic files:
- `services/gateway/src/routes/memberships.ts`
- `services/gateway/src/routes/invoices.ts`
- `services/gateway/src/clients/service-client.ts`
- `services/users-service/src/routes/memberships.ts`
- `services/users-service/src/services/user-service.ts`
- `services/users-service/src/repositories/user-repository.ts`
- `services/billing-service/src/routes/invoices.ts`
- `services/billing-service/src/services/invoice-service.ts`
- `services/billing-service/src/repositories/invoice-repository.ts`
Reviewer focus:
- Check `ServiceClient.request()` in `services/gateway/src/clients/service-client.ts`, near the center, to verify auth and trace headers are forwarded.
- Check `createUserService().inviteMember()` in `services/users-service/src/services/user-service.ts`, near the middle, to verify event metadata is built from trusted request context.
- Check `createInvoiceService().updateInvoiceStatus()` in `services/billing-service/src/services/invoice-service.ts`, lower half, to verify state transitions are enforced before persistence.
What a stronger reviewer would flag: a junior reviewer might approve publishing events after commit without calling out the missing outbox dispatcher worker.

### Slice 3 — Async notifications, retries, and dead letters
Purpose in one sentence: demonstrate consumer-side eventual consistency, idempotency, and failure handling.
Novel logic files:
- `packages/platform/src/events/consumer.ts`
- `services/notifications-service/src/consumers/billing-events-consumer.ts`
- `services/notifications-service/src/services/notification-service.ts`
- `services/notifications-service/src/repositories/notification-repository.ts`
- `services/notifications-service/prisma/schema.prisma`
Reviewer focus:
- Check `consumeWithRetry()` in `packages/platform/src/events/consumer.ts`, near the center, to verify retry ceilings and DLQ behavior.
- Check `handleInvoiceIssued()` in `services/notifications-service/src/services/notification-service.ts`, near the middle, to verify dedupe happens before a delivery is created.
- Check `recordNotification()` in `services/notifications-service/src/repositories/notification-repository.ts`, near the middle, to verify inbox and delivery writes share a transaction.
What a stronger reviewer would flag: a junior reviewer might approve DLQ writes without asking whether tenant attribution is preserved for replay.

### Slice 4 — Operator UI and request tracing
Purpose in one sentence: add a thin dashboard that exercises the backend through the gateway without smuggling business logic into React.
Novel logic files:
- `apps/web/src/app/page.tsx`
- `apps/web/src/hooks/use-platform-api.ts`
- `apps/web/src/lib/api-client.ts`
- `services/gateway/src/routes/notifications.ts`
Reviewer focus:
- Check `ApiClient.request()` in `apps/web/src/lib/api-client.ts`, near the bottom, to verify the bearer token is consistently attached.
- Check `useInviteMember()` and `useCreateInvoice()` in `apps/web/src/hooks/use-platform-api.ts`, middle of file, to verify query invalidation targets the right read models.
- Check the form handlers in `apps/web/src/app/page.tsx`, top half, to ensure the page remains orchestration-only.
What a stronger reviewer would flag: a junior reviewer might approve direct service calls from the browser because the demo is local, even though that would bypass the gateway boundary.

### Slice 5 — Targeted tests and learning docs
Purpose in one sentence: lock the most failure-prone behaviors and write the code-reading map for a junior-to-mid engineer.
Novel logic files:
- `tests/gateway/permissions.test.ts`
- `tests/contracts/validation.test.ts`
- `tests/billing/invoice-status.test.ts`
- `tests/users/tenant-isolation.test.ts`
- `docs/architecture/request-lifecycle.md`
- `docs/learning/flow-traces.md`
- `docs/learning/testing-rationale.md`
Reviewer focus:
- Check `tests/gateway/permissions.test.ts`, near the only test, to verify the role rejection happens at the gateway edge before downstream work.
- Check `tests/billing/invoice-status.test.ts`, near the mock repository, to verify invalid transition coverage protects service-layer rules.
- Check `docs/learning/flow-traces.md` to verify every trace points to actual files and real function names.
What a stronger reviewer would flag: a junior reviewer might approve tests that only cover happy paths and miss the security or state-machine failures.
