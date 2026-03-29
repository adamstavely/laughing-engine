import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Cluster } from '../../data/graph.model';

@Component({
  selector: 'app-ego-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ego-toolbar">
      <span class="bc">
        <span class="dot"></span>
        <span class="bc-label">{{ egoId() ?? '—' }}</span>
      </span>
      <span class="toolbar-sp"></span>
      <button type="button" [class.on]="layoutMode() === 'force'" (click)="layoutChange.emit('force')">FA2</button>
      <button type="button" [class.on]="layoutMode() === 'radial'" (click)="layoutChange.emit('radial')">Radial</button>
      <span class="sep">|</span>
      <button type="button" [class.on]="depth() === 1" (click)="depthChange.emit(1)">1-hop</button>
      <button type="button" [class.on]="depth() === 2" (click)="depthChange.emit(2)">2-hop</button>
      <span class="sep">|</span>
      <button type="button" [class.on]="showClusters()" (click)="clustersToggle.emit()">Communities</button>
      <span class="stats">{{ entityCount() }} entities · {{ linkCount() }} links</span>
      @if (showClusters()) {
        <span class="cluster-legend">
          @for (c of clusters(); track c.id) {
            <span class="leg-item"
              ><span class="leg-swatch" [style.--swatch]="c.color"></span>{{ c.name }}</span
            >
          }
        </span>
      }
    </div>
  `,
  styles: [
    `
      .ego-toolbar {
        height: var(--layout-toolbar-h);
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
      .sep {
        color: var(--border-bright);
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
        background: var(--swatch);
      }
    `,
  ],
})
export class EgoToolbarComponent {
  readonly egoId       = input<string | null>(null);
  readonly layoutMode  = input<'force' | 'radial' | null>(null);
  readonly depth       = input<1 | 2 | null>(null);
  readonly showClusters = input(false);
  readonly clusters    = input<Cluster[]>([]);
  readonly entityCount = input(0);
  readonly linkCount   = input(0);

  readonly layoutChange  = output<'force' | 'radial'>();
  readonly depthChange   = output<1 | 2>();
  readonly clustersToggle = output<void>();
}
