import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { PERMISOS } from '../config/permisos.config';
import { LoginResponse } from '../models/auth.models';
import { AuthService, ServidorSinPermisosError } from './auth.service';

const sesion = (permisos: string[] = [PERMISOS.publicoVer, PERMISOS.dashboardVer], id = 1): LoginResponse => ({
  token: 'token-de-prueba-' + id,
  usuario: { id, nombre: 'Ana Admin', correo: 'ana@sivcr.go.cr', rolNombre: 'Cuenta de prueba', permisos },
});

describe('AuthService', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  const login = async (s = sesion()) => {
    const promesa = firstValueFrom(auth.login({ correo: s.usuario.correo, contrasena: 'Clave1234' }));
    http.expectOne(`${API_CONFIG.baseUrl}/auth/login`).flush(s);
    await promesa;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('el login hace POST /auth/login con correo y contraseña y guarda el token y el usuario que devuelve el servidor', async () => {
    const promesa = firstValueFrom(auth.login({ correo: 'ana@sivcr.go.cr', contrasena: 'Clave1234' }));
    const r = http.expectOne(`${API_CONFIG.baseUrl}/auth/login`);
    expect(r.request.method).toBe('POST');
    expect(r.request.body).toEqual({ correo: 'ana@sivcr.go.cr', contrasena: 'Clave1234' });
    r.flush(sesion([PERMISOS.publicoVer, PERMISOS.dashboardVer], 2));
    await promesa;

    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.token()).toBe('token-de-prueba-2');
    expect(auth.usuario()?.rolNombre).toBe('Cuenta de prueba');
  });

  it('solo se puede preguntar por permisos: tiene los que entregó el servidor y ningún otro', async () => {
    await login(sesion([PERMISOS.publicoVer, PERMISOS.dashboardVer]));
    expect(auth.tiene(PERMISOS.dashboardVer)).toBe(true);
    expect(auth.tiene(PERMISOS.usuariosAdministrar)).toBe(false);
  });

  it('sin sesión no tiene ningún permiso', () => {
    expect(auth.tiene(PERMISOS.publicoVer)).toBe(false);
  });

  it('nunca guarda la contraseña: solo el token y el usuario', async () => {
    await login();
    const guardado = localStorage.getItem('sivcr_session') ?? '';
    expect(guardado).toContain('token-de-prueba-1');
    expect(guardado).not.toContain('Clave1234');
  });

  it('un servidor que responde sin la lista de permisos (versión anterior) no abre sesión', async () => {
    const promesa = firstValueFrom(auth.login({ correo: 'ana@sivcr.go.cr', contrasena: 'Clave1234' })).catch((e) => e);
    http.expectOne(`${API_CONFIG.baseUrl}/auth/login`).flush({
      token: 't', usuario: { id: 1, nombre: 'Ana', correo: 'ana@sivcr.go.cr', rol: 'ADMIN' },
    });
    expect(await promesa).toBeInstanceOf(ServidorSinPermisosError);
    expect(auth.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('sivcr_session')).toBeNull();
  });

  it('un login rechazado no abre sesión', async () => {
    const promesa = firstValueFrom(auth.login({ correo: 'ana@sivcr.go.cr', contrasena: 'mala' })).catch((e) => e);
    http.expectOne(`${API_CONFIG.baseUrl}/auth/login`).flush({ mensaje: 'Correo o contraseña incorrectos.' }, { status: 401, statusText: 'Unauthorized' });
    expect((await promesa).status).toBe(401);
    expect(auth.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('sivcr_session')).toBeNull();
  });

  it('cerrar sesión avisa al servidor (POST /auth/logout) para invalidar el token y limpia la sesión local', async () => {
    await login();
    auth.logout();
    const r = http.expectOne(`${API_CONFIG.baseUrl}/auth/logout`);
    expect(r.request.method).toBe('POST');
    r.flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.estaAutenticado()).toBe(false);
    expect(auth.token()).toBeNull();
    expect(localStorage.getItem('sivcr_session')).toBeNull();
  });

  it('si el aviso al servidor falla, igual se sale', async () => {
    await login();
    auth.logout();
    http.expectOne(`${API_CONFIG.baseUrl}/auth/logout`).error(new ProgressEvent('error'), { status: 0 });
    expect(auth.estaAutenticado()).toBe(false);
  });

  it('cuando el cierre lo provoca el servidor (401), no se le avisa de nuevo', async () => {
    await login();
    auth.logout(false);
    http.expectNone(`${API_CONFIG.baseUrl}/auth/logout`);
    expect(auth.estaAutenticado()).toBe(false);
  });

  it('sin sesión, cerrar sesión no llama al servidor', () => {
    auth.logout();
    http.expectNone(`${API_CONFIG.baseUrl}/auth/logout`);
  });

  it('al editar la propia cuenta, la sesión muestra el nombre y el correo nuevos (y conserva token y permisos)', async () => {
    await login();
    auth.actualizarIdentidad({ id: 1, nombre: 'Ana Gómez', correo: 'ana.gomez@sivcr.go.cr' });
    expect(auth.usuario()?.nombre).toBe('Ana Gómez');
    expect(auth.usuario()?.correo).toBe('ana.gomez@sivcr.go.cr');
    expect(auth.token()).toBe('token-de-prueba-1');
    expect(auth.tiene(PERMISOS.dashboardVer)).toBe(true);
    expect(JSON.parse(localStorage.getItem('sivcr_session')!).usuario.nombre).toBe('Ana Gómez');
  });

  it('editar la cuenta de otra persona no toca la sesión', async () => {
    await login();
    auth.actualizarIdentidad({ id: 7, nombre: 'Otra Persona', correo: 'otra@sivcr.go.cr' });
    expect(auth.usuario()?.nombre).toBe('Ana Admin');
  });

  it('una sesión guardada de antes se recupera al arrancar', () => {
    localStorage.setItem('sivcr_session', JSON.stringify(sesion([PERMISOS.publicoVer], 3)));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const otro = TestBed.inject(AuthService);
    expect(otro.usuario()?.rolNombre).toBe('Cuenta de prueba');
    expect(otro.token()).toBe('token-de-prueba-3');
    expect(otro.tiene(PERMISOS.publicoVer)).toBe(true);
  });

  it('una sesión guardada con la forma de una versión anterior (con rol y sin permisos) se descarta', () => {
    localStorage.setItem('sivcr_session', JSON.stringify({
      token: 'viejo', usuario: { id: 1, nombre: 'Ana', correo: 'ana@sivcr.go.cr', rol: 'ADMIN' },
    }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const otro = TestBed.inject(AuthService);
    expect(otro.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('sivcr_session')).toBeNull();
  });
});
