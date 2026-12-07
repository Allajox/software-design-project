package controller;

import enums.Permission;
import java.util.List;
import model.AccessPolicy.RoleInfo;
import model.dto.UserRequest;
import model.dto.UserStatusRequest;
import model.dto.UserView;
import model.facades.UserFacade;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Gestión de usuarios (HU 29), exige el permiso usuarios.administrar. Solo recibe, delega en UserFacade y responde; las
 * reglas están en UserManager, detrás de la fachada. El rol viaja como un identificador opaco que el cliente obtiene de
 * GET /api/users/roles. No hay DELETE: las cuentas se desactivan, porque cargas, consultas e historial las referencian.
 */
@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasAuthority('" + Permission.Codes.USUARIOS_ADMINISTRAR + "')")
public class UserController {

    private final UserFacade usuarios;
    private final CurrentUser actual;

    public UserController(UserFacade usuarios, CurrentUser actual) {
        this.usuarios = usuarios;
        this.actual = actual;
    }

    /** Los roles que se pueden asignar (identificador, nombre, descripción y cuál se propone por defecto). */
    @GetMapping("/roles")
    public List<RoleInfo> roles() {
        return usuarios.roles();
    }

    /** Todas las cuentas, activas o no, por nombre. */
    @GetMapping
    public List<UserView> listar() {
        return usuarios.listarCuentas();
    }

    /** Crea una cuenta activa. 400 si un dato no es válido; 409 si el correo ya existe. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserView crear(@RequestBody UserRequest cuerpo) {
        return usuarios.crearCuenta(cuerpo);
    }

    /** Edita nombre, correo y rol; la contraseña solo si viene (vacía = dejar la actual). */
    @PutMapping("/{id}")
    public UserView actualizar(@PathVariable("id") long id, @RequestBody UserRequest cuerpo) {
        return usuarios.actualizarCuenta(id, cuerpo, actual.get().id());
    }

    /** Activa (true) o desactiva (false) la cuenta. Desactivar cierra sus sesiones. */
    @PutMapping("/{id}/active")
    public UserView cambiarEstado(@PathVariable("id") long id, @RequestBody UserStatusRequest cuerpo) {
        return usuarios.cambiarEstado(id, cuerpo, actual.get().id());
    }
}
