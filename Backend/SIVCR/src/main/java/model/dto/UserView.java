package model.dto;

/**
 * Cuenta tal como sale por la API: nunca lleva el hash ni la contraseña. rol es el identificador opaco del rol (el
 * mismo que ofrece GET /api/users/roles) y rolNombre su nombre para mostrar; creadoEn va en ISO-8601. El sistema no
 * registra el último acceso, así que ese dato no existe aquí.
 */
public record UserView(long id, String nombre, String correo, String rol, String rolNombre, boolean activo,
                       String creadoEn) { }
