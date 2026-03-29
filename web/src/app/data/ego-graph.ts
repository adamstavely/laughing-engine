import { UndirectedGraph } from 'graphology';
import type { Edge, Entity } from './graph.model';

function buildAdj(edges: Edge[]): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    if (!adj.has(e.target)) adj.set(e.target, []);
    adj.get(e.source)!.push(e.target);
    adj.get(e.target)!.push(e.source);
  }
  return adj;
}

/** Nodes within `depth` hops of ego (BFS layers). */
export function egoNodeIds(egoId: string, edges: Edge[], depth: 1 | 2): Set<string> {
  const adj = buildAdj(edges);
  const ids = new Set<string>();
  let frontier = new Set([egoId]);
  ids.add(egoId);
  for (let hop = 0; hop < depth; hop++) {
    const next = new Set<string>();
    for (const n of frontier) {
      for (const m of adj.get(n) ?? []) {
        if (!ids.has(m)) {
          ids.add(m);
          next.add(m);
        }
      }
    }
    frontier = next;
  }
  return ids;
}

export function edgePassesTime(
  e: Edge,
  timeStart: number,
  timeEnd: number
): boolean {
  if (e.year == null) return true;
  const t = e.year + (e.month ?? 0) / 12;
  return t >= timeStart && t <= timeEnd;
}

/** Same node and edge scope as the Sigma ego view (time + BFS depth). */
export function buildEgoViewContext(
  entities: Entity[],
  edges: Edge[],
  egoId: string,
  depth: 1 | 2,
  timeStart: number,
  timeEnd: number
): { nodeIds: string[]; edges: Edge[] } {
  /* BFS must use only time-visible edges; otherwise we can include a node reachable
   * on a pruned edge while adding zero edges for it — isolates break FA2 / Sigma. */
  const timeFiltered = edges.filter((e) => edgePassesTime(e, timeStart, timeEnd));
  const allowed = egoNodeIds(egoId, timeFiltered, depth);
  const entMap = new Map(entities.map((e) => [e.id, e]));
  const filteredEdges = timeFiltered.filter(
    (e) => allowed.has(e.source) && allowed.has(e.target)
  );
  const nodeIds = entities
    .filter((e) => allowed.has(e.id))
    .map((e) => e.id)
    .sort((a, b) => {
      const sa = entMap.get(a)?.short ?? a;
      const sb = entMap.get(b)?.short ?? b;
      return sa.localeCompare(sb);
    });
  return { nodeIds, edges: filteredEdges };
}

export function buildEgoGraphology(
  entities: Entity[],
  edges: Edge[],
  egoId: string,
  depth: 1 | 2,
  timeStart: number,
  timeEnd: number
): UndirectedGraph {
  const ctx = buildEgoViewContext(entities, edges, egoId, depth, timeStart, timeEnd);
  const g = new UndirectedGraph();
  const entMap = new Map(entities.map((e) => [e.id, e]));

  for (const id of ctx.nodeIds) {
    const ent = entMap.get(id);
    if (!ent) continue;
    g.addNode(id, {
      label: ent.short,
      fullLabel: ent.label,
      /** Domain entity kind — not Sigma's node `type` (circle/image/…). */
      entityType: ent.type,
      risk: ent.risk,
      size: id === egoId ? 26 : 16,
      ego: id === egoId,
    });
  }

  for (const e of ctx.edges) {
    if (!g.hasNode(e.source) || !g.hasNode(e.target)) continue;
    if (!g.hasEdge(e.source, e.target)) {
      g.addUndirectedEdgeWithKey(e.id, e.source, e.target, {
        weight: e.weight,
        relType: e.type,
        label: e.label,
      });
    }
  }

  return g;
}
