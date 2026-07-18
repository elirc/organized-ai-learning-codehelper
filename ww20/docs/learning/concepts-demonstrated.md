# Concepts Demonstrated

## Service layer
Where to look: [services/billing-service/src/services/invoice-service.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/services/invoice-service.ts) — `createInvoiceService()` owns invoice business rules and event creation.
Also see: [services/users-service/src/services/user-service.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/services/user-service.ts) for the simpler invite-member workflow.
Risk if wrong: Business rules leak into route handlers and become inconsistent across endpoints.

## Repository pattern
Where to look: [services/users-service/src/repositories/user-repository.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/repositories/user-repository.ts) — `createUserRepository()` contains the tenant-scoped queries and transaction.
Also see: [services/billing-service/src/repositories/invoice-repository.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/repositories/invoice-repository.ts) for re-checking tenant scope inside a write transaction.
Risk if wrong: Data access becomes scattered and tenant filters get missed.

## Zod validation boundary
Where to look: [packages/contracts/src/schemas/common.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/schemas/common.ts) — `inviteMemberInputSchema`, `createInvoiceInputSchema`, and `updateInvoiceStatusInputSchema` define request shape rules.
Also see: [services/gateway/src/routes/invoices.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes/invoices.ts) for `.parse()` at the route boundary.
Risk if wrong: Invalid payloads reach business logic or different services validate the same command differently.

## Auth/session flow
Where to look: [packages/platform/src/auth/session.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/session.ts) — `signSession()`, `verifySessionToken()`, and `requireSession()` are the auth core.
Also see: [services/gateway/src/routes/auth.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes/auth.ts) for session issuance.
Risk if wrong: Invalid or forged sessions become trusted platform-wide.

## Role-based access control
Where to look: [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts) — `permissionMatrix` and `can()` show the centralized policy.
Also see: [packages/platform/src/http/with-auth.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/http/with-auth.ts) for where the policy is enforced on requests.
Risk if wrong: Roles drift between routes, and weak roles gain powerful actions accidentally.

## Status/state transitions
Where to look: [services/billing-service/src/services/invoice-service.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/services/invoice-service.ts) — `allowedTransitions` and `updateInvoiceStatus()` enforce lifecycle rules.
Also see: [tests/billing/invoice-status.test.ts](/c:/Users/Owner/Desktop/ww20/tests/billing/invoice-status.test.ts) for the invalid transition test.
Risk if wrong: Financial state can move into impossible combinations and downstream events become misleading.

## Background job design
Where to look: [services/notifications-service/src/consumers/billing-events-consumer.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/consumers/billing-events-consumer.ts) — the `handle...Event()` functions model an event consumer boundary.
Also see: [packages/platform/src/events/consumer.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/events/consumer.ts) for retry and DLQ wrapping.
Risk if wrong: Async failures either disappear silently or retry forever.

## Event schema versioning
Where to look: [packages/contracts/src/events/base.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events/base.ts) — `eventEnvelopeSchema()` forces `schemaVersion` into every event.
Also see: [packages/contracts/src/events/registry.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events/registry.ts) for the registry pattern.
Risk if wrong: Consumers cannot safely evolve independently from producers.

## Multi-tenancy
Where to look: [packages/platform/src/auth/types.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/types.ts) — `SessionContext` includes `tenantId`, and [services/users-service/src/repositories/user-repository.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/repositories/user-repository.ts) plus [services/billing-service/src/repositories/invoice-repository.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/repositories/invoice-repository.ts) scope queries by it.
Also see: [tests/users/tenant-isolation.test.ts](/c:/Users/Owner/Desktop/ww20/tests/users/tenant-isolation.test.ts) for a concrete tenant filter assertion.
Risk if wrong: One tenant can read or mutate another tenant’s data.

## Idempotent event consumption
Where to look: [services/notifications-service/src/repositories/notification-repository.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/repositories/notification-repository.ts) — `hasProcessedEvent()` and `recordNotification()` use `EventInbox` as a dedupe store.
Also see: [services/notifications-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/notifications-service/prisma/schema.prisma) for the unique source-event persistence.
Risk if wrong: Retries and replays send duplicate notifications.

## Dead-letter queue handling
Where to look: [packages/platform/src/events/consumer.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/events/consumer.ts) — `consumeWithRetry()` calls a `deadLetterWriter()` after the retry ceiling.
Also see: [services/notifications-service/src/consumers/billing-events-consumer.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/consumers/billing-events-consumer.ts) and [services/notifications-service/src/repositories/notification-repository.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/repositories/notification-repository.ts).
Risk if wrong: Poison messages are lost or starve the consumer loop.
