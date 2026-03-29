import { Component, effect, inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { caseGraphQuery } from '../../data/graph-queries';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { EgoSigmaComponent } from './ego-sigma.component';
import { NlQueryBarComponent } from './nl-query-bar.component';
import { RightPanelComponent } from './right-panel.component';
import { TimelineEchartsComponent } from './timeline-echarts.component';

@Component({
  selector: 'app-link-analysis-page',
  standalone: true,
  imports: [
    EgoSigmaComponent,
    NlQueryBarComponent,
    RightPanelComponent,
    TimelineEchartsComponent,
  ],
  template: `
    @if (graphQuery.isPending()) {
      <p class="loading">Loading case graph…</p>
    } @else if (graphQuery.isError()) {
      <div class="load-err">
        <p class="loading">Could not load the case graph.</p>
        <p class="err-detail">{{ graphQuery.error().message }}</p>
        <p class="err-hint">
          If you only started the Angular app, also run the API:
          <code>cd server && npm run dev</code>
          (or rely on the built-in static fallback for the default graph).
        </p>
        <button type="button" class="retry-btn" (click)="graphQuery.refetch()">Retry</button>
      </div>
    } @else {
      @if (graphQuery.data(); as bundle) {
      <div class="la-grid">
        <app-nl-query-bar [caseLabel]="'Demo · Meridian'" />
        <div class="la-main">
          <div class="ego-col">
            <div class="ego-toolbar">
              <span class="bc">
                <span class="dot"></span>
                <span class="bc-label">{{ snap()?.egoId ?? '—' }}</span>
              </span>
              <span class="toolbar-sp"></span>
              <button
                type="button"
                [class.on]="snap()?.layoutMode === 'force'"
                (click)="setLayout('force')"
              >
                FA2
              </button>
              <button
                type="button"
                [class.on]="snap()?.layoutMode === 'radial'"
                (click)="setLayout('radial')"
              >
                Radial
              </button>
              <span class="sep">|</span>
              <button type="button" [class.on]="snap()?.depth === 1" (click)="setDepth(1)">1-hop</button>
              <button type="button" [class.on]="snap()?.depth === 2" (click)="setDepth(2)">2-hop</button>
              <span class="sep">|</span>
              <button type="button" [class.on]="snap()?.showClusters" (click)="toggleClusters()">
                Communities
              </button>
              <span class="stats">{{ bundle.graph.entities.length }} entities · {{ bundle.graph.edges.length }} links</span>
              @if (snap()?.showClusters) {
                <span class="cluster-legend">
                  @for (c of bundle.graph.clusters; track c.id) {
                    <span class="leg-item"
                      ><span class="leg-swatch" [style.background]="c.color"></span>{{ c.name }}</span
                    >
                  }
                </span>
              }
            </div>
            <div class="ego-canvas">
              <app-ego-sigma [caseGraph]="bundle.graph" />
            </div>
            <div class="ego-status">
              <span>Ego: {{ snap()?.egoId }}</span>
              <span>Edge: {{ snap()?.selectedEdge ?? '—' }}</span>
            </div>
          </div>
          <aside class="right-col">
            <app-right-panel [graph]="bundle.graph" />
          </aside>
        </div>
        <app-timeline-echarts [edges]="bundle.graph.edges" />
      </div>
      } @else {
        <p class="loading">Failed to load graph.</p>
      }
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }
      .loading {
        padding: 24px;
        color: var(--text-muted);
      }
      .load-err {
        padding: 24px;
        max-width: 520px;
      }
      .err-detail {
        color: var(--text-secondary);
        font-size: 13px;
        margin: 8px 0;
      }
      .err-hint {
        color: var(--text-muted);
        font-size: 12px;
        line-height: 1.5;
        margin: 12px 0;
      }
      .err-hint code {
        font-family: var(--font-mono);
        font-size: 11px;
        color: var(--accent);
      }
      .retry-btn {
        font-family: var(--font-mono);
        font-size: 11px;
        padding: 8px 16px;
        border-radius: 4px;
        border: 1px solid var(--accent-dim);
        background: var(--accent-glow);
        color: var(--accent);
        cursor: pointer;
      }
      .retry-btn:hover {
        filter: brightness(1.06);
      }
      .la-grid {
        display: grid;
        grid-template-rows: auto 1fr 130px;
        flex: 1;
        min-height: 0;
      }
      .la-main {
        display: grid;
        grid-template-columns: 1fr 300px;
        min-height: 0;
        border-top: 1px solid var(--border);
      }
      .ego-col {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border-right: 1px solid var(--border);
      }
      .ego-toolbar {
        height: 36px;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 12px;
        background: var(--bg-surface);
        border-bottom: 1px solid var(--border);
        font-family: var(--font-mono);
        font-size: 10px;
      }
      .ego-toolbar button {
        font: inherit;
        letter-spacing: 0.04em;
        padding: 3px 8px;
        border-radius: 3px;
        border: 1px solid var(--border);
        background: transparent;
        color: var(--text-muted);
        cursor: pointer;
      }
      .ego-toolbar button.on {
        background: var(--accent-glow);
        border-color: var(--accent-dim);
        color: var(--accent);
      }
      .bc {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--accent);
      }
      .bc .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--accent);
      }
      .bc-label {
        text-transform: uppercase;
      }
      .toolbar-sp {
        flex: 1;
      }
      .stats {
        margin-left: auto;
        color: var(--text-muted);
      }
      .cluster-legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-left: 8px;
        max-width: 42%;
        justify-content: flex-end;
      }
      .leg-item {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 9px;
        color: var(--text-muted);
        letter-spacing: 0.03em;
      }
      .leg-swatch {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        border: 1px solid var(--border);
        flex-shrink: 0;
      }
      .sep {
        color: var(--border-bright);
      }
      .ego-canvas {
        flex: 1;
        min-height: 240px;
        padding: 8px;
      }
      .ego-status {
        height: 28px;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 0 12px;
        background: var(--bg-deep);
        border-top: 1px solid var(--border);
        font-family: var(--font-mono);
        font-size: 9px;
        color: var(--text-muted);
      }
      .right-col {
        min-width: 0;
        background: var(--bg-raised);
      }
    `,
  ],
})
export class LinkAnalysisPageComponent {
  readonly graphQuery = injectQuery(() => caseGraphQuery);
  private readonly workspace = inject(WorkspaceStoreService);
  readonly snap = this.workspace.snapshot;

  constructor() {
    effect(() => {
      const d = this.graphQuery.data();
      if (d) this.workspace.init(d.graph, { initialEgoId: d.suggestedEgoId });
    });
  }

  setLayout(m: 'force' | 'radial'): void {
    this.workspace.api.getState().setLayoutMode(m);
  }

  setDepth(d: 1 | 2): void {
    this.workspace.api.getState().setDepth(d);
  }

  toggleClusters(): void {
    this.workspace.api.getState().toggleClusters();
  }
}
