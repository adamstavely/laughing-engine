import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { caseGraphQuery } from '../../data/graph-queries';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { EgoSigmaComponent } from './ego-sigma.component';
import { EgoToolbarComponent } from './ego-toolbar.component';
import { NlQueryBarComponent } from './nl-query-bar.component';
import { RightPanelComponent } from './right-panel.component';
import { TimelineEchartsComponent } from './timeline-echarts.component';

@Component({
  selector: 'app-link-analysis-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EgoSigmaComponent,
    EgoToolbarComponent,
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
            <app-ego-toolbar
              [egoId]="snap()?.egoId ?? null"
              [layoutMode]="snap()?.layoutMode ?? null"
              [depth]="snap()?.depth ?? null"
              [showClusters]="!!snap()?.showClusters"
              [clusters]="bundle.graph.clusters"
              [entityCount]="bundle.graph.entities.length"
              [linkCount]="bundle.graph.edges.length"
              (layoutChange)="setLayout($event)"
              (depthChange)="setDepth($event)"
              (clustersToggle)="toggleClusters()"
            />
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
        grid-template-rows: auto 1fr var(--layout-timeline-h);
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
