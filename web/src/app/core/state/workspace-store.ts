import { createStore } from 'zustand/vanilla';
import type { CaseGraphPayload } from '../../data/graph.model';

/** PRD §5.1 workspace state + UI actions */
export interface WorkspaceState {
  egoId: string;
  depth: 1 | 2;
  selectedEdge: string | null;
  selectedEntity: string | null;
  timeStart: number;
  timeEnd: number;
  showClusters: boolean;
  layoutMode: 'force' | 'radial';
  /** When set with `forcePositions`, reuse FA2 layout for this ego/depth/time key. */
  forceLayoutKey: string | null;
  forcePositions: Record<string, { x: number; y: number }> | null;
  activeRightTab: 'matrix' | 'provenance' | 'entity';
  nlQueryText: string;
  cypherVisible: boolean;
}

export type WorkspaceActions = {
  setEgo: (id: string) => void;
  setDepth: (d: 1 | 2) => void;
  selectEdge: (id: string | null) => void;
  selectEntity: (id: string | null) => void;
  setTimeRange: (start: number, end: number) => void;
  toggleClusters: () => void;
  setLayoutMode: (m: 'force' | 'radial') => void;
  setForceLayout: (
    key: string | null,
    positions: Record<string, { x: number; y: number }> | null
  ) => void;
  setRightTab: (t: WorkspaceState['activeRightTab']) => void;
  setNlQueryText: (s: string) => void;
  setCypherVisible: (v: boolean) => void;
};

export function createWorkspaceStore(
  initialGraph: CaseGraphPayload,
  opts?: { initialEgoId?: string }
) {
  const defaultEgo = initialGraph.entities[0]?.id ?? 'harmon';
  const requestedEgo = opts?.initialEgoId ?? defaultEgo;
  const egoResolved = initialGraph.entities.some((e) => e.id === requestedEgo)
    ? requestedEgo
    : defaultEgo;
  return createStore<WorkspaceState & WorkspaceActions>((set, get) => ({
    egoId: egoResolved,
    depth: 1,
    selectedEdge: null,
    selectedEntity: egoResolved,
    timeStart: 2017,
    timeEnd: 2024,
    showClusters: true,
    layoutMode: 'force',
    forceLayoutKey: null,
    forcePositions: null,
    activeRightTab: 'matrix',
    nlQueryText: '',
    cypherVisible: false,

    setEgo: (id) =>
      set({
        egoId: id,
        selectedEntity: id,
        selectedEdge: null,
        forceLayoutKey: null,
        forcePositions: null,
        activeRightTab: 'entity',
      }),
    setDepth: (depth) => set({ depth, forceLayoutKey: null, forcePositions: null }),
    selectEdge: (selectedEdge) =>
      set({
        selectedEdge,
        activeRightTab: 'provenance',
      }),
    selectEntity: (selectedEntity) =>
      set({
        selectedEntity,
        activeRightTab: 'entity',
      }),
    setTimeRange: (timeStart, timeEnd) =>
      set({ timeStart, timeEnd, forceLayoutKey: null, forcePositions: null }),
    toggleClusters: () => set({ showClusters: !get().showClusters }),
    setLayoutMode: (layoutMode) =>
      set(
        layoutMode === 'radial'
          ? { layoutMode, forceLayoutKey: null, forcePositions: null }
          : { layoutMode }
      ),
    setForceLayout: (forceLayoutKey, forcePositions) => set({ forceLayoutKey, forcePositions }),
    setRightTab: (activeRightTab) => set({ activeRightTab }),
    setNlQueryText: (nlQueryText) => set({ nlQueryText }),
    setCypherVisible: (cypherVisible) => set({ cypherVisible }),
  }));
}

export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>;
