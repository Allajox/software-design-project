import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { Permiso } from '../config/permisos.config';
import { LoginRequest, LoginResponse } from '../models/auth.models';

const STORAGE_KEY = 'sivcr_session';

/**
 * El servidor respondió el login sin la lista de permisos: es una versión anterior del backend (hay que reconstruirlo y
 * reiniciarlo). Se rechaza el login en vez de abrir una sesión en la que ninguna pantalla se podría usar.
 */
export class ServidorSinPermisosError extends Error {
  constructor() {
    super('El servidor no entregó los permisos de la cuenta.');
    this.name = 'ServidorSinPermisosError';
  }
}

/**
 * La sesión de la persona. Todo lo que sabe de ella lo entrega el servidor al iniciar sesión (POST /api/auth/login): quién
 * es y qué permisos tiene. La aplicación nunca decide por el rol de la cuenta, solo pregunta `tiene(permiso)`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _sesion = signal<LoginResponse | null>(this.cargarSesion());

  readonly usuario = computed(() => this._sesion()?.usuario ?? null);
  readonly token = computed(() => this._sesion()?.token ?? null);
  readonly estaAutenticado = computed(() => this._sesion() !== null);

  login(credenciales: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${API_CONFIG.baseUrl}/auth/login`, credenciales)
      .pipe(
        map((respuesta) => {
          if (!Array.isArray(respuesta?.usuario?.permisos)) throw new ServidorSinPermisosError();
          return respuesta;
        }),
        tap((respuesta) => this.guardarSesion(respuesta)),
      );
  }

  /**
   * Cierra la sesión en este navegador y también en el servidor (POST /auth/logout invalida el token: si alguien lo
   * hubiera copiado, deja de servir). Ese aviso no es esencial: si falla, igual se sale. Cuando el cierre lo provoca el
   * propio servidor (401, el token ya no vale) no hay nada que avisarle: `avisarAlServidor = false`.
   */
  logout(avisarAlServidor = true): void {
    if (avisarAlServidor && this._sesion()) {
      // se suscribe ANTES de borrar la sesión: el interceptor toma el token en ese momento
      this.http.post<void>(`${API_CONFIG.baseUrl}/auth/logout`, null).subscribe({ error: () => undefined });
    }
    localStorage.removeItem(STORAGE_KEY);
    this._sesion.set(null);
  }

  /**
   * Si la persona edita su propia cuenta (nombre o correo), la sesión guardada debe reflejarlo. No cambia el token ni
   * los permisos: esos los fija el servidor al iniciar sesión.
   */
  actualizarIdentidad(datos: { id: number; nombre: string; correo: string }): void {
    const sesion = this._sesion();
    if (sesion && sesion.usuario.id === datos.id) {
      this.guardarSesion({ ...sesion, usuario: { ...sesion.usuario, nombre: datos.nombre, correo: datos.correo } });
    }
  }

  /** ¿La cuenta tiene este permiso? */
  tiene(permiso: Permiso): boolean {
    return this.usuario()?.permisos.includes(permiso) ?? false;
  }

  // ---------- privados ----------

  private guardarSesion(sesion: LoginResponse): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
    this._sesion.set(sesion);
  }

  /** Una sesión guardada con otra forma (de una versión anterior) no sirve: se descarta y la persona vuelve a entrar. */
  private cargarSesion(): LoginResponse | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const sesion = JSON.parse(raw) as LoginResponse;
      if (typeof sesion?.token === 'string' && Array.isArray(sesion.usuario?.permisos)) return sesion;
      localStorage.removeItem(STORAGE_KEY);
      return null;
    } catch {
      return null;
    }
  }
}
