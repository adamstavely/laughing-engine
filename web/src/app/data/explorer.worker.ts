import { buildExplorerColumnar } from './explorer-graph';

addEventListener('message', (ev: MessageEvent) => {
  const { nodeCount, seed } = ev.data as { nodeCount: number; seed: number };
  const payload = buildExplorerColumnar(nodeCount, seed);
  const { id, x, y, clusterId } = payload.nodes;
  const idBuf = id.buffer;
  const xBuf = x.buffer;
  const yBuf = y.buffer;
  const cBuf = clusterId.buffer;
  postMessage(
    {
      nodeCount: payload.nodeCount,
      id: idBuf,
      x: xBuf,
      y: yBuf,
      clusterId: cBuf,
    },
    [idBuf, xBuf, yBuf, cBuf]
  );
});
