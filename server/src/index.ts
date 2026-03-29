import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyNlQuery } from './nl-engine.js';
import type { CaseGraphPayload, NlQueryRequest } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3333;

/** Named fake graphs for local / QA testing (`?fixture=minimal`, env `GRAPH_FIXTURE`, or POST body `fixture`). */
const FIXTURE_FILES: Record<string, string> = {
  default: path.resolve(__dirname, '../../data/graph-case.json'),
  minimal: path.resolve(__dirname, '../../data/fixtures/graph-case-minimal.json'),
  smoke: path.resolve(__dirname, '../../data/fixtures/graph-case-smoke.json'),
};

function resolveFixtureName(raw: string | undefined): string {
  const fromEnv = process.env.GRAPH_FIXTURE?.trim();
  const name = (raw ?? fromEnv ?? 'default').trim() || 'default';
  return FIXTURE_FILES[name] ? name : 'default';
}

function loadGraph(fixtureName?: string): CaseGraphPayload {
  const name = resolveFixtureName(fixtureName);
  const file = FIXTURE_FILES[name];
  const raw = fs.readFileSync(file, 'utf8');
  return JSON.parse(raw) as CaseGraphPayload;
}

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/graph/fixtures', (_req, res) => {
  res.json({ fixtures: Object.keys(FIXTURE_FILES) });
});

app.get('/api/graph/case', (req, res) => {
  try {
    const q = req.query.fixture as string | undefined;
    res.json(loadGraph(q));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to load graph' });
  }
});

app.post('/api/query/nl', (req, res) => {
  const body = req.body as NlQueryRequest;
  const text = typeof body?.text === 'string' ? body.text : '';
  if (!text.trim()) {
    res.status(400).json({ error: 'text is required' });
    return;
  }
  try {
    const full = loadGraph(body.fixture);
    const out = applyNlQuery(full, text, body.egoId);
    res.json(out);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Query failed' });
  }
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
  console.log(`Graph fixtures: ${Object.keys(FIXTURE_FILES).join(', ')}`);
});
