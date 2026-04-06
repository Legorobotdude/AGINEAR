## Validation Contract: Launch Coding Agents from Todo List

---

### UI Surface: Launch Agent Button

#### VAL-UI-01: Launch Agent Button Presence on Task Cards
**Behavioral Description:** Every task card in the Kanban UI must display a "Launch Agent" button. The button must be visible without requiring hover or expansion actions. Pass if the button is present on 100% of task cards in all columns (Todo, In Progress, Done, etc.). Fail if any task card lacks the button or if the button is hidden by default.

**Tool:** Visual inspection / DOM query

**Evidence:** Screenshot of Kanban board showing multiple task cards with Launch Agent button visible; DOM query results showing `.launch-agent-button` class present on all task card elements.

---

#### VAL-UI-02: Launch Agent Button Clickability
**Behavioral Description:** The Launch Agent button must respond to click events on both mouse and keyboard (Enter/Space) activation. The button must not be disabled or obscured by other elements. Pass if clicking the button triggers an action. Fail if the button is unresponsive, disabled, or click events do not propagate.

**Tool:** Click event handler test / accessibility audit

**Evidence:** Console log showing click event fired; accessibility tree showing button element with `role="button"` and `tabindex="0"`; no overlapping elements detected via elementFromPoint.

---

#### VAL-UI-03: Visual Feedback During Agent Launch
**Behavioral Description:** The button must display a loading state while the agent launch is in progress. Loading state should include: disabled button state, spinner/loading indicator, and text change (e.g., "Launching..."). The loading state must persist until the API response is received. Pass if visual feedback is shown during the entire request duration. Fail if no feedback, button remains interactive, or state returns prematurely.

**Tool:** Visual regression / state inspection

**Evidence:** Screenshot sequence showing: (1) initial button state, (2) loading state with spinner, (3) success/error state; network throttling test demonstrating loading state persists for slow responses.

---

#### VAL-UI-04: Success Confirmation Display
**Behavioral Description:** Upon successful agent launch, the UI must display a confirmation toast or notification. The confirmation must include: success icon, message indicating agent was launched, and task name/agent identifier. The notification must auto-dismiss or have a clear close action. Pass if confirmation appears within 1 second of successful response. Fail if no confirmation, delayed feedback, or persistent notification without dismiss option.

**Tool:** Toast/notification inspection

**Evidence:** Screenshot of success toast; DOM mutation log showing notification element inserted; timer log showing notification appears within 1000ms of API response.

---

#### VAL-UI-05: Error State Handling
**Behavioral Description:** Upon failed agent launch, the button must display an error state and the UI must show an error message. Error state should include: visual error indicator (red color/icon), error message explaining the failure, and retry option where appropriate. Pass if error is clearly communicated. Fail if silent failure, generic error message, or no visual indication of failure.

**Tool:** Error simulation / error boundary inspection

**Evidence:** Screenshot of error state with clear error message; console log showing error handled gracefully; error boundary capture showing no UI crashes.

---

### API Surface: Agent Launch Endpoint

#### VAL-API-01: Endpoint Accepts Valid Task ID
**Behavioral Description:** POST `/api/todos/tasks/:id/agent` must accept a valid task ID and return 200/202 status. The endpoint must validate the ID exists in the todo file and return appropriate error for non-existent IDs. Pass if valid ID returns success response with task details. Fail if 404 for existing task, 500 error, or invalid response body.

**Tool:** API test (curl/fetch) / Postman

**Evidence:** HTTP response log showing:
```
POST /api/todos/tasks/abc123/agent
Status: 202 Accepted
Body: { "taskId": "abc123", "agentPid": 12345, "status": "launching" }
```

---

#### VAL-API-02: Task Context Extraction and Passing
**Behavioral Description:** The endpoint must extract full task context from the todo file and pass it to the spawned CLI tool. Context must include: task title, description, notes, assignee, tags, priority, and file path. Pass if process spawn logs show complete context payload. Fail if missing fields, truncated data, or no context passed.

**Tool:** Process inspection / request logging

**Evidence:** Server logs showing context extraction:
```
[AgentLaunch] Task context extracted: {
  "title": "Implement OAuth flow",
  "notes": ["Use PKCE", "Test with Google provider"],
  "assignee": "@dev",
  "filePath": "/project/todo.md"
}
```

---

#### VAL-API-03: Configurable CLI Tool Spawning
**Behavioral Description:** The endpoint must spawn the CLI tool configured in settings (default: `claude` command). The spawn must: execute the correct binary, pass context as arguments or env vars, set working directory to project root, and return the child process PID. Pass if configured tool is executed with correct arguments. Fail if hardcoded tool, wrong working directory, or spawn failure.

**Tool:** Process monitoring / configuration inspection

**Evidence:** Process list showing spawned child process:
```
PID 12345: claude --context '{"task":"Implement OAuth"}' --project /project
Environment: CLAUDE_TASK_CONTEXT=eyJ0YXNrIjoiSW1wbGVtZW50IE9BdXRoIn0=
```
Configuration file showing: `agentLauncher: "claude"`

---

#### VAL-API-04: Response Returns Process Information
**Behavioral Description:** The endpoint must return a response containing the spawned process ID, launch status, and any relevant metadata. Response format: `{ taskId, agentPid, status, launchedAt }`. Pass if response includes all required fields with valid data types. Fail if missing PID, incorrect status, or malformed JSON.

