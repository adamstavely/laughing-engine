import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { buildEgoViewContext } from '../../data/ego-graph';
import type { CaseGraphPayload } from '../../data/graph.model';

@Component({
  selector: 'app-adjacency-matrix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ctx(); as view) {
      <p class="hint">Induced subgraph (ego depth, time window). Click a cell to select a link.</p>
      <div class="mx-scroll">
        <table class="mx">
          <thead>
            <tr>
              <th class="corner"></th>
              @for (id of view.nodeIds; track id) {
                <th [title]="label(id)">{{ short(id) }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of view.nodeIds; track row; let ri = $index) {
              <tr>
                <th [title]="label(row)">{{ short(row) }}</th>
                @for (col of view.nodeIds; track col; let ci = $index) {
                  @if (ci < ri) {
                    <td class="muted"></td>
                  } @else if (ci === ri) {
                    <td class="diag">—</td>
                  } @else {
                    <td
                      class="cell"
                      [class.has]="pairEdge(row, col)"
                      [class.sel]="selectedEdge() === pairEdge(row, col)"
                      (click)="pick(row, col)"
                    >
                      {{ pairEdge(row, col) ? '1' : '·' }}
                    </td>
                  }
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <p class="muted">Loading…</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hint {
        color: var(--text-muted);
        margin: 0 0 10px;
        font-size: 11px;
      }
      .muted {
        color: var(--text-muted);
        background: var(--bg-deep);
      }
      .mx-scroll {
        max-height: 220px;
        overflow: auto;
        border: 1px solid var(--border);
        border-radius: 4px;
      }
      .mx {
        border-collapse: collapse;
        font-family: var(--font-mono);
        font-size: 9px;
        color: var(--text-muted);
      }
      .mx th,
      .mx td {
        border: 1px solid var(--border);
        padding: 3px 5px;
        min-width: 28px;
        text-align: center;
      }
      .mx th {
        background: var(--bg-surface);
        color: var(--accent-dim);
        font-weight: 500;
      }
      .corner {
        min-width: 36px;
      }
      .diag {
        color: var(--border-bright);
        background: var(--bg-deep);
      }
      .cell {
        cursor: default;
      }
      .cell.has {
        color: var(--accent);
        background: var(--accent-glow);
        cursor: pointer;
      }
      .cell.has:hover {
        filter: brightness(1.08);
      }
      .cell.sel {
        outline: 1px solid var(--accent);
        color: var(--text-primary);
      }
    `,
  ],
})
export class AdjacencyMatrixComponent {
  readonly graph = input.required<CaseGraphPayload>();
  private readonly workspace = inject(WorkspaceStoreService);

  readonly ctx = computed(() => {
    const g = this.graph();
    const s = this.workspace.snapshot();
    if (!s) return null;
    return buildEgoViewContext(g.entities, g.edges, s.egoId, s.depth, s.timeStart, s.timeEnd);
  });

  private readonly pairKey = computed(() => {
    const c = this.ctx();
    const m = new Map<string, string>();
    if (!c) return m;
    for (const e of c.edges) {
      const a = e.source < e.target ? e.source : e.target;
      const b = e.source < e.target ? e.target : e.source;
      m.set(`${a}\0${b}`, e.id);
    }
    return m;
  });

  readonly selectedEdge = computed(() => this.workspace.snapshot()?.selectedEdge ?? null);

  short(id: string): string {
    const e = this.graph().entities.find((x) => x.id === id);
    return e?.short ?? id;
  }

  label(id: string): string {
    const e = this.graph().entities.find((x) => x.id === id);
    return e?.label ?? id;
  }

  pairEdge(row: string, col: string): string | null {
    const a = row < col ? row : col;
    const b = row < col ? col : row;
    return this.pairKey().get(`${a}\0${b}`) ?? null;
  }

  pick(row: string, col: string): void {
    const id = this.pairEdge(row, col);
    if (id) this.workspace.api.getState().selectEdge(id);
  }
}
