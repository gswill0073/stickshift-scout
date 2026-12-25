import { Routes } from '@angular/router';

const loadScoutPage = () => import('./scout/scout-page').then(({ ScoutPage }) => ScoutPage);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Stickshift Scout',
    data: { page: 'dashboard' },
    loadComponent: loadScoutPage,
  },
  {
    path: 'watchlist',
    title: 'Watchlist | Stickshift Scout',
    data: { page: 'watchlist' },
    loadComponent: loadScoutPage,
  },
  {
    path: 'trends',
    title: 'Market trends | Stickshift Scout',
    data: { page: 'trends' },
    loadComponent: loadScoutPage,
  },
  { path: '**', redirectTo: '' },
];
