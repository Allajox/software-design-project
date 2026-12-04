import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, guestGuard, permisoGuard } from './core/guards/auth.guard';
import { AuthService } from './core/services/auth.service';
import { PERMISOS, rutaInicial } from './core/config/permisos.config';

export const routes: Routes = [
  {
    path: 'publico',
    loadComponent: () =>
      import('./features/publico/publico.component').then((m) => m.PublicoComponent),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },

  // Todo lo que está dentro del layout (menú lateral + barra superior) exige sesión
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      // cada cuenta empieza en lo suyo: el dashboard, o la vista pública si no tiene dashboard
      { path: '', pathMatch: 'full', redirectTo: () => rutaInicial(inject(AuthService).usuario()?.permisos) },

      // ----- Fase 1 -----
      {
        path: 'dashboard',
        canActivate: [permisoGuard(PERMISOS.dashboardVer)],
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'registros',
        canActivate: [permisoGuard(PERMISOS.registrosVer)],
        loadComponent: () =>
          import('./features/registros-api/registros-api.component').then((m) => m.RegistrosApiComponent),
      },
      {
        path: 'historial',
        canActivate: [permisoGuard(PERMISOS.consultasUsar)],
        loadComponent: () =>
          import('./features/historial-api/historial-api.component').then((m) => m.HistorialApiComponent),
      },
      {
        path: 'ingesta',
        canActivate: [permisoGuard(PERMISOS.ingestaCargar)],
        loadComponent: () =>
          import('./features/ingesta-api/ingesta-api.component').then((m) => m.IngestaApiComponent),
      },

      // ----- Fase 2 (con datos de demostración hasta que existan sus endpoints) -----
      {
        path: 'hotspots',
        canActivate: [permisoGuard(PERMISOS.analisisVer)],
        loadComponent: () =>
          import('./features/hotspots/hotspots.component').then((m) => m.HotspotsComponent),
      },
      {
        path: 'riesgo',
        canActivate: [permisoGuard(PERMISOS.analisisVer)],
        loadComponent: () =>
          import('./features/riesgo/riesgo.component').then((m) => m.RiesgoComponent),
      },
      {
        path: 'simulador',
        canActivate: [permisoGuard(PERMISOS.analisisVer)],
        loadComponent: () =>
          import('./features/simulador/simulador.component').then((m) => m.SimuladorComponent),
      },
      {
        // cuentas (/users) y configuración del ISS (/config)
        path: 'usuarios',
        canActivate: [permisoGuard(PERMISOS.usuariosAdministrar)],
        loadComponent: () =>
          import('./features/usuarios-api/usuarios-api.component').then((m) => m.UsuariosApiComponent),
      },

      // Cualquier otra dirección: página 404 dentro del layout (el menú sigue disponible).
      // Si no hay sesión, authGuard manda primero al login.
      {
        path: '**',
        loadComponent: () =>
          import('./features/no-encontrada/no-encontrada.component').then((m) => m.NoEncontradaComponent),
      },
    ],
  },
];
