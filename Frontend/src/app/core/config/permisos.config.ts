/**
 * Los permisos que entrega el servidor al iniciar sesión (cada uno activa una pantalla o una acción). El frontend no
 * conoce los roles: solo pregunta si la cuenta tiene un permiso. Qué roles lo tienen y cuáles existen lo decide el
 * servidor (AccessPolicy), así que agregar o cambiar un rol no toca esta aplicación.
 * Los códigos son los de enums.Permission del backend.
 */
export const PERMISOS = {
  menuVer: 'menu.ver',
  publicoVer: 'publico.ver',
  dashboardVer: 'dashboard.ver',
  registrosVer: 'registros.ver',
  consultasUsar: 'consultas.usar',
  analisisVer: 'analisis.ver',
  ingestaCargar: 'ingesta.cargar',
  configVer: 'config.ver',
  configEditar: 'config.editar',
  usuariosAdministrar: 'usuarios.administrar',
} as const;

export type Permiso = (typeof PERMISOS)[keyof typeof PERMISOS];

/**
 * Adónde llega la persona al iniciar sesión. Con acceso al menú general (menu.ver) entra al dashboard si lo tiene y, si
 * no, a la raíz, de donde el layout la lleva a la primera opción que pueda abrir (o a un aviso si el menú le queda
 * vacío). Sin acceso al menú solo le queda la vista pública, que no está dentro del layout.
 * menu.ver no abre ninguna pantalla por sí solo: cada opción del menú exige su propio permiso.
 */
export function rutaInicial(permisos: readonly string[] | undefined): string {
  if (!permisos?.includes(PERMISOS.menuVer)) return '/publico';
  return permisos.includes(PERMISOS.dashboardVer) ? '/dashboard' : '/';
}
