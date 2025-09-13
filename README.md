## GraphPilot

Semi-deterministic web automation with AI self-healing and a cached selector registry.

### Why

Express any web operation as a concise flow of nodes. For each node, the runner first tries cached selectors; on a miss it calls an AI healer (e.g., ScrapeGraphAI) to propose robust selectors or a micro-routine, validates it, executes, and persists success back to the cache. The runner remains deterministic; AI is scoped to discovery/patches.

### Concepts

- Flow DSL: human-readable nodes and edges.
- Node: a key (cache key) + goal (prompt to AI) + optional action (click/fill/probe) and payload.
- Cache: JSON file (default) that stores successful selectors per `platform:node`. Easily swappable for Redis later.
- Healer: adapter that returns selector candidates for a goal given DOM context.
- Runner: executes nodes in sequence (or via edges), trying cache → AI, with guardrails and screenshots/logs.

### Status

- File-based cache implemented.
- Healer adapter scaffolded (CLI or HTTP via env). You can wire your ScrapeGraphAI here.
- Example flow included: Google Meet (guest minimal path).

### Install

```bash
cd graphpilot
npm install
npm run install-browsers
```

### Run example

```bash
# Headful under Xvfb recommended for Meet/Teams
xvfb-run -a node src/run-example.js google_meet_guest "https://meet.google.com/xxxx-xxxx-xxx" "Test Bot"
```

Env (optional):

- `HEALER_CLI` path to a Python CLI that reads JSON stdin and returns JSON candidates (compatible with ScrapeGraphAI SmartScraperGraph).
- or `SCRAPEGRAPH_ENDPOINT` + `SCRAPEGRAPH_API_KEY` to use an HTTP healer.

### Flow DSL

```js
import { flow, node, edge } from './dsl.js';

export default flow('google_meet_guest', {
  platform: 'google_meet',
  nodes: [
    node('check_meeting_exists', { goal: "Detect if meeting exists or user is blocked.", action: 'probe' }),
    node('continue_without_camera', { goal: "Find control to proceed without camera.", action: 'click' }),
    node('name_input', { goal: "Find display name input.", action: 'fill', valueKey: 'displayName' }),
    node('join_meeting', { goal: "Find Ask to join / Join now.", action: 'click' }),
    node('admitted', { goal: "Detect admitted/in-meeting state.", action: 'probe' }),
    node('leave_meeting', { goal: "Find Leave button.", action: 'click' })
  ],
  // optional explicit edges if you prefer a graph
  edges: [
    edge('check_meeting_exists', 'continue_without_camera'),
    edge('continue_without_camera', 'name_input'),
    edge('name_input', 'join_meeting'),
    edge('join_meeting', 'admitted'),
    edge('admitted', 'leave_meeting')
  ],
  sequence: ['check_meeting_exists','continue_without_camera','name_input','join_meeting','admitted','leave_meeting']
});
```

### Cache (file now, Redis later)

- Default path: `cache/registry.json`. API:
  - `get(key)` → list of candidates
  - `append(key, candidate, metadata)`
- Later: swap to Redis by implementing the same interface (`get`/`append`).

### Healer adapter

- Implement `proposeSelectors(goal, context)` to return candidates in form `{ type: 'aria'|'css'|'xpath'|'text', role?, name?, value? }[]`.
- Provided `src/healer.js` supports:
  - CLI via `HEALER_CLI` (reads JSON from stdin)
  - HTTP via `SCRAPEGRAPH_ENDPOINT`/`SCRAPEGRAPH_API_KEY`

### Guardrails

- Allow-listed actions: click/fill/probe only.
- Time-box per node; single AI attempt.
- Screenshots and logs per node.

### License

MIT


