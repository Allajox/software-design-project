package model.dto;

import java.util.List;

/**
 * Respuesta del login: {token, usuario: {id, nombre, correo, rolNombre, permisos}}. El cliente no recibe el rol como
 * dato con el que decidir nada: rolNombre es solo un texto para mostrar y permisos es la lista de códigos (ver
 * enums.Permission) que activan las pantallas y acciones de esa cuenta.
 */
public record AuthResponse(String token, Usuario usuario) {

    public record Usuario(long id, String nombre, String correo, String rolNombre, List<String> permisos) {
    }
}
