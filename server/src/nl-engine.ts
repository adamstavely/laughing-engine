import type { CaseGraphPayload, Edge, NlQueryResponse } from './types.js';

function entitySetFromEdges(edges: Edge[]): Set<string> {
  const s = new Set<string>();
  for (const e of edges) {
    s.add(e.source);
    s.add(e.target);
  }
  return s;
}

function buildSubgraph(full: CaseGraphPayload, keptEdges: Edge[]): CaseGraphPayload {
  const ids = entitySetFromEdges(keptEdges);
  const entities = full.entities.filter((e) => ids.has(e.id));
  const clusters = full.clusters
    .map((c) => ({
      ...c,
      memberIds: c.memberIds.filter((id) => ids.has(id)),
    }))
    .filter((c) => c.memberIds.length > 0);
  return { entities, edges: keptEdges, clusters };
}

function pickEgoId(full: CaseGraphPayload, requested: string | undefined, allowed: Set<string>): string {
  if (requested && allowed.has(requested)) return requested;
  if (allowed.has('harmon')) return 'harmon';
  const first = full.entities.find((e) => allowed.has(e.id));
  return first?.id ?? full.entities[0]?.id ?? 'harmon';
}

/** Neighbors in undirected sense */
function adjacency(edges: Edge[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    if (!m.has(a)) m.set(a, new Set());
    if (!m.has(b)) m.set(b, new Set());
    m.get(a)!.add(b);
    m.get(b)!.add(a);
  };
  for (const e of edges) add(e.source, e.target);
  return m;
}

function nodesReachableFrom(start: string, edges: Edge[], limitHops: number): Set<string> {
  const adj = adjacency(edges);
  const seen = new Set<string>([start]);
  let frontier = new Set<string>([start]);
  for (let h = 0; h < limitHops; h++) {
    const next = new Set<string>();
    for (const n of frontier) {
      for (const nb of adj.get(n) ?? []) {
        if (!seen.has(nb)) {
          seen.add(nb);
          next.add(nb);
        }
      }
    }
    frontier = next;
  }
  return seen;
}

function nodesOnPathsToTarget(edges: Edge[], target: string, maxDepth = 8): Set<string> {
  const adj = adjacency(edges);
  const visited = new Set<string>();
  const stack: Array<{ id: string; depth: number }> = [{ id: target, depth: 0 }];
  while (stack.length) {
    const { id, depth } = stack.pop()!;
    if (visited.has(id) || depth > maxDepth) continue;
    visited.add(id);
    for (const nb of adj.get(id) ?? []) {
      if (!visited.has(nb)) stack.push({ id: nb, depth: depth + 1 });
    }
  }
  return visited;
}

export function applyNlQuery(
  full: CaseGraphPayload,
  text: string,
  egoId?: string
): NlQueryResponse {
  const t = text.trim().toLowerCase();
  let kept: Edge[];
  let cypher: string;

  if (
    t.includes('offshore') &&
    (t.includes('shell') || t.includes('linked') || t.includes('entity'))
  ) {
    const near = nodesReachableFrom('offshore', full.edges, 1);
    kept = full.edges.filter((e) => near.has(e.source) && near.has(e.target));
    cypher = `MATCH (n)-[r]-(m) WHERE n.id = 'offshore' OR m.id = 'offshore' RETURN n, r, m`;
  } else if (
    (t.includes('harmon') && t.includes('meridian')) ||
    (t.includes('transactions') && t.includes('harmon') && t.includes('meridian'))
  ) {
    const rel = new Set(['transacted', 'financial', 'invested', 'employed_by']);
    kept = full.edges.filter((e) => {
      if (!rel.has(e.type)) return false;
      const hs = new Set([e.source, e.target]);
      return hs.has('harmon') || hs.has('meridian');
    });
    cypher = `MATCH (h)-[r]-(m) WHERE h.id = 'harmon' AND m.id = 'meridian' AND r.type IN ['transacted','financial','invested','employed_by'] RETURN h, r, m`;
  } else if (t.includes('fintech') || t.includes('signal')) {
    const onPath = nodesOnPathsToTarget(full.edges, 'fintech');
    kept = full.edges.filter((e) => onPath.has(e.source) && onPath.has(e.target));
    cypher = `MATCH p = shortestPath((a)-[*..8]-(b)) WHERE b.id = 'fintech' RETURN p`;
  } else if (t.includes('2020') && t.includes('communicat')) {
    kept = full.edges.filter((e) => e.type === 'communicated' && e.year === 2020);
    cypher = `MATCH ()-[r:communicated]->() WHERE r.year = 2020 RETURN r`;
  } else if (t.includes('board') && t.includes('terravest')) {
    kept = full.edges.filter(
      (e) => e.type === 'board' && (e.source === 'terravest' || e.target === 'terravest')
    );
    cypher = `MATCH (a)-[r:board]-(b) WHERE a.id = 'terravest' OR b.id = 'terravest' RETURN a, r, b`;
  } else {
    kept = full.edges.slice();
    cypher = `MATCH (n)-[r]-(m) WHERE n.id = $ego RETURN n, r, m LIMIT 50`;
  }

  const graph = buildSubgraph(full, kept);
  const allowed = entitySetFromEdges(graph.edges);
  const suggestedEgoId = pickEgoId(full, egoId, allowed);

  return { cypher, graph, suggestedEgoId };
}
