import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AvisosService } from '../services/avisos.service';
import { Permiso, rutaInicial } from '../config/permisos.config';

/** Solo deja pasar a usuarios con sesión; si no, los manda a /login */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.estaAutenticado()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Si ya hay sesión, no tiene sentido ver el login */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.estaAutenticado() ? router.createUrlTree([rutaInicial(auth.usuario()?.permisos)]) : true;
};

/**
 * Fábrica: restringe una ruta a quien tenga un permiso (RF-9). Si no lo tiene, devuelve a su pantalla inicial (el
 * dashboard, o la vista pública si no tiene dashboard) y lo avisa: un rebote en silencio parece un error.
 * OJO: esto es comodidad de uso, no seguridad. La seguridad real es que el servidor revise el permiso en cada petición.
 */
export const permisoGuard = (permiso: Permiso): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const avisos = inject(AvisosService);

  if (auth.tiene(permiso)) return true;
  avisos.info('Su cuenta no tiene acceso a esa pantalla.');
  return router.createUrlTree([rutaInicial(auth.usuario()?.permisos)]);
};
