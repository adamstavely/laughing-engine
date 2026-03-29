import type { Edge } from '../data/graph.model';

export interface TrustResult {
  verdict: string;
  summary: string;
  verdictColor: string;
}

/** PRD §3.4 — qualitative only, derived client-side from edge fields */
export function computeTrust(edge: Edge): TrustResult {
  const docVol = edge.docs;
  const provCount = edge.prov.length;
  const w = edge.weight;

  let verdict: string;
  let color: string;
  if (docVol >= 20 && provCount >= 1 && w >= 4) {
    verdict = 'Supported';
    color = '#2d7a4f';
  } else if (provCount >= 2 && w >= 3) {
    verdict = 'Corroborated';
    color = '#1e7a70';
  } else if (docVol >= 8 || w >= 3) {
    verdict = 'Tentative';
    color = '#8a6230';
  } else {
    verdict = 'Inferred';
    color = '#a05c20';
  }

  const bits: string[] = [];
  if (provCount >= 2) bits.push('multiple provenance refs');
  if (docVol >= 20) bits.push('high document volume');
  if (w >= 4) bits.push('strong link weight');

  return {
    verdict,
    verdictColor: color,
    summary: bits.length ? bits.join(' · ') : 'Limited corroboration in mock data',
  };
}
