/**
 * Los permisos que entrega el servidor al iniciar sesión (cada uno activa una pantalla o una acción). El frontend no
 * conoce los roles: solo pregunta si la cuenta tiene un permiso. Qué roles lo tienen y cuáles existen lo decide el
 * servidor (AccessPolicy), así que agregar o cambiar un rol no toca esta aplicación.
 * Los códigos son los de enums.Permission del backend.
 */
export const PERMISOS = {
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

/** Adónde llega la persona al iniciar sesión: al dashboard si lo tiene, y si no a la vista pública. */
export function rutaInicial(permisos: readonly string[] | undefined): string {
  return permisos?.includes(PERMISOS.dashboardVer) ? '/dashboard' : '/publico';
}
