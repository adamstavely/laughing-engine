import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'workspace' },
      {
        path: 'workspace',
        loadComponent: () =>
          import('./features/link-analysis/link-analysis-page.component').then(
            (m) => m.LinkAnalysisPageComponent
          ),
      },
      {
        path: 'explorer',
        loadComponent: () =>
          import('./features/explorer/explorer-page.component').then((m) => m.ExplorerPageComponent),
      },
    ],
  },
];
