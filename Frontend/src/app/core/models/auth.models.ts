/**
 * La cuenta con sesión abierta, tal como la entrega POST /api/auth/login. No trae el rol como dato para decidir nada:
 * `rolNombre` es solo un texto para mostrar y `permisos` son los códigos que activan pantallas y acciones
 * (core/config/permisos.config.ts).
 */
export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rolNombre: string;
  permisos: string[];
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}
