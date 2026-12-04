package model.dto;

/**
 * Cuerpo de POST /api/users (crear) y PUT /api/users/{id} (editar). El rol va como el identificador que ofrece
 * GET /api/users/roles. Al editar, una contraseña vacía o ausente significa
 * "dejar la actual". El toString omite la contraseña por si algún día se imprime la petición.
 */
public record UserRequest(String nombre, String correo, String rol, String contrasena) {

    @Override
    public String toString() {
        return "UserRequest[]";
    }
}
