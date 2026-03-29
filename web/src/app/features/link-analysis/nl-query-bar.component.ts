import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { injectMutation, injectQueryClient } from '@tanstack/angular-query-experimental';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { caseGraphQueryKey, nlQueryMutation } from '../../data/graph-queries';

const CHIPS = [
  'Show entities linked to offshore shell',
  'Transactions between Harmon and Meridian',
  'Control chain to Signal FinTech',
  'Communications in 2020',
  'Board overlaps with TerraVest',
];

@Component({
  selector: 'app-nl-query-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="query-bar">
      <div class="query-row">
        <div class="query-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14">
            <path
              d="M12 3v3M12 18v3M4.2 12H1M23 12h-3M6.3 6.3 4 4M18 18l2.2 2.2M6.3 17.7 4 20M18 6l2.2-2.2M17.7 6.3 20 4"
              stroke="currentColor"
              fill="none"
              stroke-width="1.2"
            />
          </svg>
        </div>
        <input
          class="query-input"
          type="text"
          [placeholder]="'Ask about people, orgs, relationships… (' + caseLabel() + ')'"
          [(ngModel)]="text"
        />
        <button
          type="button"
          class="query-run"
          [disabled]="nlMutation.isPending()"
          (click)="run()"
        >
          {{ nlMutation.isPending() ? 'Running…' : 'Run query' }}
        </button>
      </div>
      @if (queryErr(); as err) {
        <p class="query-err">{{ err }}</p>
      }
      <div class="query-chips">
        @for (c of chips; track c) {
          <button type="button" class="query-chip" (click)="useChip(c)">{{ c }}</button>
        }
      </div>
      @if (snap()?.cypherVisible && lastCypher(); as cy) {
        <div class="cypher-reveal">
          <div class="cypher-label">Generated Cypher (server)</div>
          <pre class="cypher-code">{{ cy }}</pre>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .query-bar {
        background: var(--bg-deep);
        border-bottom: 1px solid var(--border);
        padding: 10px 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .query-row {
        display: flex;
        gap: 10px;
        align-items: center;
      }
      .query-icon {
        width: 28px;
        height: 28px;
        border-radius: 4px;
        background: var(--accent-glow2);
        border: 1px solid var(--accent-dim);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--accent);
        flex-shrink: 0;
      }
      .query-input {
        flex: 1;
        font-family: var(--font-sans);
        font-size: 13px;
        background: var(--bg-raised);
        border: 1px solid var(--border-bright);
        border-radius: 4px;
        padding: 6px 12px;
        color: var(--text-primary);
        outline: none;
      }
      .query-input:focus {
        border-color: var(--accent-dim);
      }
      .query-run {
        font-family: var(--font-mono);
        font-size: 10px;
        padding: 6px 14px;
        border-radius: 4px;
        background: var(--accent-glow2);
        border: 1px solid var(--accent-dim);
        color: var(--accent);
        cursor: pointer;
        letter-spacing: 0.05em;
        white-space: nowrap;
      }
      .query-run:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .query-err {
        margin: 0;
        font-size: 12px;
        color: var(--text-error);
      }
      .query-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .query-chip {
        font-family: var(--font-mono);
        font-size: 9px;
        padding: 3px 9px;
        border-radius: 3px;
        background: var(--bg-raised);
        border: 1px solid var(--border);
        color: var(--text-muted);
        cursor: pointer;
        letter-spacing: 0.04em;
        max-width: 100%;
        text-align: left;
      }
      .query-chip:hover {
        border-color: var(--accent-dim);
        color: var(--accent);
      }
      .cypher-reveal {
        background: var(--bg-deep);
        border: 1px solid var(--border);
        border-radius: 4px;
        padding: 8px 12px;
        animation: fadeIn 0.2s ease;
      }
      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: translateY(-4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      .cypher-label {
        font-family: var(--font-mono);
        font-size: 9px;
        color: var(--accent-dim);
        letter-spacing: 0.07em;
        margin-bottom: 5px;
      }
      .cypher-code {
        font-family: var(--font-mono);
        font-size: 11px;
        color: var(--text-secondary);
        line-height: 1.7;
        white-space: pre-wrap;
        margin: 0;
      }
    `,
  ],
})
export class NlQueryBarComponent {
  readonly caseLabel = input('Case');
  private readonly workspace = inject(WorkspaceStoreService);
  private readonly queryClient = injectQueryClient();
  readonly nlMutation = injectMutation(() => nlQueryMutation);
  readonly snap = this.workspace.snapshot;
  readonly chips = CHIPS;
  readonly lastCypher = signal<string | null>(null);
  readonly queryErr = signal<string | null>(null);

  text = '';

  constructor() {
    const s = this.workspace.snapshot();
    if (s) this.text = s.nlQueryText;
  }

  useChip(c: string): void {
    this.text = c;
  }

  run(): void {
    const trimmed = this.text.trim();
    if (!trimmed) {
      this.queryErr.set('Enter a query or pick a chip.');
      return;
    }
    if (this.workspace.snapshot()) {
      this.workspace.api.getState().setNlQueryText(trimmed);
    }
    this.queryErr.set(null);
    const egoId = this.workspace.snapshot()?.egoId;
    this.nlMutation.mutate(
      { text: trimmed, egoId },
      {
        onSuccess: (data) => {
          this.queryClient.setQueryData(caseGraphQueryKey, {
            graph: data.graph,
            suggestedEgoId: data.suggestedEgoId,
          });
          this.lastCypher.set(data.cypher);
          if (this.workspace.snapshot()) {
            this.workspace.api.getState().setCypherVisible(true);
          }
        },
        onError: (e: unknown) => {
          this.queryErr.set(e instanceof Error ? e.message : 'Query failed');
        },
      }
    );
  }
}
