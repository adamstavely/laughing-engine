import { mutationOptions, queryOptions } from '@tanstack/angular-query-experimental';
import { environment } from '../../environments/environment';
import type { CaseGraphPayload, ExplorerGraphPayload } from './graph.model';
import { runExplorerColumnarInWorker } from './explorer-graph';

/** Max wait for `GET /api/graph/case` before falling back to static assets (avoids hung proxy / half-open connections). */
const CASE_GRAPH_API_TIMEOUT_MS = 5000;

/** Include `graphFixture` so TanStack cache refetches when you switch fixtures in `environment`. */
export const caseGraphQueryKey = [
  'graph',
  'case',
  'demo',
  environment.graphFixture || 'default',
] as const;

export interface CaseGraphQueryData {
  graph: CaseGraphPayload;
  suggestedEgoId: string;
}

export interface NlQueryResponse {
  cypher: string;
  graph: CaseGraphPayload;
  suggestedEgoId: string;
}

function apiUrl(path: string): string {
  const base = environment.apiBaseUrl.replace(/\/$/, '');
  return `${base}${path}`;
}

function caseGraphFixtureQuery(): string {
  const f = environment.graphFixture;
  if (!f || f === 'default') return '';
  return `?fixture=${encodeURIComponent(f)}`;
}

async function fetchCaseGraph(): Promise<CaseGraphQueryData> {
  const url = apiUrl(`/api/graph/case${caseGraphFixtureQuery()}`);
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(CASE_GRAPH_API_TIMEOUT_MS),
    });
    if (res.ok) {
      const graph = (await res.json()) as CaseGraphPayload;
      return {
        graph,
        suggestedEgoId: graph.entities[0]?.id ?? 'harmon',
      };
    }
  } catch {
    /* API not running, network error, or timeout/abort — fall back below when allowed */
  }

  const fixture = environment.graphFixture;
  const needsApi = fixture === 'minimal' || fixture === 'smoke';
  if (needsApi) {
    throw new Error(
      `Case graph API is required for fixture "${fixture}". Start it: cd server && npm run dev`
    );
  }

  const res = await fetch('/assets/mock/graph-case.json');
  if (!res.ok) {
    throw new Error(
      'Could not load the graph from the API or static assets. Start the API (cd server && npm run dev) and ensure data/graph-case.json is copied into the build.'
    );
  }
  const graph = (await res.json()) as CaseGraphPayload;
  return {
    graph,
    suggestedEgoId: graph.entities[0]?.id ?? 'harmon',
  };
}

export const caseGraphQuery = queryOptions({
  queryKey: caseGraphQueryKey,
  queryFn: fetchCaseGraph,
  staleTime: Infinity,
  retry: false,
});

export const nlQueryMutation = mutationOptions({
  mutationFn: async (body: { text: string; egoId?: string }): Promise<NlQueryResponse> => {
    const f = environment.graphFixture;
    const payload =
      f && f !== 'default' ? { ...body, fixture: f } : { ...body };
    const res = await fetch(apiUrl('/api/query/nl'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? 'NL query failed');
    }
    return res.json() as Promise<NlQueryResponse>;
  },
});

export function explorerGraphQuery(nodeCount = 8000) {
  return queryOptions({
    queryKey: ['graph', 'explorer', 'columnar', nodeCount],
    queryFn: (): Promise<ExplorerGraphPayload> => runExplorerColumnarInWorker(nodeCount),
    staleTime: 60_000,
  });
}
