# Architecture Documentation for devplan

## System Overview

devplan (branded as "aginear") is a markdown-native project management tool with four packages:

### Packages

1. **@devplan/core** - CST parser, mutators, serializer
   - Exports types and runtime from `dist/`
   - Must build before other packages
   - Pure ESM with `.js` extensions for `.ts` imports

2. **@devplan/cli** - Commander CLI
   - Imports core + web
   - Provides terminal interface

3. **@devplan/mcp** - MCP server (stdio transport)
   - Imports core
   - 8 tools for external integration

4. **@devplan/web** - Express server + React SPA
   - Imports core
   - Two-step build: `vite build` (SPA) + `tsup src/server.ts` (Express)

## The Read-Parse-Mutate-Serialize-Write Cycle

Every write operation follows this pattern (no in-memory caching):

```
read file → parseTodoCST → mutator(cst) → serializeTodo(cst) → write file → re-parse for response
```

## Key Data Structures

### TaskNode (CST)
- `id`, `title`, `completed`, `meta` (assignee, tags, priority, dueDate)
- `children` (subtask nodes), `notes`, `rawNotes`
- `childContent` - serialization source (interleaved subtasks + notes)
- `dirty` flag - controls whether to emit `raw` or regenerate

### Task (Document)
- Clean read-only view projected from CST
- Used for display and API responses

## Inline Metadata Syntax

Tasks support inline metadata in titles:
- `@username` - assignee
- `#tag` - tags (multiple allowed)
- `!critical|high|medium|low` - priority
- `due:YYYY-MM-DD` - due date

## Styling (Glassmorphism)

- Pure black backgrounds (`#000000`, `#0a0a0a`)
- Cyan accent glows (`#00bcd4`)
- Semi-transparent panels with backdrop blur
- Consistent spacing and shadows
