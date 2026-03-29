import {
  ChangeDetectionStrategy,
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
import Sigma from 'sigma';
import { buildEgoGraphology } from '../../data/ego-graph';
import {
  COLOR_EDGE_DEFAULT,
  COLOR_EDGE_SELECTED,
  ENTITY_RGB,
  hexToRgb,
  rgbString,
} from '../../data/graph-colors';
import type { CaseGraphPayload, Cluster, EntityType } from '../../data/graph.model';
import { caseGraphSignature, WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { GraphLayoutService } from './graph-layout.service';

function clusterRgbForEntity(clusters: Cluster[], entityId: string): [number, number, number] | null {
  for (const c of clusters) {
    if (c.memberIds.includes(entityId)) {
      return hexToRgb(c.color);
    }
  }
  return null;
}

@Component({
  selector: 'app-ego-sigma',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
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
  private readonly layout = inject(GraphLayoutService);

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
      this.layout.forcePositionsFingerprint(s.forcePositions),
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

    const key = this.layout.layoutKey(snap.egoId, snap.depth, snap.timeStart, snap.timeEnd);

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
        this.layout.runForceAtlas2(graph);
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
      this.layout.applyRadial(graph, snap.egoId, snap.depth);
      if (snap.forceLayoutKey != null || snap.forcePositions != null) {
        this.workspace.api.getState().setForceLayout(null, null);
      }
    }

    /* Radial bugs or stale partial position cache can leave a node without x/y — Sigma requires both. */
    if (!this.layout.everyNodeHasFiniteXY(graph)) {
      this.layout.runForceAtlas2(graph);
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

    if (!this.layout.everyNodeHasFiniteXY(graph)) {
      this.layout.scatterMissingPositions(graph);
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
          color: sel ? COLOR_EDGE_SELECTED : COLOR_EDGE_DEFAULT,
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
}
