# User Testing Documentation for devplan

## Testing Surface

### UI Surface: Kanban Board
- **Location:** `/` (root path)
- **Components:** TaskCard, KanbanColumn, Board
- **Interactions:** Click, drag-and-drop, buttons
- **Required Tools:** agent-browser

### API Surface: REST API
- **Base URL:** `http://localhost:3000/api`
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

## Testing Constraints

1. **Port 3000:** Default devplan web server port
2. **Core build required:** Must build @devplan/core before testing dependent packages
3. **Real file fixtures:** Tests use actual markdown files, not mocks

## Required Testing Skills

- **agent-browser:** For all UI validation
- **curl:** For API verification
- **tuistory:** For CLI/terminal validation (when testing CLI features)

## Common Testing Patterns

### Starting the Server
```bash
# Method 1: Using pnpm
pnpm --filter @devplan/web dev

# Method 2: Using CLI
devplan serve
```

### Verifying API Health
```bash
curl http://localhost:3000/api/todos
```

### UI Verification Steps
1. Navigate to `http://localhost:3000`
2. Wait for Kanban board to load
3. Locate target task card
4. Perform interaction (click, drag)
5. Verify expected outcome
