import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { DeckExplorerComponent } from './deck-explorer.component';
import { explorerGraphQuery } from '../../data/graph-queries';

@Component({
  selector: 'app-explorer-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DeckExplorerComponent],
  template: `
    <section class="explorer-page">
      <header class="hdr">
        <h1>Graph explorer</h1>
        <p class="muted">
          WebGL2 via deck.gl · columnar demo ({{ nodeCount }} nodes). Heavy layout stays worker-ready.
        </p>
      </header>
      <div class="canvas-wrap">
        @if (explorerQuery.data(); as data) {
          <app-deck-explorer [payload]="data" />
        } @else if (explorerQuery.isPending()) {
          <p class="muted">Loading graph…</p>
        } @else {
          <p class="muted">Could not load explorer data.</p>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .explorer-page {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        gap: 12px;
      }
      .hdr h1 {
        font-family: var(--font-mono);
        font-size: 11px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--text-muted);
        margin: 0 0 4px;
      }
      .muted {
        color: var(--text-muted);
        font-size: 13px;
        margin: 0;
      }
      .canvas-wrap {
        flex: 1;
        min-height: 0;
        border: 1px solid var(--border);
        border-radius: 6px;
        background: var(--ego-canvas-bg);
      }
    `,
  ],
})
export class ExplorerPageComponent {
  readonly nodeCount = 8000;
  readonly explorerQuery = injectQuery(() => explorerGraphQuery(this.nodeCount));
}
