import {
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import Sigma from 'sigma';
import { buildEgoGraphology } from '../../data/ego-graph';
import { ENTITY_RGB, hexToRgb } from '../../data/graph-colors';
import type { CaseGraphPayload, Cluster, EntityType } from '../../data/graph.model';
import { caseGraphSignature, WorkspaceStoreService } from '../../core/state/workspace-store.service';

function layoutKey(
  egoId: string,
  depth: 1 | 2,
  timeStart: number,
  timeEnd: number
): string {
  return `${egoId}|${depth}|${timeStart}|${timeEnd}`;
}

/** Cheap fingerprint for layout keys — avoids JSON.stringify on large position maps. */
function forcePositionsFingerprint(pos: Record<string, { x: number; y: number }> | null): string {
  if (!pos) return '';
  const keys = Object.keys(pos).sort();
  let h = 2166136261;
  for (const k of keys) {
    const p = pos[k];
    h ^= k.length;
    for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
    const x = p.x;
    const y = p.y;
    h = Math.imul(h ^ (x * 1e6) | 0, 16777619);
    h = Math.imul(h ^ (y * 1e6) | 0, 16777619);
  }
  return `${keys.length}:${(h >>> 0).toString(36)}`;
}

function clusterRgbForEntity(clusters: Cluster[], entityId: string): [number, number, number] | null {
  for (const c of clusters) {
    if (c.memberIds.includes(entityId)) {
      return hexToRgb(c.color);
    }
  }
  return null;
}

function nodeHasFiniteXY(graph: import('graphology').UndirectedGraph, id: string): boolean {
  const x = graph.getNodeAttribute(id, 'x');
  const y = graph.getNodeAttribute(id, 'y');
  return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y);
}

function everyNodeHasFiniteXY(graph: import('graphology').UndirectedGraph): boolean {
  let ok = true;
  graph.forEachNode((id) => {
    if (!nodeHasFiniteXY(graph, id)) ok = false;
  });
  return ok;
}

function runForceAtlas2(graph: import('graphology').UndirectedGraph): void {
  forceAtlas2.assign(graph, {
    iterations: 160,
    settings: { linLogMode: true, gravity: 1, scalingRatio: 5 },
  });
}

/** Last resort if FA2 still leaves invalid coordinates (e.g. library edge cases). */
function scatterMissingPositions(graph: import('graphology').UndirectedGraph): void {
  const ids: string[] = [];
  graph.forEachNode((id) => ids.push(id));
  const missing = ids.filter((id) => !nodeHasFiniteXY(graph, id));
  missing.forEach((id, k) => {
    const a = (2 * Math.PI * k) / Math.max(missing.length, 1);
    graph.setNodeAttribute(id, 'x', Math.cos(a) * 80);
    graph.setNodeAttribute(id, 'y', Math.sin(a) * 80);
  });
}

