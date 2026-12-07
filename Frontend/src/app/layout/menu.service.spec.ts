import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { PERMISOS } from '../core/config/permisos.config';
import { AuthService } from '../core/services/auth.service';
import { MenuService } from './menu.service';

describe('MenuService (el menú sale de los permisos)', () => {
  const conSesion = (permisos: string[]) => {
    localStorage.setItem('sivcr_session', JSON.stringify({
      token: 't', usuario: { id: 1, nombre: 'X', correo: 'x@sivcr.go.cr', rolNombre: 'Cuenta de prueba', permisos },
    }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    return TestBed.inject(MenuService);
  };
  const etiquetas = (m: MenuService) => m.secciones().flatMap((s) => s.items.map((i) => i.etiqueta));

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('quien tiene todos los permisos ve todas las opciones', () => {
    const menu = conSesion(Object.values(PERMISOS));
    expect(etiquetas(menu)).toEqual([
      'Dashboard', 'Explorador de registros', 'Historial de consultas', 'Carga de datos',
      'Hotspots de riesgo', 'Predicción de riesgo', 'Simulación de escenarios', 'Usuarios y Configuración',
    ]);
    expect(menu.rutaDeEntrada()).toBe('/dashboard');
  });

  it('con acceso al menú pero sin ningún otro permiso, el menú queda vacío', () => {
    const menu = conSesion([PERMISOS.menuVer]);
    expect(menu.secciones()).toEqual([]);
    expect(menu.rutaDeEntrada()).toBeNull();
  });

  it('cada opción sale solo con su propio permiso; menu.ver no abre ninguna', () => {
    const menu = conSesion([PERMISOS.menuVer, PERMISOS.registrosVer]);
    expect(etiquetas(menu)).toEqual(['Explorador de registros']);
    expect(menu.rutaDeEntrada()).toBe('/registros');
  });

  it('sin el permiso de una pantalla no aparece, aunque la cuenta tenga las demás', () => {
    const menu = conSesion(Object.values(PERMISOS).filter((p) => p !== PERMISOS.usuariosAdministrar));
    expect(etiquetas(menu)).not.toContain('Usuarios y Configuración');
    expect(etiquetas(menu)).toContain('Carga de datos');
  });

  it('sin sesión no hay menú', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    expect(TestBed.inject(MenuService).secciones()).toEqual([]);
    expect(TestBed.inject(AuthService).estaAutenticado()).toBe(false);
  });
});
