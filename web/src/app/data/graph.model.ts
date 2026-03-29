/** PRD §4 — entity, edge, cluster contracts */

export type EntityType = 'person' | 'org' | 'legal' | 'financial';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

export interface Entity {
  id: string;
  label: string;
  short: string;
  type: EntityType;
  role: string;
  risk: RiskLevel;
}

export type EdgeType =
  | 'employed_by'
  | 'communicated'
  | 'transacted'
  | 'controlled_by'
  | 'audited'
  | 'board'
  | 'counsel'
  | 'registered'
  | 'shared_attr'
  | 'subsidiary'
  | 'financial'
  | 'invested'
  | 'reported_to';

export interface ProvRef {
  bates: string;
  filename: string;
  page: string;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
  type: EdgeType;
  label: string;
  weight: number;
  year?: number;
  month?: number;
  docs: number;
  prov: ProvRef[];
  attrs: string[];
}

export interface Cluster {
  id: string;
  name: string;
  color: string;
  memberIds: string[];
}

export interface CaseGraphPayload {
  entities: Entity[];
  edges: Edge[];
  clusters: Cluster[];
}

/** Explorer: columnar-friendly layout for deck / workers (subset or sampled). */
export interface ExplorerNodeColumnar {
  id: Uint32Array;
  x: Float32Array;
  y: Float32Array;
  clusterId: Uint16Array;
}

export interface ExplorerGraphPayload {
  nodeCount: number;
  nodes: ExplorerNodeColumnar;
}
