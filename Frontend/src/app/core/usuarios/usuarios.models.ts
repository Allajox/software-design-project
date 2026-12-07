/**
 * Una cuenta tal como la entrega el servidor (nunca trae contraseña ni hash). `rol` es un identificador opaco: la
 * aplicación no sabe qué roles existen ni qué permite cada uno, solo lo muestra (`rolNombre`) y lo devuelve al servidor
 * al crear o editar una cuenta. La lista de roles disponibles la entrega GET /api/users/roles.
 */
export interface CuentaPublica {
  id: number;
  nombre: string;
  correo: string;
  rol: string;
  rolNombre: string;
  activo: boolean;
  /** Fecha ISO */
  creadoEn: string;
}

/** Un rol que se puede asignar, tal como lo ofrece el servidor */
export interface RolOpcion {
  id: string;
  nombre: string;
  /** Qué puede hacer quien tenga este rol, en una frase */
  descripcion: string;
  /** El servidor propone este rol al crear una cuenta nueva (el de menos permisos) */
  porDefecto: boolean;
}

/** Datos del formulario de crear / editar */
export interface DatosFormularioUsuario {
  nombre: string;
  correo: string;
  /** Identificador del rol elegido (uno de `RolOpcion.id`) */
  rol: string;
  /** Al crear es obligatoria; al editar, vacía significa «no cambiarla» */
  contrasena: string;
}

export type CampoFormularioUsuario = 'nombre' | 'correo' | 'rol' | 'contrasena';
export type ErroresFormularioUsuario = Partial<Record<CampoFormularioUsuario, string>>;

export type FiltroEstado = 'todos' | 'activos' | 'desactivados';

export interface FiltroCuentas {
  texto: string;
  /** Identificador del rol; vacío = todos */
  rol: string;
  estado: FiltroEstado;
}
