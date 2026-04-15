import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'consulta',
    loadComponent: () => import('./publico/consulta/consulta').then(m => m.Consulta)
  },
  {
    path: '',
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'certificados',
        pathMatch: 'full'
      },
      {
        path: 'certificados',
        loadComponent: () => import('./certificados/lista/lista.component').then(m => m.ListaComponent)
      },
      {
        path: 'importar',
        loadComponent: () => import('./certificados/importar/importar.component').then(m => m.ImportarComponent)
      },
      {
        path: 'operadores',
        loadComponent: () => import('./operadores/lista/lista.component').then(m => m.ListaComponent)
      },
      {
        path: 'eventos',
        loadComponent: () => import('./eventos/lista/lista').then(m => m.Lista)
      },
      {
        path: 'busqueda/dni',
        loadComponent: () => import('./busqueda/dni/dni').then(m => m.Dni)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'certificados'
  }
];
