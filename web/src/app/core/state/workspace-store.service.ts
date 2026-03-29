import { Injectable, signal } from '@angular/core';
import type { CaseGraphPayload } from '../../data/graph.model';
import {
  createWorkspaceStore,
  type WorkspaceActions,
  type WorkspaceState,
  type WorkspaceStore,
} from './workspace-store';

/** Stable id for TanStack / Sigma when case payload changes. */
export function caseGraphSignature(g: CaseGraphPayload): string {
  const e = g.edges
    .map((x) => x.id)
    .sort()
    .join('|');
  return `${g.entities.length}:${g.edges.length}:${e}`;
}

/** Subset that affects ego graph layout (not selection / NL text / tabs). */
export type WorkspaceLayoutSubset = Pick<
  WorkspaceState,
  | 'egoId'
  | 'depth'
  | 'timeStart'
  | 'timeEnd'
  | 'showClusters'
  | 'layoutMode'
  | 'forceLayoutKey'
  | 'forcePositions'
>;

function pickState(s: WorkspaceState & WorkspaceActions): WorkspaceState {
  return {
    egoId: s.egoId,
    depth: s.depth,
    selectedEdge: s.selectedEdge,
    selectedEntity: s.selectedEntity,
    timeStart: s.timeStart,
    timeEnd: s.timeEnd,
    showClusters: s.showClusters,
    layoutMode: s.layoutMode,
    forceLayoutKey: s.forceLayoutKey,
    forcePositions: s.forcePositions,
    activeRightTab: s.activeRightTab,
    nlQueryText: s.nlQueryText,
    cypherVisible: s.cypherVisible,
  };
}

function pickLayoutSubset(s: WorkspaceState): WorkspaceLayoutSubset {
  return {
    egoId: s.egoId,
    depth: s.depth,
    timeStart: s.timeStart,
    timeEnd: s.timeEnd,
    showClusters: s.showClusters,
    layoutMode: s.layoutMode,
    forceLayoutKey: s.forceLayoutKey,
    forcePositions: s.forcePositions,
  };
}

function positionsEqual(
  a: Record<string, { x: number; y: number }> | null,
  b: Record<string, { x: number; y: number }> | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    const pa = a[k];
    const pb = b[k];
    if (!pb || pa.x !== pb.x || pa.y !== pb.y) return false;
  }
  return true;
}

function layoutSubsetEqual(a: WorkspaceLayoutSubset | null, b: WorkspaceLayoutSubset | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.egoId === b.egoId &&
    a.depth === b.depth &&
    a.timeStart === b.timeStart &&
    a.timeEnd === b.timeEnd &&
    a.layoutMode === b.layoutMode &&
    a.showClusters === b.showClusters &&
    a.forceLayoutKey === b.forceLayoutKey &&
    positionsEqual(a.forcePositions, b.forcePositions)
  );
}

/** Fields that drive the ECharts timeline (not NL text / tabs). */
export type TimelineSlice = Pick<WorkspaceState, 'timeStart' | 'timeEnd' | 'selectedEdge'>;

function timelineEqual(a: TimelineSlice | null, b: TimelineSlice | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.timeStart === b.timeStart &&
    a.timeEnd === b.timeEnd &&
    a.selectedEdge === b.selectedEdge
  );
}

function pickTimelineSlice(s: WorkspaceState): TimelineSlice {
  return {
    timeStart: s.timeStart,
    timeEnd: s.timeEnd,
    selectedEdge: s.selectedEdge,
  };
}

function fullStateEqual(a: WorkspaceState | null, b: WorkspaceState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.egoId === b.egoId &&
    a.depth === b.depth &&
    a.selectedEdge === b.selectedEdge &&
    a.selectedEntity === b.selectedEntity &&
    a.timeStart === b.timeStart &&
    a.timeEnd === b.timeEnd &&
    a.showClusters === b.showClusters &&
    a.layoutMode === b.layoutMode &&
    a.forceLayoutKey === b.forceLayoutKey &&
    positionsEqual(a.forcePositions, b.forcePositions) &&
    a.activeRightTab === b.activeRightTab &&
    a.nlQueryText === b.nlQueryText &&
    a.cypherVisible === b.cypherVisible
  );
}

@Injectable({ providedIn: 'root' })
export class WorkspaceStoreService {
  private store: WorkspaceStore | null = null;
  private unsubscribe: (() => void) | null = null;
  private lastSignature: string | null = null;

  /** UI snapshot (no action methods) for templates and inputs. */
  readonly snapshot = signal<WorkspaceState | null>(null);

  /**
   * Updates only when layout-related workspace fields change.
   * Use this to avoid expensive Sigma rebuilds on selection / NL typing.
   */
  readonly layoutSnapshot = signal<WorkspaceLayoutSubset | null>(null);

  /** Updates only when `selectedEdge` changes (for Sigma refresh without full rebuild). */
  readonly selectedEdgeId = signal<string | null>(null);

  /** Time range + selected edge only — for ECharts timeline without re-rendering on NL typing. */
  readonly timelineSlice = signal<TimelineSlice | null>(null);

  init(initialGraph: CaseGraphPayload, opts?: { initialEgoId?: string }): void {
    const sig = caseGraphSignature(initialGraph);
    if (this.store && this.lastSignature === sig) {
      return;
    }
    this.lastSignature = sig;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.layoutSnapshot.set(null);
    this.selectedEdgeId.set(null);
    this.timelineSlice.set(null);
    this.store = createWorkspaceStore(initialGraph, { initialEgoId: opts?.initialEgoId });
    const sync = () => {
      const full = pickState(this.store!.getState());
      if (fullStateEqual(this.snapshot(), full)) {
        return;
      }
      this.snapshot.set(full);
      const layout = pickLayoutSubset(full);
      if (!layoutSubsetEqual(this.layoutSnapshot(), layout)) {
        this.layoutSnapshot.set(layout);
      }
      if (full.selectedEdge !== this.selectedEdgeId()) {
        this.selectedEdgeId.set(full.selectedEdge);
      }
      const tl = pickTimelineSlice(full);
      if (!timelineEqual(this.timelineSlice(), tl)) {
        this.timelineSlice.set(tl);
      }
    };
    sync();
    this.unsubscribe = this.store.subscribe(sync);
  }

  get api(): WorkspaceStore {
    if (!this.store) {
      throw new Error('WorkspaceStoreService: init() after case graph loads');
    }
    return this.store;
  }
}