**Tool:** Response validation

**Evidence:** API response body:
```json
{
  "taskId": "abc123",
  "agentPid": 12345,
  "status": "launched",
  "launchedAt": "2024-01-15T10:30:00Z",
  "command": "claude --context ..."
}
```

---

#### VAL-API-05: Error Handling for Failed Spawns
**Behavioral Description:** The endpoint must handle spawn failures gracefully and return appropriate HTTP status codes. Scenarios: command not found (502), permission denied (500), invalid context (400). Error responses must include descriptive error message and suggestion for resolution. Pass if each error scenario returns correct status and helpful message. Fail if generic 500 errors or stack traces leaked to client.

**Tool:** Error scenario testing

**Evidence:** Test results:
```
Scenario: Command not found
Request: POST /api/todos/tasks/abc/agent
Response: 502 Bad Gateway
Body: { "error": "Agent launcher 'claude' not found in PATH. Please install Claude Code or configure a different launcher." }
```

---

### Cross-Area Flow: UI → API → Spawn

#### VAL-FLOW-01: Button Click Triggers API Call
**Behavioral Description:** Clicking the Launch Agent button must trigger a POST request to `/api/todos/tasks/:id/agent` with the correct task ID. The request must include appropriate headers (Content-Type: application/json) and authentication if required. Pass if network tab shows correct request within 100ms of click. Fail if no request, wrong endpoint, or wrong task ID.

**Tool:** Network interception / request logging

**Evidence:** Network log showing:
```
[Click] Launch Agent button on task "abc123"
[Request] POST /api/todos/tasks/abc123/agent
Headers: { "Content-Type": "application/json" }
Timing: 45ms from click to request sent
```

---

#### VAL-FLOW-02: Loading State Persists Until Response
**Behavioral Description:** The UI loading state must persist from button click through API response. The button must remain disabled and show loading indicator for the entire duration. Pass if loading state duration matches request-response time. Fail if loading state clears before response, double-clicks allowed, or premature state reset.

**Tool:** Timing correlation test

**Evidence:** Timeline log:
```
T+0ms:    Click detected
T+50ms:   Loading state activated (button disabled, spinner shown)
T+850ms:  API response received
T+900ms:  Loading state cleared, success toast shown
```

---

#### VAL-FLOW-03: Success Feedback Correlates with Process Spawn
**Behavioral Description:** The success toast/notification must only display after the API confirms the process was spawned (status: launched). The notification must include accurate information about the spawned agent. Pass if success shown only after 202/200 response and includes correct PID. Fail if premature success, missing PID in notification, or success on failed spawn.

**Tool:** End-to-end flow validation

**Evidence:** Correlated logs:
```
[API] Process spawned: PID 12345
[UI] Success toast displayed: "Agent launched (PID: 12345)"
[Process] Verified: PID 12345 exists, command line contains task context
```

---

#### VAL-FLOW-04: Error Propagation from API to UI
**Behavioral Description:** API errors must propagate to the UI with appropriate error messages. Error scenarios: spawn failure, task not found, server error. Each must show distinct, actionable error message in the UI. Pass if error type is correctly mapped to UI message. Fail if generic "Something went wrong" for all errors or error swallowed.

**Tool:** Error injection test

**Evidence:** Error mapping validation:
```
API Error: { "code": "COMMAND_NOT_FOUND", "message": "'claude' not found" }
UI Message: "Agent launcher not found. Check your configuration."
UI Action: "Configure" button shown linking to settings

API Error: { "code": "TASK_NOT_FOUND", "message": "Task xyz not found" }
UI Message: "Task not found. It may have been deleted."
UI Action: "Refresh" button to reload board
```

---

#### VAL-FLOW-05: Concurrent Launch Prevention
**Behavioral Description:** Multiple rapid clicks on the Launch Agent button must not spawn multiple agent processes. The UI must debounce clicks during loading state, and the API must implement idempotency or rejection of duplicate requests. Pass if rapid triple-click results in single process spawn. Fail if multiple processes spawned or multiple API requests sent.

**Tool:** Rapid click test / process counting

**Evidence:** Test results:
```
Action: Triple-click on Launch Agent button (50ms intervals)
API Requests: 1 POST /api/todos/tasks/abc/agent
Processes Spawned: 1 (PID 12345)
UI State: Loading shown after first click, subsequent clicks ignored
```

---

#### VAL-FLOW-06: Full Round-Trip Under 2 Seconds
**Behavioral Description:** The complete flow from button click to success confirmation must complete within 2 seconds under normal conditions. Timeline: click → API request → process spawn → response → UI update. Pass if total duration < 2000ms. Fail if timeout exceeded or UI feels unresponsive.

**Tool:** Performance timing

**Evidence:** Performance metrics:
```
Click to API request:   50ms
API processing time:    300ms (parse, spawn, respond)
Response to UI update:  100ms
Total end-to-end:     450ms (PASS - under 2000ms threshold)
```

---

## Summary

| Category | Assertions | Critical |
|----------|------------|----------|
| UI Surface | 5 | VAL-UI-01, VAL-UI-02 |
| API Surface | 5 | VAL-API-01, VAL-API-03 |
| Cross-Area Flow | 6 | VAL-FLOW-01, VAL-FLOW-05 |

**Critical Path:** VAL-UI-01 → VAL-FLOW-01 → VAL-API-01 → VAL-API-03 → VAL-FLOW-03 → VAL-FLOW-05
