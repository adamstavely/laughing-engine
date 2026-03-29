import type { Edge } from '../data/graph.model';
import { TRUST_COLORS } from '../data/graph-colors';

export interface TrustResult {
  verdict: string;
  summary: string;
}

/** PRD §3.4 — qualitative only, derived client-side from edge fields */
export function computeTrust(edge: Edge): TrustResult {
  const docVol = edge.docs;
  const provCount = edge.prov.length;
  const w = edge.weight;

  let verdict: string;
  if (docVol >= 20 && provCount >= 1 && w >= 4) {
    verdict = 'Supported';
  } else if (provCount >= 2 && w >= 3) {
    verdict = 'Corroborated';
  } else if (docVol >= 8 || w >= 3) {
    verdict = 'Tentative';
  } else {
    verdict = 'Inferred';
  }

  const bits: string[] = [];
  if (provCount >= 2) bits.push('multiple provenance refs');
  if (docVol >= 20) bits.push('high document volume');
  if (w >= 4) bits.push('strong link weight');

  return {
    verdict,
    summary: bits.length ? bits.join(' · ') : 'Limited corroboration in mock data',
  };
}

/** Resolve a verdict string to its theme color (for canvas renderers only). */
export function trustVerdictColor(verdict: string): string {
  return TRUST_COLORS[verdict] ?? '#9e9488';
}