@Component({
  selector: 'app-ego-sigma',
  standalone: true,
  template: `<div class="sigma-host" #host></div>`,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        min-height: 280px;
      }
      .sigma-host {
        width: 100%;
        height: 100%;
        background: var(--ego-canvas-bg);
        border-radius: 4px;
      }
    `,
  ],
})
export class EgoSigmaComponent implements OnDestroy {
  readonly caseGraph = input.required<CaseGraphPayload>();
  private readonly host = viewChild<ElementRef<HTMLDivElement>>('host');
  private readonly workspace = inject(WorkspaceStoreService);

  private sigma: Sigma | null = null;

  /**
   * Only changes when case graph or layout-driving state changes — not on edge selection / NL text.
   */
  private readonly sigmaLayoutKey = computed(() => {
    const g = this.caseGraph();
    const s = this.workspace.layoutSnapshot();
    if (!s) return '';
    return [
      caseGraphSignature(g),
      s.egoId,
      s.depth,
      s.timeStart,
      s.timeEnd,
      s.layoutMode,
      s.showClusters,
      s.forceLayoutKey,
      forcePositionsFingerprint(s.forcePositions),
    ].join('|');
  });

  constructor() {
    effect(() => {
      this.sigmaLayoutKey();
      const hostEl = this.host()?.nativeElement;
      if (!hostEl) return;
      const g = untracked(() => this.caseGraph());
      const snap = untracked(() => this.workspace.snapshot());
      if (!snap) return;
      this.rebuild(g, snap);
    });

    effect(() => {
      this.workspace.selectedEdgeId();
      const s = this.sigma;
      if (s) s.refresh();
    });
  }

  ngOnDestroy(): void {
    this.sigma?.kill();
    this.sigma = null;
  }

  private rebuild(
    payload: CaseGraphPayload,
    snap: {
      egoId: string;
      depth: 1 | 2;
      timeStart: number;
      timeEnd: number;
      layoutMode: 'force' | 'radial';
      selectedEdge: string | null;
      showClusters: boolean;
      forceLayoutKey: string | null;
      forcePositions: Record<string, { x: number; y: number }> | null;
    }
  ): void {
    this.sigma?.kill();
    this.sigma = null;

    const graph = buildEgoGraphology(
      payload.entities,
      payload.edges,
      snap.egoId,
      snap.depth,
      snap.timeStart,
      snap.timeEnd
    );

    const key = layoutKey(snap.egoId, snap.depth, snap.timeStart, snap.timeEnd);

    if (snap.layoutMode === 'force') {
      const cache = snap.forcePositions;
      const reuseCandidate =
        snap.forceLayoutKey === key &&
        cache != null &&
        Object.keys(cache).length > 0;
      let reuseComplete = false;
      if (reuseCandidate) {
        reuseComplete = true;
        graph.forEachNode((id) => {
          const p = cache![id];
          if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
            reuseComplete = false;
          }
        });
      }
      if (reuseCandidate && reuseComplete) {
        graph.forEachNode((id) => {
          const p = cache![id]!;
          graph.setNodeAttribute(id, 'x', p.x);
          graph.setNodeAttribute(id, 'y', p.y);
        });
      } else {
        runForceAtlas2(graph);
        const positions: Record<string, { x: number; y: number }> = {};
        graph.forEachNode((id) => {
          positions[id] = {
            x: graph.getNodeAttribute(id, 'x') as number,
            y: graph.getNodeAttribute(id, 'y') as number,
          };
        });
        this.workspace.api.getState().setForceLayout(key, positions);
      }
    } else {
      this.applyRadial(graph, snap.egoId, snap.depth);
      if (snap.forceLayoutKey != null || snap.forcePositions != null) {
        this.workspace.api.getState().setForceLayout(null, null);
      }
    }

    /* Radial bugs or stale partial position cache can leave a node without x/y — Sigma requires both. */
    if (!everyNodeHasFiniteXY(graph)) {
      runForceAtlas2(graph);
      if (snap.layoutMode === 'force') {
        const positions: Record<string, { x: number; y: number }> = {};
        graph.forEachNode((id) => {
          positions[id] = {
            x: graph.getNodeAttribute(id, 'x') as number,
            y: graph.getNodeAttribute(id, 'y') as number,
          };
        });
        this.workspace.api.getState().setForceLayout(key, positions);
      }
    }

    if (!everyNodeHasFiniteXY(graph)) {
      scatterMissingPositions(graph);
    }

    graph.forEachNode((id, attr) => {
      const t = attr['entityType'] as EntityType;
      const rgb = snap.showClusters
        ? clusterRgbForEntity(payload.clusters, id) ?? ENTITY_RGB[t] ?? [30, 30, 30]
        : ENTITY_RGB[t] ?? [30, 30, 30];
      graph.setNodeAttribute(id, 'color', rgbString(rgb[0], rgb[1], rgb[2]));
    });

    const container = this.host()!.nativeElement;
    this.sigma = new Sigma(graph, container, {
      renderLabels: true,
      labelSize: 11,
      labelWeight: '500',
      defaultNodeType: 'circle',
      defaultEdgeType: 'line',
      nodeReducer: (node, data) => ({
        ...data,
        type: 'circle',
      }),
      edgeReducer: (edge, data) => {
        const sel = snap.selectedEdge === edge;
        return {
          ...data,
          size: sel ? 4 : 1.2,
          color: sel ? '#8a6230' : 'rgba(30,26,23,0.28)',
        };
      },
    });

    this.sigma.on('clickNode', (e) => {
      this.workspace.api.getState().setEgo(e.node);
    });

    this.sigma.on('clickEdge', (e) => {
      this.workspace.api.getState().selectEdge(e.edge);
    });
  }

  private applyRadial(graph: import('graphology').UndirectedGraph, egoId: string, depth: 1 | 2): void {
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

function rgbString(r: number, g: number, b: number): string {
  return `rgb(${r},${g},${b})`;
}
