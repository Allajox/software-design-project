package model.facades;

import enums.Permission;
import enums.UserRole;
import java.util.List;
import java.util.Optional;
import model.AccessPolicy;
import model.AccessPolicy.RoleInfo;
import model.SivcrException;
import model.SivcrException.Tipo;
import model.User;
import model.UserAccount;
import model.dto.AuthResponse;
import model.dto.UserRequest;
import model.dto.UserStatusRequest;
import model.dto.UserView;
import model.managers.AuthManager;
import model.managers.AuthManager.Sesion;
import model.managers.UserManager;

/**
 * Fachada (patrón Facade) del tema de usuarios: una sola puerta de entrada, con operaciones del tamaño de lo que pide
 * el cliente, a un subsistema que tiene varias piezas con sus propios detalles:
 *
 * <pre>
 *   Cliente (AuthController, UserController, filtro de seguridad)
 *        |
 *   UserFacade ---- AuthManager   sesiones y tokens (HU 31)
 *        |    \----- UserManager   cuentas y sus reglas (HU 29)
 *        |     \---- AccessPolicy  rol -> permisos y catálogo de roles
 * </pre>
 *
 * Qué hace: coordinar esas piezas y traducir entre lo que viaja por HTTP (DTO, identificador de rol opaco, códigos de
 * permiso) y lo que usa el modelo (UserAccount, UserRole). Qué NO hace: reglas de negocio. Último administrador, no
 * desactivarse a sí mismo, política de contraseña y cierre de sesiones siguen en UserManager/AuthManager, que no saben
 * que la fachada existe; así se pueden seguir probando por separado y quien necesite una operación más fina puede
 * seguir usándolos directamente.
 *
 * Sin dependencias del framework.
 */
public class UserFacade {

    /** Quién es el dueño de un token vigente y qué permisos tiene (para armar la autenticación de la petición). */
    public record Identidad(User usuario, List<String> permisos) {
    }

    private final AuthManager sesiones;
    private final UserManager cuentas;

    public UserFacade(AuthManager sesiones, UserManager cuentas) {
        this.sesiones = sesiones;
        this.cuentas = cuentas;
    }

    // ---------------------------------------------------------------------------------------------- sesión

    /** Inicia sesión y arma la respuesta del login: el token y la cuenta con su nombre de rol y sus permisos. */
    public AuthResponse iniciarSesion(String correo, String contrasena) {
        Sesion sesion = sesiones.login(correo, contrasena);
        User u = sesion.usuario();
        return new AuthResponse(sesion.token(), new AuthResponse.Usuario(u.id(), u.name(), u.email(),
                AccessPolicy.nombreDe(u.rol()), codigosDe(u.rol())));
    }

    /** Cierra la sesión del token (idempotente). */
    public void cerrarSesion(String token) {
        sesiones.logout(token);
    }

    /** La cuenta y los permisos de un token vigente; vacío si es falso, ya se cerró o venció. */
    public Optional<Identidad> identificar(String token) {
        return sesiones.usuarioDe(token).map(u -> new Identidad(u, codigosDe(u.rol())));
    }

    // ---------------------------------------------------------------------------------------------- cuentas

    /** Los roles que se pueden asignar (identificador, nombre, descripción y cuál se propone por defecto). */
    public List<RoleInfo> roles() {
        return AccessPolicy.roles();
    }

    /** Todas las cuentas, activas o no, por nombre. */
    public List<UserView> listarCuentas() {
        return cuentas.listar().stream().map(UserFacade::vista).toList();
    }

    /** Crea una cuenta activa. 400 si un dato no es válido; 409 si el correo ya existe. */
    public UserView crearCuenta(UserRequest peticion) {
        return vista(cuentas.crear(peticion.nombre(), peticion.correo(), rol(peticion.rol()), peticion.contrasena()));
    }

    /** Edita nombre, correo y rol; la contraseña solo si viene. {@code actorId} es quien hace el cambio. */
    public UserView actualizarCuenta(long id, UserRequest peticion, long actorId) {
        return vista(cuentas.actualizar(id, peticion.nombre(), peticion.correo(), rol(peticion.rol()),
                peticion.contrasena(), actorId));
    }

    /** Activa (true) o desactiva (false) la cuenta. Desactivar cierra sus sesiones. */
    public UserView cambiarEstado(long id, UserStatusRequest peticion, long actorId) {
        if (peticion == null || peticion.activo() == null) {
            throw new SivcrException(Tipo.SOLICITUD_INVALIDA, "Falta el campo activo (true o false).");
        }
        return vista(cuentas.cambiarEstado(id, peticion.activo(), actorId));
    }

    // ---------------------------------------------------------------------------------------------- traducciones

    /** Del identificador que manda el cliente al rol del sistema. */
    private static UserRole rol(String delCliente) {
        return AccessPolicy.rolDeId(delCliente).orElseThrow(() -> new SivcrException(Tipo.SOLICITUD_INVALIDA,
                "Rol no válido. Elija uno de la lista de roles."));
    }

    private static List<String> codigosDe(UserRole rol) {
        return AccessPolicy.permisosDe(rol).stream().map(Permission::codigo).sorted().toList();
    }

    private static UserView vista(UserAccount cuenta) {
        return new UserView(cuenta.id(), cuenta.nombre(), cuenta.correo(), AccessPolicy.idDe(cuenta.rol()),
                AccessPolicy.nombreDe(cuenta.rol()), cuenta.activo(), cuenta.creadoEn().toString());
    }
}
