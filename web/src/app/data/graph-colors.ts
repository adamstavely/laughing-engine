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
