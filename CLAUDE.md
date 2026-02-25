# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm -r build                        # Build all packages (core must build first)
pnpm -r test                         # Run all tests (89 tests: 54 core + 35 mcp)
pnpm --filter @devplan/core test     # Run a single package's tests
pnpm --filter @devplan/core build    # Build a single package
```

There is no lint or format script configured.

Core must be built before other packages can build or test — it exports types and runtime from `dist/`.

## Architecture

Four packages in a pnpm workspace, all pure ESM (`"type": "module"`). Internal imports use `.js` extensions for `.ts` source files.

- **`@devplan/core`** — CST parser, mutators, serializer. The foundation everything else imports.
- **`@devplan/cli`** — Commander CLI. Imports core + web.
- **`@devplan/mcp`** — MCP server (stdio transport, `@modelcontextprotocol/sdk`). Imports core.
- **`@devplan/web`** — Express server + React SPA (Vite + Tailwind + @dnd-kit). Imports core.

### The Two-Layer Model: CST vs Document

There are two representations and they serve different purposes:

- **`TodoCST`** / **`RoadmapCST`** — the parse tree preserving every byte. Pass this to mutators and the serializer. This is the write path.
- **`TodoDocument`** / **`RoadmapDocument`** — clean read-only view-models projected from the CST. Used for display and API responses. Mutating these does nothing to the file.

### The Read-Parse-Mutate-Serialize-Write Cycle

Every write operation (web routes, MCP tools, CLI commands) follows this exact pattern with no in-memory caching:

```
read file → parseTodoCST → mutator(cst) → serializeTodo(cst) → write file → re-parse for response
```

The re-parse at the end is intentional — the response reflects actual file state after round-tripping.

## Gotchas

### Task IDs are line-number-dependent

`generateTaskId(title, lineNum)` hashes `title:lineNumber`. IDs are stable within a single parse-mutate-serialize cycle, but shift after a write if tasks moved lines. Never persist IDs across separate parse/write cycles. Newly created tasks use lineNum=0.

### `childContent` is the serialization source

`TaskNode` has `children` (subtask nodes), `notes`/`rawNotes` (note text), AND `childContent` (interleaved ordered entries). The serializer walks `childContent` exclusively. If you add a subtask or note, you must push to **both** the legacy field and `childContent`, or it vanishes on write.

### The `dirty` flag controls serialization

Unmodified nodes emit their original `raw` string verbatim (lossless round-tripping). Modified nodes must have `dirty = true` set or the mutation is silently lost — the serializer will emit the stale `raw`.

### `/g` regex constants

The inline metadata regexes (`ASSIGNEE_RE`, `TAG_RE`, etc.) are module-level with the `/g` flag. Safe with `String.replace()` as currently used. Will break with stale `lastIndex` if refactored to use `.exec()` or `.test()` in loops.

### Two separate find-task implementations

CLI (`packages/cli/src/utils/find-task.ts`) supports numeric index, ID prefix, and title substring. MCP (`packages/mcp/src/tools/todo-tools.ts`) has its own inline version that only does ID prefix and title substring — no numeric index. They are not shared.

### `findTaskNode` / `removeTask` only go 3 levels deep

The task tree search in `operations.ts` checks parent → child → grandchild. Tasks nested 4+ levels deep are invisible to mutations.

### Web package has a two-step build

`vite build` (React SPA) + `tsup src/server.ts` (Express server). The `pnpm build` script chains them. Dev mode (`vite dev`) only runs the frontend — the Express server for API routes must be started separately or via `devplan serve`.

## Tests

Tests use Vitest with real file fixtures in `packages/*/tests/fixtures/` — no mocks. Round-trip tests assert `serializeNodes(parseLines(input)) === input` byte-for-byte. When changing the parser or serializer, run round-trip tests first. When adding new syntax, add a fixture file and a round-trip test.
