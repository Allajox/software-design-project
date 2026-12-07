import { Injectable, computed, inject } from '@angular/core';
import { PERMISOS } from '../core/config/permisos.config';
import { AuthService } from '../core/services/auth.service';
import { MENU } from './menu.config';
import { SeccionMenu, UbicacionActual } from './menu.models';

/**
 * Decide qué ve cada cuenta en el menú, según sus permisos. No sabe nada de la vista (HTML/CSS):
 * solo entrega datos, igual que AuthService.
 */
@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly auth = inject(AuthService);

  /** Secciones con solo los ítems permitidos para la cuenta actual (las vacías se omiten). */
  readonly secciones = computed<SeccionMenu[]>(() => {
    if (!this.auth.usuario()) return [];

    return MENU
      .map((seccion) => ({ ...seccion, items: seccion.items.filter((i) => this.auth.tiene(i.permiso)) }))
      .filter((seccion) => seccion.items.length > 0);
  });

  /** La pantalla a la que se entra al abrir el menú: el dashboard si la cuenta lo tiene, y si no la primera opción que puede abrir. */
  rutaDeEntrada(): string | null {
    const items = this.secciones().flatMap((s) => s.items);
    const dashboard = items.find((i) => i.permiso === PERMISOS.dashboardVer);
    const ruta = (dashboard ?? items[0])?.ruta;
    return ruta ? '/' + ruta : null;
  }

  /** Devuelve sección y nombre de la pantalla que corresponde a una URL (para las migas). */
  ubicacion(url: string): UbicacionActual | null {
    const ruta = url.split(/[?#]/)[0].replace(/^\//, '');

    for (const seccion of MENU) {
      for (const item of seccion.items) {
        if (ruta === item.ruta || ruta.startsWith(item.ruta + '/')) {
          return { seccion: seccion.titulo, etiqueta: item.etiqueta, demo: item.demo === true };
        }
      }
    }
    return null;
  }
}
