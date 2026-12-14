import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home').then((m) => m.Home),
    title: 'Mueblería Reyes · Mobiliario para habitar despacio',
  },
  {
    path: 'visualiza-tu-espacio',
    loadComponent: () => import('./pages/visualize/visualize').then((m) => m.Visualize),
    title: 'Visualiza tu espacio 3D · Mueblería Reyes',
  },
  { path: '**', redirectTo: '' },
];
