import type { ExplorerGraphPayload, ExplorerNodeColumnar } from './graph.model';

/** Deterministic PRNG for stable demo layouts (LCG). */
function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Columnar node layout for deck.gl / workers (demo: clustered disk). */
export function buildExplorerColumnar(nodeCount: number, seed = 42): ExplorerGraphPayload {
  const rand = mulberry32(seed);
  const id = new Uint32Array(nodeCount);
  const x = new Float32Array(nodeCount);
  const y = new Float32Array(nodeCount);
  const clusterId = new Uint16Array(nodeCount);
  const clusters = 12;
  for (let i = 0; i < nodeCount; i++) {
    id[i] = i;
    const c = i % clusters;
    clusterId[i] = c;
    const cx = Math.cos((c / clusters) * Math.PI * 2) * 280;
    const cy = Math.sin((c / clusters) * Math.PI * 2) * 280;
    const t = rand() * Math.PI * 2;
    const r = rand() * 90;
    x[i] = cx + Math.cos(t) * r;
    y[i] = cy + Math.sin(t) * r;
  }
  const nodes: ExplorerNodeColumnar = { id, x, y, clusterId };
  return { nodeCount, nodes };
}

/** Build columnar graph in a Web Worker; transfers typed-array buffers to the main thread. */
export function runExplorerColumnarInWorker(
  nodeCount: number,
  seed = 42
): Promise<ExplorerGraphPayload> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./explorer.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent) => {
      const d = ev.data as {
        nodeCount: number;
        id: ArrayBuffer;
        x: ArrayBuffer;
        y: ArrayBuffer;
        clusterId: ArrayBuffer;
      };
      const nodes: ExplorerNodeColumnar = {
        id: new Uint32Array(d.id),
        x: new Float32Array(d.x),
        y: new Float32Array(d.y),
        clusterId: new Uint16Array(d.clusterId),
      };
      w.terminate();
      resolve({ nodeCount: d.nodeCount, nodes });
    };
    w.onerror = (e) => {
      w.terminate();
      reject(e);
    };
    w.postMessage({ nodeCount, seed });
  });
}

export function columnarToScatterPoints(payload: ExplorerGraphPayload): Array<{
  x: number;
  y: number;
  clusterId: number;
  index: number;
}> {
  const { nodeCount, nodes } = payload;
  const out: Array<{ x: number; y: number; clusterId: number; index: number }> = [];
  out.length = nodeCount;
  for (let i = 0; i < nodeCount; i++) {
    out[i] = {
      index: i,
      x: nodes.x[i],
      y: nodes.y[i],
      clusterId: nodes.clusterId[i],
    };
  }
  return out;
}
