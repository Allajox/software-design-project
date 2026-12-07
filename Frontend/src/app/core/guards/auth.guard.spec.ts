import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { PERMISOS, rutaInicial } from '../config/permisos.config';
import { AuthService } from '../services/auth.service';
import { AvisosService } from '../services/avisos.service';
import { authGuard, guestGuard, permisoGuard } from './auth.guard';

describe('Rutas por permiso', () => {
  let auth: AuthService;
  const ejecutar = (guard: ReturnType<typeof permisoGuard> | typeof authGuard | typeof guestGuard, url = '/usuarios') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as boolean | UrlTree;
  const comoUrl = (r: boolean | UrlTree) => (r instanceof UrlTree ? r.toString() : r);
  /** Simula una sesión abierta, con los permisos que entregó el servidor, sin pasar por él */
  const conSesion = (permisos: string[]) =>
    localStorage.setItem('sivcr_session', JSON.stringify({
      token: 't', usuario: { id: 1, nombre: 'X', correo: 'x@sivcr.go.cr', rolNombre: 'Cuenta de prueba', permisos },
    }));
  const arrancar = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    auth = TestBed.inject(AuthService);
  };
  const PUBLICA = [PERMISOS.publicoVer];
  const ANALISIS = [PERMISOS.menuVer, PERMISOS.publicoVer, PERMISOS.dashboardVer];
  const SOLO_MENU = [PERMISOS.menuVer];
  const TODO = Object.values(PERMISOS);

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  describe('rutaInicial', () => {
    it('con menú y dashboard empieza en el dashboard; con menú solo, en la raíz; sin menú, en la vista pública', () => {
      expect(rutaInicial(TODO)).toBe('/dashboard');
      expect(rutaInicial(ANALISIS)).toBe('/dashboard');
      expect(rutaInicial(SOLO_MENU)).toBe('/');
      expect(rutaInicial(PUBLICA)).toBe('/publico');
      // el dashboard sin acceso al menú no se puede abrir (vive dentro del menú): queda la vista pública
      expect(rutaInicial([PERMISOS.publicoVer, PERMISOS.dashboardVer])).toBe('/publico');
      expect(rutaInicial([])).toBe('/publico');
      expect(rutaInicial(undefined)).toBe('/publico');
    });
  });

  describe('authGuard', () => {
    it('sin sesión manda al login y recuerda a dónde iba', () => {
      arrancar();
      expect(comoUrl(ejecutar(authGuard, '/usuarios'))).toBe('/login?returnUrl=%2Fusuarios');
    });

    it('con sesión deja pasar', () => {
      conSesion(TODO);
      arrancar();
      expect(ejecutar(authGuard)).toBe(true);
    });
  });

  describe('guestGuard (el login)', () => {
    it('sin sesión deja ver el login', () => {
      arrancar();
      expect(ejecutar(guestGuard, '/login')).toBe(true);
    });

    it('con sesión lleva a la pantalla inicial que le corresponde por sus permisos', () => {
      conSesion(ANALISIS);
      arrancar();
      expect(comoUrl(ejecutar(guestGuard, '/login'))).toBe('/dashboard');

      conSesion(SOLO_MENU);
      arrancar();
      expect(comoUrl(ejecutar(guestGuard, '/login'))).toBe('/');

      conSesion(PUBLICA);
      arrancar();
      expect(comoUrl(ejecutar(guestGuard, '/login'))).toBe('/publico');
    });
  });

  describe('permisoGuard', () => {
    it('deja pasar a quien tiene el permiso', () => {
      conSesion(TODO);
      arrancar();
      expect(ejecutar(permisoGuard(PERMISOS.usuariosAdministrar))).toBe(true);
    });

    it('quien no lo tiene vuelve a su pantalla inicial y se le avisa', () => {
      conSesion(ANALISIS);
      arrancar();
      const avisos = TestBed.inject(AvisosService);
      const info = vi.spyOn(avisos, 'info');
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.usuariosAdministrar)))).toBe('/dashboard');
      expect(info).toHaveBeenCalledTimes(1);

      conSesion(PUBLICA);
      arrancar();
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.dashboardVer)))).toBe('/publico');
    });

    it('el permiso de menú es el de entrada al layout: sin él no se pasa, con él solo se entra al menú', () => {
      conSesion(PUBLICA);
      arrancar();
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.menuVer)))).toBe('/publico');

      conSesion(SOLO_MENU);
      arrancar();
      expect(ejecutar(permisoGuard(PERMISOS.menuVer))).toBe(true);
      // con menu.ver y nada más, ninguna pantalla se abre: cada una pide su propio permiso
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.dashboardVer)))).toBe('/');
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.usuariosAdministrar)))).toBe('/');
    });

    it('no importa cómo se llame el rol de la cuenta: solo cuentan los permisos', () => {
      localStorage.setItem('sivcr_session', JSON.stringify({
        token: 't', usuario: { id: 1, nombre: 'X', correo: 'x@sivcr.go.cr', rolNombre: 'Administrador', permisos: PUBLICA },
      }));
      arrancar();
      expect(comoUrl(ejecutar(permisoGuard(PERMISOS.usuariosAdministrar)))).toBe('/publico');
    });
  });
});
