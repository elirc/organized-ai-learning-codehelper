# Auth And Permissions

Session issuance starts in [services/gateway/src/routes/auth.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes/auth.ts), where `registerAuthRoutes()` validates the dev-login payload and calls `signSession()` from [packages/platform/src/auth/session.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/session.ts). The shared session shape is defined in [packages/platform/src/auth/types.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/types.ts) as `SessionContext`, and that shape always includes `tenantId`, so tenant context is part of authentication rather than an optional request field.

Session verification happens in [packages/platform/src/auth/session.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/session.ts) near `requireSession()`. Role authorization is centralized in [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts) through `permissionMatrix` and `can()`. Route wrappers call [packages/platform/src/http/with-auth.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/http/with-auth.ts), where `authorizeRequest()` runs both checks before a handler reaches business logic.

Role model:

- `platform_admin`
  Broadest access. Can invite members, manage invoices, read notifications, and inspect dead letters. See `permissionMatrix` in [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts).
- `tenant_admin`
  Can manage tenant memberships and billing, but cannot inspect global dead letters. The split is visible in [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts), where `listDeadLetters` excludes `tenant_admin`.
- `billing_manager`
  Can create invoices and change invoice status, but cannot invite members. See `createInvoice` and `updateInvoiceStatus` entries in [packages/platform/src/auth/permissions.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/permissions.ts).
- `support_agent`
  Read-oriented operator role. Can list memberships, invoices, notifications, and dead letters, but cannot mutate billing or membership state. This is visible in the same permission table.
- `tenant_member`
  Authenticated but low privilege. The rejection path is covered in [tests/gateway/permissions.test.ts](/c:/Users/Owner/Desktop/ww20/tests/gateway/permissions.test.ts).

Tenant isolation:

- The gateway never trusts tenant input from the browser for membership or invoice commands. In [services/gateway/src/routes/memberships.ts](/c:/Users/Owner/Desktop/ww20/services/gateway/src/routes/memberships.ts) the invite route parses only `email` and `role`; tenant scope comes from `auth.session.tenantId`.
- The billing and users repositories repeat tenant filters at the query boundary. `createUserRepository().listMembershipsByTenant()` in [services/users-service/src/repositories/user-repository.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/repositories/user-repository.ts) scopes by `tenantId`, and `createInvoiceRepository().findTenantInvoiceOrThrow()` plus `updateInvoiceStatus()` in [services/billing-service/src/repositories/invoice-repository.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/repositories/invoice-repository.ts) scope reads and writes by `tenantId`.
- Notification reads are also tenant-scoped in [services/notifications-service/src/repositories/notification-repository.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/repositories/notification-repository.ts) through `listTenantNotifications(tenantId)`.
- Event metadata includes `tenantId` in [packages/contracts/src/events/base.ts](/c:/Users/Owner/Desktop/ww20/packages/contracts/src/events/base.ts), so async consumers can preserve isolation after the original HTTP request is gone.

Where a junior engineer often goes wrong:

- Verifying JWTs in the gateway but not in downstream services. This codebase avoids that by calling `authorizeRequest()` inside the gateway routes and inside each service route file such as [services/billing-service/src/routes/invoices.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/routes/invoices.ts).
- Checking parent permission once and then querying child records without tenant filters. This codebase repeats tenant filtering in repositories even after auth already ran.
