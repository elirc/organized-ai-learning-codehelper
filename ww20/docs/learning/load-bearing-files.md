# Load-Bearing Files

## `packages/platform/src/auth/session.ts`
- What it does: Signs and verifies sessions, then turns authentication and RBAC failures into HTTP responses.
- What calls it: `packages/platform/src/http/with-auth.ts`, `services/gateway/src/routes/auth.ts`, and the protected route files in each service.
- What it calls: `packages/platform/src/auth/permissions.ts`.
- What would break or become insecure if this file were wrong: Invalid or cross-tenant tokens could be accepted across every service.
- What a junior engineer would likely miswrite here: Verifying the token once in the gateway and forgetting downstream services still need their own checks.

## `packages/platform/src/http/with-auth.ts`
- What it does: Creates the shared request context after auth succeeds.
- What calls it: `services/gateway/src/routes/memberships.ts`, `services/gateway/src/routes/invoices.ts`, `services/users-service/src/routes/memberships.ts`, `services/billing-service/src/routes/invoices.ts`, and `services/notifications-service/src/routes/notifications.ts`.
- What it calls: `requireSession()` and `requirePermission()` in `packages/platform/src/auth/session.ts`, plus `buildRequestTrace()` in `packages/platform/src/http/route-context.ts`.
- What would break or become insecure if this file were wrong: Handlers would start seeing unauthenticated identity or missing trace context.
- What a junior engineer would likely miswrite here: Building trace metadata before auth and accidentally logging untrusted values.

## `services/gateway/src/clients/service-client.ts`
- What it does: Forwards authenticated, traced requests from the gateway to domain services.
- What calls it: The gateway route files in `services/gateway/src/routes`.
- What it calls: `fetch` plus trace header names from `packages/platform/src/observability/trace.ts`.
- What would break or become insecure if this file were wrong: Tenant identity, auth, or trace propagation would disappear between hops.
- What a junior engineer would likely miswrite here: Forgetting to forward correlation IDs or normalizing upstream errors.

## `services/users-service/src/repositories/user-repository.ts`
- What it does: Owns membership queries and the transaction that writes both membership state and an outbox row.
- What calls it: `services/users-service/src/services/user-service.ts`.
- What it calls: `usersDb` from `services/users-service/src/lib/db.ts`.
- What would break or become insecure if this file were wrong: Cross-tenant membership leakage or lost invite events.
- What a junior engineer would likely miswrite here: Querying memberships by ID or email without `tenantId`.

## `services/billing-service/src/services/invoice-service.ts`
- What it does: Owns invoice creation and lifecycle transitions.
- What calls it: `services/billing-service/src/routes/invoices.ts`.
- What it calls: `services/billing-service/src/repositories/invoice-repository.ts` and `publish()` on the event publisher.
- What would break or become insecure if this file were wrong: Financial state could jump through invalid transitions or emit misleading events.
- What a junior engineer would likely miswrite here: Treating `nextStatus` as a generic update instead of checking the current stored status.

## `services/billing-service/src/repositories/invoice-repository.ts`
- What it does: Persists invoices with tenant-scoped reads, writes, and transaction rechecks.
- What calls it: `services/billing-service/src/services/invoice-service.ts`.
- What it calls: `billingDb` from `services/billing-service/src/lib/db.ts`.
- What would break or become insecure if this file were wrong: Invoice updates could target another tenant’s rows or lose outbox state.
- What a junior engineer would likely miswrite here: Performing the ownership check once before the transaction and not re-applying it inside the write.
- What it still gets wrong: the transaction re-checks the *tenant* but not the *status*. `updateInvoiceStatus()` (lines 90-130) runs `updateMany({ where: { id, tenantId } })` with no `status` predicate, while the transition rule was checked earlier, outside the transaction, against a separate read (`services/billing-service/src/services/invoice-service.ts:90-100`). Two concurrent requests on an `issued` invoice - one to `paid`, one to `void` - both pass the check, both write, the last one wins, and both emit a status-changed event. The SENIOR NOTE at `invoice-service.ts:123` describes the intent, not what the code guarantees. A fix is `where: { id, tenantId, status: previousStatus }` and treating `count === 0` as a conflict.

## `services/notifications-service/src/consumers/billing-events-consumer.ts`
- What it does: Turns raw broker payloads into validated, retried, dead-letter-aware handler calls.
- What calls it: A broker adapter would call `handleUserInvitedEvent()`, `handleInvoiceIssuedEvent()`, and `handleInvoiceStatusChangedEvent()`.
- What it calls: `consumeWithRetry()` in `packages/platform/src/events/consumer.ts`, the event schemas in `packages/contracts/src/events`, and notification logic in `services/notifications-service/src/services/notification-service.ts`.
- What would break or become insecure if this file were wrong: Poison messages would either loop forever or vanish without DLQ visibility.
- What a junior engineer would likely miswrite here: Handling retries in the repository or service layer instead of the consumer boundary.
- What to notice: `consumeWithRetry()` retries immediately in a `while` loop with no delay (`packages/platform/src/events/consumer.ts:38-60`), so a transient outage burns all attempts in milliseconds; and a schema-invalid event throws at `schema.parse` (line 35) *before* the retry loop, so it never reaches the dead-letter writer.

## `services/notifications-service/src/repositories/notification-repository.ts`
- What it does: Stores notification deliveries, event inbox records, and dead-letter rows.
- What calls it: `services/notifications-service/src/services/notification-service.ts` and `services/notifications-service/src/consumers/billing-events-consumer.ts`.
- What it calls: `notificationsDb` from `services/notifications-service/src/lib/db.ts`.
- What would break or become insecure if this file were wrong: Duplicate notifications on broker retries, or dead letters without tenant attribution.
- What a junior engineer would likely miswrite here: Omitting the inbox record because the initial demo only sees each event once.
- What it still gets wrong: `recordNotification()` stores `eventName: record.template` in the inbox (line 59), so `EventInbox.eventName` holds `invoice-issued`/`welcome-invite` rather than the event's name; and `listDeadLetters()` (lines 28-34) is not tenant-scoped.
