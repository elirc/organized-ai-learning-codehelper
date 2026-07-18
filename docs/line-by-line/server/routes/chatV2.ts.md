# Line-by-Line Teaching Notes: `server/routes/chatV2.ts`

Assigned reviewer: **Agent 2**

This refactor keeps the same behavior as the legacy route, but separates concerns into small helpers:
- payload validation
- response shaping
- SSE framing and header setup
- error normalization

## Why this design

1. Shared helpers reduce duplication between `/` and `/stream`.
2. Typed helper boundaries (`ValidatedChatRequest`, `ChatResponse`) improve safety.
3. SSE-specific behavior is isolated (`configureSseHeaders`, `writeSseEvent`) so stream logic is easier to review.
4. Legacy file remains intact in `server/routes/chat.ts` (commented out) for historical reference.

## Function-by-function walkthrough

### `toErrorMessage(error: unknown): string`
- Converts unknown thrown values into safe user-facing strings.
- Prevents leaking stack traces or unserializable values.

### `validatePayload(req, res): ValidatedChatRequest | null`
- Performs schema validation once.
- Returns `null` after writing `400` response on invalid payload.
- Keeps handlers linear by avoiding nested error branches.

### `buildResponse(...)`
- Centralizes `ChatResponse` shape for both non-stream and stream routes.
- Ensures metadata fields stay consistent and reduces drift bugs.

### `writeSseEvent(res, event)`
- Encapsulates SSE wire format: `data: <json>\n\n`.
- Avoids copy/paste mistakes across token/done/error events.

### `configureSseHeaders(res)`
- Applies SSE response headers in one place.
- Makes transport setup explicit and easier to audit.

### `createChatRouter(options)`
- Creates two endpoints:
  - `POST /` for normal completion
  - `POST /stream` for token streaming

#### `POST /`
- Validates payload.
- Calls `provider.complete`.
- Returns structured `ChatResponse`.
- Handles failures with 500 and normalized error text.

#### `POST /stream`
- Validates payload.
- Sets disconnect sentinel via `req.on("close")`.
- Configures SSE headers.
- Streams tokens from `provider.stream` to client.
- Emits final `done` event with metadata.
- Emits `error` event on failure when still connected.

## Behavioral parity with legacy file

- Same request validation schema.
- Same response structure and metadata fields.
- Same stream event types (`token`, `done`, `error`).
- Same disconnect guard semantics.
