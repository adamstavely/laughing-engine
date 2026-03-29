import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="logo">
          <span class="logo-dot"></span>
          ARBOR
        </div>
        <span class="tb-div"></span>
        <span class="tb-crumb">Cases / <b>Meridian</b> / Investigation</span>
        <nav class="tb-nav">
          <a routerLink="/workspace" routerLinkActive="active">Link analysis</a>
          <a routerLink="/explorer" routerLinkActive="active">Explorer</a>
        </nav>
      </header>
      <main class="main-outlet">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      .app-shell {
        display: flex;
        flex-direction: column;
        height: 100vh;
        background: var(--bg-base);
      }
      .topbar {
        height: 48px;
        flex-shrink: 0;
        background: var(--bg-surface);
        border-bottom: 1px solid var(--border);
        display: flex;
        align-items: center;
        padding: 0 20px;
        gap: 18px;
        z-index: 30;
      }
      .logo {
        font-family: var(--font-serif);
        font-size: 18px;
        color: var(--accent);
        letter-spacing: 0.08em;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .logo-dot {
        width: 6px;
        height: 6px;
        background: var(--accent);
        border-radius: 50%;
      }
      .tb-div {
        width: 1px;
        height: 20px;
        background: var(--border);
      }
      .tb-crumb {
        font-family: var(--font-mono);
        font-size: 11px;
        color: var(--text-muted);
        letter-spacing: 0.04em;
      }
      .tb-crumb b {
        color: var(--text-secondary);
      }
      .tb-nav {
        margin-left: auto;
        display: flex;
        gap: 4px;
      }
      .tb-nav a {
        font-family: var(--font-mono);
        font-size: 10px;
        padding: 4px 10px;
        border-radius: 3px;
        border: 1px solid transparent;
        color: var(--text-muted);
        text-decoration: none;
        letter-spacing: 0.05em;
      }
      .tb-nav a:hover {
        color: var(--text-secondary);
      }
      .tb-nav a.active {
        background: var(--accent-glow);
        color: var(--accent);
        border-color: var(--accent-dim);
      }
      .main-outlet {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }
    `,
  ],
})
export class AppShellComponent {}
