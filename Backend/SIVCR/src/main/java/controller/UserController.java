package controller;

import enums.Permission;
import enums.UserRole;
import java.util.List;
import model.AccessPolicy;
import model.AccessPolicy.RoleInfo;
import model.SivcrException;
import model.SivcrException.Tipo;
import model.UserAccount;
import model.dto.UserRequest;
import model.dto.UserStatusRequest;
import model.dto.UserView;
import model.managers.UserManager;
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
 * Gestión de usuarios (HU 29), exige el permiso usuarios.administrar. Solo recibe, delega en UserManager y responde; las reglas están en el
 * manager. El rol viaja como un identificador opaco que el cliente obtiene de GET /api/users/roles. No hay DELETE: las cuentas se desactivan, porque cargas, consultas e historial las referencian.
 */
@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasAuthority('" + Permission.Codes.USUARIOS_ADMINISTRAR + "')")
public class UserController {

    private final UserManager usuarios;
    private final CurrentUser actual;

    public UserController(UserManager usuarios, CurrentUser actual) {
        this.usuarios = usuarios;
        this.actual = actual;
    }

    /** Los roles que se pueden asignar (identificador, nombre, descripción y cuál se propone por defecto). */
    @GetMapping("/roles")
    public List<RoleInfo> roles() {
        return AccessPolicy.roles();
    }

    /** Todas las cuentas, activas o no, por nombre. */
    @GetMapping
    public List<UserView> listar() {
        return usuarios.listar().stream().map(UserController::aVista).toList();
    }

    /** Crea una cuenta activa. 400 si un dato no es válido; 409 si el correo ya existe. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserView crear(@RequestBody UserRequest cuerpo) {
        return aVista(usuarios.crear(cuerpo.nombre(), cuerpo.correo(), rol(cuerpo.rol()), cuerpo.contrasena()));
    }

    /** Edita nombre, correo y rol; la contraseña solo si viene (vacía = dejar la actual). */
    @PutMapping("/{id}")
    public UserView actualizar(@PathVariable("id") long id, @RequestBody UserRequest cuerpo) {
        return aVista(usuarios.actualizar(id, cuerpo.nombre(), cuerpo.correo(), rol(cuerpo.rol()),
            cuerpo.contrasena(), actual.get().id()));
    }

    /** Activa (true) o desactiva (false) la cuenta. Desactivar cierra sus sesiones. */
    @PutMapping("/{id}/active")
    public UserView cambiarEstado(@PathVariable("id") long id, @RequestBody UserStatusRequest cuerpo) {
        if (cuerpo == null || cuerpo.activo() == null) {
            throw new SivcrException(Tipo.SOLICITUD_INVALIDA, "Falta el campo activo (true o false).");
        }
        return aVista(usuarios.cambiarEstado(id, cuerpo.activo(), actual.get().id()));
    }

    /** Del identificador que manda el cliente al rol del sistema. */
    static UserRole rol(String delCliente) {
        return AccessPolicy.rolDeId(delCliente).orElseThrow(() -> new SivcrException(Tipo.SOLICITUD_INVALIDA,
            "Rol no válido. Elija uno de la lista de roles."));
    }

    private static UserView aVista(UserAccount cuenta) {
        return new UserView(cuenta.id(), cuenta.nombre(), cuenta.correo(), AccessPolicy.idDe(cuenta.rol()),
            AccessPolicy.nombreDe(cuenta.rol()), cuenta.activo(), cuenta.creadoEn().toString());
    }
}
