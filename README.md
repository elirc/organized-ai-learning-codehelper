# Code Helper Side-by-Side

Production MVP for a side-by-side coding workspace with two modes:
- `Live Assistant`: Monaco editor + backend LLM chat (`/api/chat`)
- `Uploaded Codebase`: upload zip/folder + pre-generated comments, file tree editing, inline Monaco comments, and fully offline chat (no API key required)
- `Comment Sync Viewer`: custom view-only code/comments split viewer with virtualized scrolling and anchor remapping (no Monaco/CodeMirror)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
```

3. Fill in `.env` values:
- `OPENAI_API_KEY`: optional unless using `Live Assistant` mode
- `OPENAI_MODEL`: optional model name (default `gpt-4.1-mini`)
- `PORT`: backend port (default `8787`)
- `CLIENT_ORIGIN`: frontend origin for CORS (default `http://localhost:5173`)

## Run Commands

- `npm run dev`: runs frontend and backend together
- `npm run build`: builds frontend and backend
- `npm run start`: starts compiled backend
- `npm run lint`: runs ESLint
- `npm run test`: runs frontend + backend tests with coverage

## Uploaded Codebase Mode

### Import options
- Upload `.zip` archive, or
- Select/drag folder files, plus
- Upload comments JSON

### File size / scale
- Max single file size: `100MB`
- Max files per import: `5000`

### Comments format
Validation schema file: `comments.schema.json`

Accepted top-level shapes:
- Array of comments
- Object with `comments` array
- Versioned object with `version`, `comments`, optional `files`

Supported comment variants (all normalized internally):
- Option 1 line comment: `path`, `line`, `comment`
- Option 2 range comment: `path`, `lineStart`, `lineEnd`, `comment`
- Option 3 anchored comment: Option 2 + optional `anchors`
- Option 4 threaded review: Option 3 + optional `threadId`, `author`, `resolved`

Example Option 1:

```json
[
  {
    "path": "src/app.ts",
    "line": 42,
    "comment": "Null-check input before calling trim()",
    "severity": "warning",
    "tags": ["validation", "runtime"]
  }
]
```

Example Option 2:

```json
{
  "version": 1,
  "comments": [
    {
      "path": "src/app.ts",
      "lineStart": 40,
      "lineEnd": 42,
      "comment": "Null-check input before calling trim()"
    }
  ]
}
```

Example Option 3:

```json
{
  "version": 2,
  "comments": [
    {
      "id": "cmt-1",
      "path": "src/app.ts",
      "lineStart": 42,
      "lineEnd": 42,
      "comment": "Guard null before trim().",
      "anchors": {
        "before": "const input =",
        "target": "input.trim()",
        "after": "return input",
        "targetHash": "sha1:abc"
      }
    }
  ]
}
```

Example Option 4:

```json
{
  "version": 2,
  "files": [{ "path": "src/app.ts", "sha": "abc123" }],
  "comments": [
    {
      "id": "cmt-2",
      "threadId": "t-100",
      "author": "llm-precompute",
      "resolved": false,
      "path": "src/app.ts",
      "lineStart": 50,
      "lineEnd": 52,
      "comment": "Consider extracting this branch into a helper."
    }
  ]
}
```

Normalization behavior:
- `line`-only comments are converted to `lineStart`/`lineEnd` internally
- invalid path traversal segments are rejected
- comments are matched to uploaded files by normalized `path`

### Behavior
- Uploaded project persists server-side in `data/uploaded-project.json`
- File tree + search + tabs for multi-file navigation
- Comments rendered inline in Monaco (line highlights + hover/gutter)
- Right panel shows comment list synced to visible code lines
- Chat is fully offline in this mode:
  - uses uploaded file/comment context
  - optional local fundamentals heuristics for explain/bugs/refactor/tests

## Comment Sync Viewer Mode (Custom Renderer)

Purpose:
- Upload a plain-text code file + a markdown table explanations file.
- Left pane renders code lines (virtualized custom DOM renderer).
- Right pane renders linked explanation cards.
- Scrolling code automatically updates active explanation.
- Clicking explanation scrolls code to the mapped line.

Implementation notes:
- No editor library is used for this mode.
- Comments parser supports reviewer extraction and table parsing:
  - Headers: `Line | Code | Detailed Explanation`
  - HTML entities are decoded
  - `<code>...</code>` wrappers are stripped in code cells
- Anchoring strategy:
  - line hint validation
  - exact normalized search
  - loose search fallback (quote normalization, semicolon tolerance, token similarity)
- Safety:
  - explanation text is rendered through a safe text renderer; raw HTML is not injected

Key files:
- `src/features/commentSyncViewer/parser.ts`
- `src/features/commentSyncViewer/resolver.ts`
- `src/features/commentSyncViewer/CodeViewer.tsx`
- `src/features/commentSyncViewer/ExplanationPane.tsx`
- `src/features/commentSyncViewer/CommentSyncViewerPage.tsx`

## Architecture Notes

- Frontend: React + Vite + TypeScript
- Backend: Express + TypeScript
- Shared contracts: `shared/chat.ts`, `shared/project.ts`
- Project APIs:
  - `POST /api/project/import` (multipart: zip/folder/comments)
  - `GET /api/project`
  - `DELETE /api/project`
- Comments uploaded in any supported schema are normalized server-side to one canonical model before storage/rendering
- Chat APIs:
  - `POST /api/chat`
  - `POST /api/chat/stream`

## Testing Coverage

Frontend tests (`src/__tests__/App.test.tsx`):
- Split layout renders
- Sending chat message updates UI
- Selection-to-context behavior sends selected code

Backend tests:
- Chat validation and success path (`server/__tests__/chat.test.ts`)
- Project import path for folder/zip and validation (`server/__tests__/project.test.ts`)
