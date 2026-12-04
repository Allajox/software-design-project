import {
  CuentaPublica, DatosFormularioUsuario, ErroresFormularioUsuario, FiltroCuentas, RolOpcion,
} from './usuarios.models';

/*
 * Ayudas de la gestión de cuentas (RF-9), SIN Angular ni navegador: validar lo escrito antes de viajar, filtrar y
 * resumir. Las reglas de negocio (último administrador, quién puede cambiar qué rol, política de contraseñas) las aplica
 * el servidor, que es quien conoce los roles; aquí solo se ahorra el viaje cuando el dato es evidentemente inválido.
 */

export const LARGO_MIN_NOMBRE = 3;
export const LARGO_MAX_NOMBRE = 60;
export const LARGO_MAX_CORREO = 100;
export const LARGO_MIN_CLAVE = 8;
export const LARGO_MAX_CLAVE = 64;

// ---------- Normalizar ----------

/** Sin caracteres de control, espacios dobles ni espacios en los bordes */
export const normalizarNombre = (n: string): string =>
  n.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();

export const normalizarCorreo = (c: string): string => c.trim().toLowerCase();

// ---------- Validar ----------

export function validarNombre(nombre: string): string | null {
  const n = normalizarNombre(nombre);
  if (!n) return 'El nombre es obligatorio.';
  if (n.length < LARGO_MIN_NOMBRE) return `El nombre debe tener al menos ${LARGO_MIN_NOMBRE} caracteres.`;
  if (n.length > LARGO_MAX_NOMBRE) return `El nombre no puede pasar de ${LARGO_MAX_NOMBRE} caracteres.`;
  if (!/\p{L}/u.test(n)) return 'El nombre debe incluir letras.';
  return null;
}

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `idExcluido`: la cuenta que se está editando, para que su propio correo no cuente como repetido */
export function validarCorreo(correo: string, cuentas: readonly Pick<CuentaPublica, 'id' | 'correo'>[], idExcluido?: number): string | null {
  const c = normalizarCorreo(correo);
  if (!c) return 'El correo es obligatorio.';
  if (c.length > LARGO_MAX_CORREO) return `El correo no puede pasar de ${LARGO_MAX_CORREO} caracteres.`;
  if (!FORMATO_CORREO.test(c)) return 'Escriba un correo válido, como nombre@institucion.go.cr.';
  if (cuentas.some((x) => x.id !== idExcluido && normalizarCorreo(x.correo) === c)) {
    return 'Ya existe una cuenta con ese correo.';
  }
  return null;
}

export interface RequisitoClave {
  id: 'largo' | 'mayuscula' | 'minuscula' | 'numero';
  texto: string;
  cumple: boolean;
}

/** La lista de condiciones que se muestra mientras se escribe la contraseña */
export function requisitosContrasena(clave: string): RequisitoClave[] {
  return [
    { id: 'largo', texto: `Al menos ${LARGO_MIN_CLAVE} caracteres`, cumple: clave.length >= LARGO_MIN_CLAVE },
    { id: 'mayuscula', texto: 'Una letra mayúscula', cumple: /\p{Lu}/u.test(clave) },
    { id: 'minuscula', texto: 'Una letra minúscula', cumple: /\p{Ll}/u.test(clave) },
    { id: 'numero', texto: 'Un número', cumple: /\d/.test(clave) },
  ];
}

export function validarContrasena(clave: string): string | null {
  if (!clave) return 'La contraseña es obligatoria.';
  if (clave.length > LARGO_MAX_CLAVE) return `La contraseña no puede pasar de ${LARGO_MAX_CLAVE} caracteres.`;
  if (requisitosContrasena(clave).some((r) => !r.cumple)) {
    return `Use al menos ${LARGO_MIN_CLAVE} caracteres, con mayúscula, minúscula y número.`;
  }
  return null;
}

export interface ContextoFormulario {
  cuentas: readonly Pick<CuentaPublica, 'id' | 'correo'>[];
  /** Cuenta que se edita; indefinido al crear */
  idEditando?: number;
}

