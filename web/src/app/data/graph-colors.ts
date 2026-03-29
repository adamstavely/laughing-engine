import type { EntityType, RiskLevel } from './graph.model';

/** PRD §2.3 — entity fill (RGB 0–255) */
export const ENTITY_RGB: Record<EntityType, [number, number, number]> = {
  person: [42, 95, 143],
  org: [143, 74, 26],
  legal: [107, 71, 160],
  financial: [45, 122, 79],
};

export function riskRingColor(risk: RiskLevel): [number, number, number] | null {
  if (risk === 'critical') return [176, 48, 48];
  if (risk === 'high') return [160, 92, 32];
  return null;
}

/** Parse `#RRGGBB` for Sigma / canvas */
export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Build `rgb(r,g,b)` string from 0-255 components */
export function rgbString(r: number, g: number, b: number): string {
  return `rgb(${r},${g},${b})`;
}

/**
 * Mirror of CSS variables in styles.scss for use in canvas renderers
 * (Sigma, ECharts, deck.gl) that cannot read CSS custom properties.
 */
export const COLOR_EDGE_SELECTED = '#8a6230';           // --accent
export const COLOR_EDGE_DEFAULT  = 'rgba(30,26,23,0.28)';
export const COLOR_AXIS_LABEL    = '#9e9488';            // --text-muted
export const COLOR_NODE_DEFAULT  = '#2a5f8f';            // person entity blue

/** Trust verdict colors — mirrors --green, --teal, --accent, --amber */
export const TRUST_COLORS: Record<string, string> = {
  Supported:    '#2d7a4f',
  Corroborated: '#1e7a70',
  Tentative:    '#8a6230',
  Inferred:     '#a05c20',
};

/** Cluster palette for deck.gl explorer (RGB 0–255) */
export const CLUSTER_PALETTE: [number, number, number][] = [
  [138, 98, 48],
  [42, 95, 143],
  [107, 71, 160],
  [45, 122, 79],
  [176, 48, 48],
  [160, 92, 32],
  [30, 122, 112],
  [160, 68, 110],
  [80, 80, 120],
  [100, 140, 90],
  [140, 100, 60],
  [90, 110, 130],
];
