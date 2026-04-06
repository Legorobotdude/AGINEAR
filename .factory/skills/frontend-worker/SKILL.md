---
name: frontend-worker
description: Implements React UI components and hooks for the devplan web interface
---

# Frontend Worker

## When to Use This Skill

Use for features involving:
- React components (TaskCard, KanbanColumn, etc.)
- Custom hooks (useTodos, useWebSocket, etc.)
- UI interactions and state management
- API integration from frontend

## Required Skills

- **agent-browser**: For UI validation and browser testing
- **curl**: For API verification before UI integration

## Work Procedure

1. **Understand existing patterns**
   - Read target component file (e.g., TaskCard.tsx)
   - Note existing styling (Tailwind, glassmorphism, cyan accents)
   - Check existing API hook patterns (useTodos.ts)

2. **Verify API exists**
   - Use `curl` to confirm API endpoint works
   - Check response format matches expectations

3. **Write tests first (TDD)**
   - Add component tests if test file exists
   - Test button rendering, click handling, loading states
   - Tests must fail before implementation

4. **Implement the UI**
   - Add button/component to existing component
   - Follow existing styling patterns exactly
   - Add loading state management
   - Implement success/error feedback (toasts)
   - Add API call integration

5. **Run build and typecheck**
   - `pnpm --filter @devplan/web build` or `vite build`
   - Ensure no TypeScript errors

6. **Manual verification with agent-browser**
   - Start devplan server (`pnpm --filter @devplan/web dev` or `devplan serve`)
   - Use agent-browser to verify:
     - Button appears on task cards
     - Click triggers API call (check network tab)
     - Loading state shows correctly
     - Success/error feedback displays
   - Document each interactive check in handoff

## Example Handoff

```json
{
  "salientSummary": "Added Launch Agent button to TaskCard component with loading state, API integration, and toast notifications. Button positioned next to Copy Prompt button. Verified with agent-browser: button renders on all cards, click calls API, loading state shows, success toast appears.",
  "whatWasImplemented": "Modified packages/web/src/client/components/TaskCard.tsx to add Launch Agent button. Added useState for loading state. Button calls onLaunchAgent(task.id) prop when clicked. Added launchAgent() method to useTodos hook in packages/web/src/client/hooks/useTodos.ts. Implemented toast notification system for success/error feedback using existing glassmorphism styling. Button uses same color scheme as Copy Prompt button but with cyan accent.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "pnpm --filter @devplan/web build", "exitCode": 0, "observation": "Vite build successful, no TypeScript errors" }
    ],
    "interactiveChecks": [
      { "action": "agent-browser: Navigate to Kanban board, verify Launch Agent button appears on task cards", "observed": "Button visible on all tasks with rocket icon, positioned right of Copy Prompt button" },
      { "action": "Click Launch Agent button on task 'Build auth flow'", "observed": "Button shows loading spinner with 'Launching...' text, API call made to POST /api/todos/tasks/abc/agent" },
      { "action": "Wait for API response", "observed": "Success toast appears with 'Agent launched (PID: 12345)' message, button returns to normal state" },
      { "action": "Test error case: configure invalid command", "observed": "Clicking button shows error toast with 'Agent launcher not found' message" }
    ]
  },
  "tests": {
    "added": [
      {
        "file": "packages/web/src/client/components/__tests__/TaskCard.test.tsx",
        "cases": [
          { "name": "Launch Agent button renders", "verifies": "Button present in component" },
          { "name": "Click triggers onLaunchAgent", "verifies": "Click handler called with task ID" },
          { "name": "Loading state disables button", "verifies": "Button disabled while loading" }
        ]
      }
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- API endpoint doesn't exist or returns unexpected format
- Existing component structure needs major refactoring
- Styling conflicts with existing glassmorphism design
- Need to add new dependencies to package.json
