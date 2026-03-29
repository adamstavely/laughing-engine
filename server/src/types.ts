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

export interface NlQueryRequest {
  text: string;
  egoId?: string;
  /** Same names as GET /api/graph/case?fixture= — e.g. `minimal`, `smoke`, `default` */
  fixture?: string;
}

export interface NlQueryResponse {
  cypher: string;
  graph: CaseGraphPayload;
  suggestedEgoId: string;
}
