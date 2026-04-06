---
name: integration-worker
description: Validates cross-cutting features spanning UI, API, and external integrations
---

# Integration Worker

## When to Use This Skill

Use for features requiring:
- End-to-end flow validation (UI → API → external system)
- Cross-area integration testing
- Performance and concurrency validation
- Error propagation testing

## Required Skills

- **agent-browser**: For UI interaction and flow testing
- **tuistory**: For CLI/terminal validation
- **curl**: For API verification

## Work Procedure

1. **Verify all components exist**
   - Backend API endpoint working
   - Frontend UI components implemented
   - All modules built and exported

2. **Start the full stack**
   - Build all packages: `pnpm -r build`
   - Start devplan server: `devplan serve` or `pnpm --filter @devplan/web dev`
   - Wait for server ready on configured port

3. **Test end-to-end flows with agent-browser**
   - Navigate to application
   - Execute full user flows
   - Verify each step produces expected result
   - Document observations for each interactive check

4. **Test API/CLI integration with tuistory/curl**
   - Verify spawned processes appear
   - Check error scenarios
   - Validate performance constraints

5. **Run concurrency and edge case tests**
   - Rapid clicks, multiple users
   - Error recovery
   - Resource cleanup

6. **Document all findings**
   - Each interactive check = one entry with full observation
   - Include timing data for performance assertions
   - Note any flaky or intermittent issues

## Example Handoff

```json
{
  "salientSummary": "Validated complete agent launch flow: button click → API call → process spawn → UI feedback. Tested error propagation, concurrent click prevention, and round-trip timing. All 6 flow assertions pass. Average end-to-end time: 380ms.",
  "whatWasImplemented": "No code changes - performed integration validation. Created comprehensive test plan covering: error propagation from API to UI (VAL-FLOW-04), concurrent launch prevention (VAL-FLOW-05), and full round-trip timing (VAL-FLOW-06).",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "devplan serve &", "exitCode": 0, "observation": "Server started on port 3000" },
      { "command": "sleep 2 && curl http://localhost:3000/api/todos", "exitCode": 0, "observation": "API responding with todo document" }
    ],
    "interactiveChecks": [
      { "action": "agent-browser: Full flow - click Launch Agent, verify API call, check success toast", "observed": "Complete flow executed in 380ms. API returned 202 with PID. Success toast displayed correctly." },
      { "action": "agent-browser: Error flow - stop 'claude' binary, click Launch Agent, verify error message", "observed": "Error toast showed 'Agent launcher not found' with helpful message. No UI crash." },
      { "action": "agent-browser: Concurrent clicks - triple-click Launch Agent rapidly", "observed": "Only 1 API request sent. Only 1 process spawned. Subsequent clicks ignored during loading." },
      { "action": "agent-browser: Performance test - measure click-to-toast time over 5 attempts", "observed": "Times: 320ms, 380ms, 410ms, 350ms, 340ms. Average: 360ms. All under 2000ms threshold." }
    ]
  },
  "tests": {
    "added": []
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Component not ready for integration (API missing, UI not implemented)
- Performance significantly exceeds thresholds
- Concurrency issues found that need architecture changes
- External dependencies (like 'claude' CLI) not available in environment
