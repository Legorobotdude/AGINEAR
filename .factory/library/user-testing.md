# User Testing Documentation for devplan

## Testing Surface

### UI Surface: Kanban Board
- **Location:** `/` (root path)
- **Components:** TaskCard, KanbanColumn, Board
- **Interactions:** Click, drag-and-drop, buttons
- **Required Tools:** agent-browser

### API Surface: REST API
- **Base URL:** `http://localhost:4043/api`
- **Endpoints:** `/todos`, `/todos/tasks/:id`, `/todos/tasks/:id/agent`
- **Required Tools:** curl

### CLI Surface: devplan CLI
- **Command:** `devplan`
- **Subcommands:** `serve`, `add`, `list`, `done`, etc.
- **Required Tools:** tuistory

## Resource Cost Classification

| Feature | Cost | Notes |
|---------|------|-------|
| UI interactions (click, drag) | Low | Standard browser interactions |
| API calls | Low | Local server, fast responses |
| Process spawning | Medium | Requires external CLI tool |
| Full E2E flows | Medium | Multiple steps, coordination |

## Validation Concurrency

| Surface | Max Concurrent Validators | Notes |
|---------|----------------------------|-------|
| UI | 1 | Single browser instance, shared DOM state |
| API | 1 | Shared file state (todo.md), mutations affect all tests |
| CLI | 1 | Single terminal session |
| Full E2E | 1 | Combines UI + API + shared state |

## Testing Constraints

1. **Port 4043:** Current devplan web server port (Vite auto-incremented from 3000)
2. **Core build required:** Must build @devplan/core before testing dependent packages
3. **Real file fixtures:** Tests use actual markdown files, not mocks
4. **Shared state:** All tests use the same todo.md file - mutations are visible across tests

## Required Testing Skills

- **agent-browser:** For all UI validation
- **curl:** For API verification
- **tuistory:** For CLI/terminal validation (when testing CLI features)

## Common Testing Patterns

### Starting the Server
```bash
# Method 1: Using pnpm (runs on auto-selected port, typically 4043)
pnpm --filter @devplan/web dev

# Method 2: Using CLI
devplan serve
```

### Verifying API Health
```bash
curl http://localhost:4043/api/todos
```

### UI Verification Steps
1. Navigate to `http://localhost:4043`
2. Wait for Kanban board to load
3. Locate target task card
4. Perform interaction (click, drag)
5. Verify expected outcome

## Flow Validator Guidance: UI Surface

### Isolation Rules
- Use a fresh browser session for each test group
- Clear localStorage/sessionStorage if any caching is used
- Do NOT test multiple assertions that mutate the same task concurrently

### Shared State Boundaries
- The Kanban board displays tasks from todo.md
- Any task state changes (move to Done, add subtask) are immediately visible
- When testing task mutations, isolate to different tasks per validator

### Tool Usage
```typescript
// At start of session
Skill({ skill: 'agent-browser' });

// Navigate and interact
agent-browser --session "<session>" navigate --url "http://localhost:4043"
agent-browser --session "<session>" snapshot
```

## Flow Validator Guidance: API Surface

### Isolation Rules
- Each API call is independent but shares the todo.md state
- POST/PUT/DELETE operations mutate the file and affect subsequent calls
- GET operations are safe to run concurrently

### Shared State Boundaries
- All API calls read from/write to the same todo.md file
- Task IDs are based on line numbers - they shift when tasks are added/removed
- When testing mutations, use separate tasks or test sequentially

### Tool Usage
```bash
# Test API endpoint
curl -X POST http://localhost:4043/api/todos/tasks/{taskId}/agent
```

## Flow Validator Guidance: E2E Flow

### Isolation Rules
- Combine UI + API testing in sequence within the same validator
- Start with UI interaction, verify via API, or vice versa
- Do NOT run multiple E2E validators concurrently - they share browser and file state

### Timing Considerations
- The full round-trip (click → API → spawn → response → UI update) should complete in under 2 seconds
- Loading states should persist until API response received
- Success/error toasts auto-dismiss after a few seconds

### Evidence Collection
- Take screenshots at key states: initial, loading, success/error
- Capture network logs for API call verification
- Record timing measurements for performance assertions
