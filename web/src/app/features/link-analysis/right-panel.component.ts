import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { CaseGraphPayload } from '../../data/graph.model';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { computeTrust } from '../../trust/trust-utils';
import { AdjacencyMatrixComponent } from './adjacency-matrix.component';

@Component({
  selector: 'app-right-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdjacencyMatrixComponent],
  template: `
    @if (graph(); as g) {
      <div class="panel">
        <div class="tabs">
          <button type="button" [class.active]="tab() === 'matrix'" (click)="setTab('matrix')">
            Matrix
          </button>
          <button type="button" [class.active]="tab() === 'provenance'" (click)="setTab('provenance')">
            Provenance
          </button>
          <button type="button" [class.active]="tab() === 'entity'" (click)="setTab('entity')">
            Entity
          </button>
        </div>
        <div class="panel-body">
          @switch (tab()) {
            @case ('matrix') {
              <app-adjacency-matrix [graph]="graph()" />
            }
            @case ('provenance') {
              @if (edge(); as e) {
                <section class="trust">
                  <h3 [class]="'verdict--' + trust(e).verdict.toLowerCase()">{{ trust(e).verdict }}</h3>
                  <p class="sub">{{ trust(e).summary }}</p>
                </section>
                <section>
                  <h4>Source documents</h4>
                  <ul>
                    @for (p of e.prov; track p.bates) {
                      <li>{{ p.bates }} — {{ p.filename }} (p. {{ p.page }})</li>
                    }
                    @empty {
                      <li class="muted">No Bates refs in mock</li>
                    }
                  </ul>
                </section>
              } @else {
                <p class="muted">Select an edge on the graph.</p>
              }
            }
            @case ('entity') {
              @if (entity(); as ent) {
                <h2 class="entity-name">{{ ent.label }}</h2>
                <p class="badge">{{ ent.type }}</p>
                <p class="role">{{ ent.role }}</p>
              } @else {
                <p class="muted">Select a node.</p>
              }
            }
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .panel {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }
      .tabs {
        display: flex;
        background: var(--bg-surface);
        border-bottom: 1px solid var(--border);
      }
      .tabs button {
        flex: 1;
        padding: 9px 6px;
        font-family: var(--font-mono);
        font-size: 10px;
        letter-spacing: 0.05em;
        color: var(--text-muted);
        background: transparent;
        border: none;
        cursor: pointer;
      }
      .tabs button.active {
        color: var(--accent);
        box-shadow: inset 0 -2px 0 var(--accent);
      }
      .panel-body {
        padding: 12px;
        overflow: auto;
        flex: 1;
        font-size: 13px;
      }
      .hint {
        color: var(--text-muted);
        margin: 0;
      }
      .muted {
        color: var(--text-muted);
      }
      h2.entity-name {
        font-family: var(--font-serif);
        font-size: 20px;
        margin: 0 0 8px;
      }
      .badge {
        display: inline-block;
        font-family: var(--font-mono);
        font-size: 9px;
        text-transform: uppercase;
        padding: 2px 8px;
        border-radius: 3px;
        background: var(--accent-glow);
        border: 1px solid var(--accent-dim);
        color: var(--accent);
      }
      .role {
        margin-top: 8px;
        color: var(--text-secondary);
      }
      h3 {
        font-family: var(--font-serif);
        font-size: 18px;
        margin: 0 0 4px;
      }
      .verdict--supported    { color: var(--green); }
      .verdict--corroborated { color: var(--teal); }
      .verdict--tentative    { color: var(--accent); }
      .verdict--inferred     { color: var(--amber); }
      h4 {
        font-family: var(--font-mono);
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--text-muted);
        margin: 12px 0 6px;
      }
      ul {
        margin: 0;
        padding-left: 18px;
      }
      .sub {
        color: var(--text-secondary);
        font-size: 12px;
      }
    `,
  ],
})
export class RightPanelComponent {
  readonly graph = input.required<CaseGraphPayload>();
  private readonly workspace = inject(WorkspaceStoreService);

  tab(): 'matrix' | 'provenance' | 'entity' {
    return this.workspace.snapshot()?.activeRightTab ?? 'matrix';
  }

  setTab(t: 'matrix' | 'provenance' | 'entity'): void {
    this.workspace.api.getState().setRightTab(t);
  }

  edge() {
    const id = this.workspace.snapshot()?.selectedEdge;
    if (!id) return null;
    return this.graph().edges.find((e) => e.id === id) ?? null;
  }

  entity() {
    const snap = this.workspace.snapshot();
    const id = snap?.selectedEntity ?? snap?.egoId;
    if (!id) return null;
    return this.graph().entities.find((e) => e.id === id) ?? null;
  }

  trust(e: import('../../data/graph.model').Edge) {
    return computeTrust(e);
  }
}
