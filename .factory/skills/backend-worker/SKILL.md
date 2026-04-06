---
name: backend-worker
description: Implements backend features - API endpoints, modules, and server logic for the devplan monorepo
---

# Backend Worker

## When to Use This Skill

Use for features involving:
- Express API routes and endpoints
- Core modules and utilities (packages/core)
- Child process spawning and management
- Server-side business logic

## Required Skills

- **tuistory**: For CLI/terminal validation when spawning processes
- **curl**: For API endpoint testing

## Work Procedure

1. **Understand existing patterns**
   - Read existing route handlers in `packages/web/src/api/routes.ts`
   - Note the read-parse-mutate-serialize-write pattern
   - Check existing error handling patterns

2. **Write tests first (TDD)**
   - Create test file in appropriate `tests/` directory
   - For API routes: mock Express req/res and test handler logic
   - For core modules: unit test with mocked dependencies
   - Tests must fail before implementation (red phase)

3. **Implement the feature**
   - Add code to appropriate package (core, web, etc.)
   - Export from `@devplan/core` if needed by other packages
   - Follow existing code patterns and naming conventions
   - Handle all error cases explicitly

4. **Run tests**
   - `pnpm --filter @devplan/core test` for core tests
   - `pnpm --filter @devplan/web test` for web tests
   - Tests must pass (green phase)

5. **Manual verification**
   - Use `curl` to test API endpoints
   - Verify with real todo.md file if applicable
   - Check error scenarios work correctly

6. **Build and typecheck**
   - `pnpm -r build` to ensure all packages build
   - `pnpm --filter @devplan/core build` first (dependency order)

## Example Handoff

```json
{
  "salientSummary": "Implemented POST /api/todos/tasks/:id/agent endpoint and spawnAgent() core module. Added child_process.spawn wrapper with error handling for command-not-found and permission errors. API returns 202 with process info on success, 502 for missing command, 404 for unknown task.",
  "whatWasImplemented": "Created packages/core/src/agent-launcher.ts with spawnAgent() function that spawns the configured CLI tool (default: 'claude') with task context passed via CLAUDE_TASK_CONTEXT environment variable. Added POST /api/todos/tasks/:id/agent endpoint to packages/web/src/api/routes.ts that extracts task context from todo CST and calls spawnAgent(). Error handling covers: command not found (502), task not found (404), spawn failure (500).",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "pnpm --filter @devplan/core test -- agent-launcher", "exitCode": 0, "observation": "6 tests passing including spawn success, command not found, and error handling" },
      { "command": "curl -X POST http://localhost:3000/api/todos/tasks/abc123/agent -H 'Content-Type: application/json'", "exitCode": 0, "observation": "Returns 202 with {taskId, agentPid, status, launchedAt}" },
      { "command": "pnpm -r build", "exitCode": 0, "observation": "All packages build successfully" }
    ],
    "interactiveChecks": []
  },
  "tests": {
    "added": [
      {
        "file": "packages/core/tests/agent-launcher.test.ts",
        "cases": [
          { "name": "spawnAgent with valid context returns process info", "verifies": "Successful spawn returns pid and status" },
          { "name": "spawnAgent with missing command throws CommandNotFoundError", "verifies": "Error handling for command not found" },
          { "name": "spawnAgent passes context via env var", "verifies": "CLAUDE_TASK_CONTEXT contains task JSON" }
        ]
      }
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Feature depends on UI component that doesn't exist yet
- Need to modify core parser/serializer (escalate for review)
- Spawned process requirements are unclear (which CLI tool, what arguments)
- Multiple concurrent spawn scenarios need clarification
