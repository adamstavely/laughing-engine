import { Injectable } from '@angular/core';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import type { UndirectedGraph } from 'graphology';

@Injectable({ providedIn: 'root' })
export class GraphLayoutService {
  layoutKey(egoId: string, depth: 1 | 2, timeStart: number, timeEnd: number): string {
    return `${egoId}|${depth}|${timeStart}|${timeEnd}`;
  }

  /** Cheap fingerprint for position maps — avoids JSON.stringify on large objects. */
  forcePositionsFingerprint(pos: Record<string, { x: number; y: number }> | null): string {
    if (!pos) return '';
    const keys = Object.keys(pos).sort();
    let h = 2166136261;
    for (const k of keys) {
      const p = pos[k];
      h ^= k.length;
      for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
      h = Math.imul(h ^ (p.x * 1e6) | 0, 16777619);
      h = Math.imul(h ^ (p.y * 1e6) | 0, 16777619);
    }
    return `${keys.length}:${(h >>> 0).toString(36)}`;
  }

  nodeHasFiniteXY(graph: UndirectedGraph, id: string): boolean {
    const x = graph.getNodeAttribute(id, 'x');
    const y = graph.getNodeAttribute(id, 'y');
    return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y);
  }

  everyNodeHasFiniteXY(graph: UndirectedGraph): boolean {
    let ok = true;
    graph.forEachNode((id) => {
      if (!this.nodeHasFiniteXY(graph, id)) ok = false;
    });
    return ok;
  }

  runForceAtlas2(graph: UndirectedGraph): void {
    forceAtlas2.assign(graph, {
      iterations: 160,
      settings: { linLogMode: true, gravity: 1, scalingRatio: 5 },
    });
  }

  /** Last resort if FA2 still leaves invalid coordinates. */
  scatterMissingPositions(graph: UndirectedGraph): void {
    const ids: string[] = [];
    graph.forEachNode((id) => ids.push(id));
    const missing = ids.filter((id) => !this.nodeHasFiniteXY(graph, id));
    missing.forEach((id, k) => {
      const a = (2 * Math.PI * k) / Math.max(missing.length, 1);
      graph.setNodeAttribute(id, 'x', Math.cos(a) * 80);
      graph.setNodeAttribute(id, 'y', Math.sin(a) * 80);
    });
  }

  applyRadial(graph: UndirectedGraph, egoId: string, depth: 1 | 2): void {
    const r1 = 155;
    const r2 = 265;
    graph.setNodeAttribute(egoId, 'x', 0);
    graph.setNodeAttribute(egoId, 'y', 0);

    const neighbors: string[] = [];
    graph.forEachUndirectedNeighbor(egoId, (n) => neighbors.push(n));

    const step = (Math.PI * 2) / Math.max(neighbors.length, 1);
    neighbors.forEach((n, i) => {
      const a = -Math.PI / 2 + i * step;
      graph.setNodeAttribute(n, 'x', Math.cos(a) * r1);
      graph.setNodeAttribute(n, 'y', Math.sin(a) * r1);
    });

    if (depth === 2) {
      const placed = new Set<string>([egoId, ...neighbors]);
      const ring2: string[] = [];
      graph.forEachNode((id) => {
        if (!placed.has(id)) ring2.push(id);
      });
      const step2 = (Math.PI * 2) / Math.max(ring2.length, 1);
      ring2.forEach((n, i) => {
        const a = -Math.PI / 2 + i * step2;
        graph.setNodeAttribute(n, 'x', Math.cos(a) * r2);
        graph.setNodeAttribute(n, 'y', Math.sin(a) * r2);
      });
    }
  }
}
