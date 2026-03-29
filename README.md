# laughing-engine

Angular UI for ARBOR link analysis (TanStack Query, Zustand, deck.gl explorer, Sigma ego graph, ECharts timeline), plus a small Node API for the demo case graph and rule-based natural-language queries.

## Data

Canonical demo graph JSON lives at [`data/graph-case.json`](data/graph-case.json). The Angular app copies it into `assets/mock` at build time; the API reads the same file from disk.

### Fake graphs for testing

| Fixture | File | Use |
|--------|------|-----|
| `default` | [`data/graph-case.json`](data/graph-case.json) | Full demo (entities, edges, NL chips). |
| `minimal` | [`data/fixtures/graph-case-minimal.json`](data/fixtures/graph-case-minimal.json) | Two nodes, one edge—fast smoke test. |
| `smoke` | [`data/fixtures/graph-case-smoke.json`](data/fixtures/graph-case-smoke.json) | Medium subset—still matches NL keyword rules (offshore, Harmon/Meridian, FinTech, board/TerraVest, 2020 comms). |

**API:** `GET /api/graph/case?fixture=minimal` (or `smoke`). List names with `GET /api/graph/fixtures`. NL queries use the same base graph unless you pass `"fixture": "minimal"` in the POST body. **`GRAPH_FIXTURE`** env var on the server also selects a default when `?fixture=` is omitted.

**Angular:** set `graphFixture` in [`web/src/environments/environment.development.ts`](web/src/environments/environment.development.ts) to `'minimal'` or `'smoke'` (leave `''` or `'default'` for the full graph).

## Development (two processes)

1. **API** (port **3333**):

   ```bash
   cd server && npm install && npm run dev
   ```

   Endpoints:

   - `GET /api/health` — liveness
   - `GET /api/graph/case` — full `CaseGraphPayload` JSON
   - `POST /api/query/nl` — body `{ "text": string, "egoId"?: string }` returns `{ cypher, graph, suggestedEgoId }`. The server applies **deterministic keyword rules** (no LLM)—for example offshore/shell, Harmon/Meridian transactions, FinTech control paths, communications in 2020, board + TerraVest.

2. **Web** (port **4200**), with dev proxy forwarding `/api` to the API:

   ```bash
   cd web && npm install && npm start
   ```

   Open `http://localhost:4200/workspace` for the workspace or `/explorer` for the WebGL columnar demo (columnar layout runs in a **Web Worker**).

   If you **only** run the web app (no API), the workspace still loads the **default** graph from `/assets/mock/graph-case.json` after the API request fails. For **NL queries** and **alternate fixtures** (`minimal` / `smoke`), the API must be running.

CORS is enabled for `http://localhost:4200` if you call the API directly without the proxy. For production, serve the app and API behind one origin or set `apiBaseUrl` in [`web/src/environments/environment.ts`](web/src/environments/environment.ts).

## Build

```bash
cd web && npm run build
cd server && npm run build && npm start
```
