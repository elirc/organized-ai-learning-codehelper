# Architecture Overview

This repository is a TypeScript monorepo for a multi-tenant, event-driven platform. The synchronous edge lives in [services/gateway/src/app.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/app.ts), the business logic lives in service-layer files like [services/users-service/src/services/user-service.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/services/user-service.ts) and [services/billing-service/src/services/invoice-service.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/services/invoice-service.ts), and the async contracts live in [packages/contracts/src/events](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events).

Top-level folders and how they relate:

- `apps/web`
  Example: [apps/web/src/app/page.tsx](/c:/Users/Owner/Desktop/ww20/apps/web/src/app/page.tsx) renders the operator console and calls the gateway through hooks in [apps/web/src/hooks/use-platform-api.ts](/c:/Users/Owner/Desktop/ww20/apps/web/src/hooks/use-platform-api.ts).
- `services/gateway`
  Example: [services/gateway/src/routes/invoices.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes/invoices.ts) verifies the caller with `authorizeRequest()` and forwards the command with `ServiceClient.request()`.
- `services/users-service`
  Example: [services/users-service/src/routes/memberships.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/routes/memberships.ts) parses the invite request, then [services/users-service/src/services/user-service.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/services/user-service.ts) applies the invite workflow and records an outbox event through [services/users-service/src/repositories/user-repository.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/repositories/user-repository.ts).
- `services/billing-service`
  Example: [services/billing-service/src/services/invoice-service.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/services/invoice-service.ts) owns invoice lifecycle rules such as valid status transitions before writing through [services/billing-service/src/repositories/invoice-repository.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/repositories/invoice-repository.ts).
- `services/notifications-service`
  Example: [services/notifications-service/src/consumers/billing-events-consumer.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/consumers/billing-events-consumer.ts) validates events, retries failures, and writes dead letters, while [services/notifications-service/src/services/notification-service.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/services/notification-service.ts) decides what delivery record to create.
- `packages/contracts`
  Example: [packages/contracts/src/schemas/common.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/schemas/common.ts) is the synchronous validation boundary, and [packages/contracts/src/events/billing-events.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events/billing-events.ts) defines the versioned async contract for invoice events.
- `packages/platform`
  Example: [packages/platform/src/auth/session.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/session.ts) verifies JWT sessions, [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts) centralizes RBAC, and [packages/platform/src/events/consumer.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/events/consumer.ts) wraps handlers with retry and DLQ behavior.
- `tests`
  Example: [tests/gateway/permissions.test.ts](/c:/Users/Owner/Desktop/ww20/tests/gateway/permissions.test.ts) proves a weak role is rejected before reaching downstream billing APIs.
- `docs`
  The architecture docs explain structure and request flow, while the learning docs point you to the most load-bearing code paths.

Why REST plus events:

- REST is used for user-initiated commands in [services/gateway/src/routes](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes).
- Events are used for cross-service reactions via contracts in [packages/contracts/src/events](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events).
- That split keeps command ownership explicit while still demonstrating eventual consistency and asynchronous retries.