/** Valida todo el formulario. Al editar, la contraseña vacía es válida (significa «dejar la actual»). */
export function validarFormulario(datos: DatosFormularioUsuario, ctx: ContextoFormulario): ErroresFormularioUsuario {
  const errores: ErroresFormularioUsuario = {};
  const nombre = validarNombre(datos.nombre);
  if (nombre) errores.nombre = nombre;
  const correo = validarCorreo(datos.correo, ctx.cuentas, ctx.idEditando);
  if (correo) errores.correo = correo;
  if (!datos.rol) errores.rol = 'Elija un rol.';
  const editando = ctx.idEditando !== undefined;
  if (!(editando && datos.contrasena === '')) {
    const clave = validarContrasena(datos.contrasena);
    if (clave) errores.contrasena = clave;
  }
  return errores;
}

export const hayErrores = (e: ErroresFormularioUsuario): boolean => Object.keys(e).length > 0;

// ---------- Contraseña temporal ----------

const MAYUSCULAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O (se confunden con 1 y 0)
const MINUSCULAS = 'abcdefghijkmnopqrstuvwxyz'; // sin l
const NUMEROS = '23456789'; // sin 0 ni 1

/**
 * Contraseña temporal fácil de dictar y que cumple la política. `azar(n)` entrega un entero en
 * [0, n): se inyecta para poder probarla; en la pantalla se usa un generador criptográfico.
 */
export function generarContrasena(azar: (max: number) => number, largo = 12): string {
  const todas = MAYUSCULAS + MINUSCULAS + NUMEROS;
  const elegir = (conjunto: string) => conjunto[azar(conjunto.length)];
  const caracteres = [elegir(MAYUSCULAS), elegir(MINUSCULAS), elegir(NUMEROS)];
  while (caracteres.length < Math.max(largo, LARGO_MIN_CLAVE)) caracteres.push(elegir(todas));
  for (let i = caracteres.length - 1; i > 0; i--) { // mezcla Fisher-Yates
    const j = azar(i + 1);
    [caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]];
  }
  return caracteres.join('');
}

// ---------- Buscar, ordenar, resumir ----------

/** Minúsculas y sin tildes: «jose» encuentra «José» */
const plano = (t: string): string => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const FILTRO_CUENTAS_VACIO: FiltroCuentas = { texto: '', rol: '', estado: 'todos' };

export function filtrarCuentas<T extends CuentaPublica>(cuentas: readonly T[], f: FiltroCuentas): T[] {
  const buscado = plano(f.texto.trim());
  return cuentas.filter((c) => {
    if (f.rol && c.rol !== f.rol) return false;
    if (f.estado === 'activos' && !c.activo) return false;
    if (f.estado === 'desactivados' && c.activo) return false;
    return !buscado || plano(c.nombre).includes(buscado) || plano(c.correo).includes(buscado);
  });
}

export const ordenarCuentas = <T extends Pick<CuentaPublica, 'nombre'>>(cuentas: readonly T[]): T[] =>
  [...cuentas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

export interface ResumenCuentas {
  total: number;
  activas: number;
  desactivadas: number;
  /** Cuentas ACTIVAS de cada rol, en el orden en que el servidor ofrece los roles */
  activasPorRol: { id: string; nombre: string; activas: number }[];
}

export function resumirCuentas(cuentas: readonly Pick<CuentaPublica, 'rol' | 'activo'>[], roles: readonly RolOpcion[]): ResumenCuentas {
  const activas = cuentas.filter((c) => c.activo);
  return {
    total: cuentas.length,
    activas: activas.length,
    desactivadas: cuentas.length - activas.length,
    activasPorRol: roles.map((r) => ({ id: r.id, nombre: r.nombre, activas: activas.filter((c) => c.rol === r.id).length })),
  };
}

// ---------- Aleatorio ----------

/** Entero al azar en [0, max) con el generador criptográfico del navegador (sin sesgo) */
export function enteroAleatorio(max: number): number {
  const limite = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limite);
  return buffer[0] % max;
}
