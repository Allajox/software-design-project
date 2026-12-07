package model.facades;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import enums.UserRole;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import model.AccessPolicy;
import model.PasswordHasher;
import model.SivcrException;
import model.SivcrException.Tipo;
import model.User;
import model.UserAccount;
import model.UserAdminRepository;
import model.dto.AuthResponse;
import model.dto.UserRequest;
import model.dto.UserStatusRequest;
import model.dto.UserView;
import model.managers.AuthManager;
import model.managers.UserManager;
import org.junit.jupiter.api.Test;

/**
 * UserFacade: que coordina bien las piezas y traduce lo que viaja por HTTP. Las reglas de negocio (último
 * administrador, contraseña, etc.) ya las prueba UserManagerTest; aquí solo se comprueba que la fachada las deja pasar
 * tal cual, sin sustituirlas. Sin base de datos ni Spring.
 */
class UserFacadeTest {

    /** app_user en memoria. */
    private static class Usuarios implements UserAdminRepository {
        record Fila(long id, String nombre, String correo, String hash, UserRole rol, boolean activo) { }

        final Map<Long, Fila> filas = new LinkedHashMap<>();
        long siguiente = 1;

        long agregar(String nombre, String correo, String hash, UserRole rol) {
            long id = siguiente++;
            filas.put(id, new Fila(id, nombre, correo, hash, rol, true));
            return id;
        }

        @Override public Optional<User> findByEmail(String email) {
            return filas.values().stream().filter(f -> f.activo() && f.correo().equalsIgnoreCase(email))
                .map(f -> new User(f.id(), f.nombre(), f.correo(), f.hash(), f.rol())).findFirst();
        }
        @Override public List<UserAccount> listar() {
            return new ArrayList<>(filas.values().stream().map(Usuarios::cuenta).toList());
        }
        @Override public Optional<UserAccount> buscar(long id) {
            return Optional.ofNullable(filas.get(id)).map(Usuarios::cuenta);
        }
        @Override public boolean existeCorreo(String correo, long excluirId) {
            return filas.values().stream().anyMatch(f -> f.id() != excluirId && f.correo().equalsIgnoreCase(correo));
        }
        @Override public long crear(String nombre, String correo, String hash, UserRole rol) {
            return agregar(nombre, correo, hash, rol);
        }
        @Override public void actualizar(long id, String nombre, String correo, UserRole rol) {
            Fila f = filas.get(id);
            filas.put(id, new Fila(id, nombre, correo, f.hash(), rol, f.activo()));
        }
        @Override public void cambiarClave(long id, String hash) {
            Fila f = filas.get(id);
            filas.put(id, new Fila(id, f.nombre(), f.correo(), hash, f.rol(), f.activo()));
        }
        @Override public void cambiarEstado(long id, boolean activo) {
            Fila f = filas.get(id);
            filas.put(id, new Fila(id, f.nombre(), f.correo(), f.hash(), f.rol(), activo));
        }
        @Override public long contarAdministradoresActivos() {
            return filas.values().stream().filter(f -> f.rol() == UserRole.ADMIN && f.activo()).count();
        }

        static UserAccount cuenta(Fila f) {
            return new UserAccount(f.id(), f.nombre(), f.correo(), f.rol(), f.activo(), LocalDateTime.of(2026, 11, 9, 12, 0));
        }
    }

    private static final String CLAVE = "Clave-Segura-1";

    private final PasswordHasher hasher = new PasswordHasher(1_000);
    private final Usuarios usuarios = new Usuarios();
    private final AuthManager auth = new AuthManager(usuarios, hasher, Duration.ofHours(1), Clock.systemUTC());
    private final UserManager manager = new UserManager(usuarios, hasher, auth);
    private final UserFacade fachada = new UserFacade(auth, manager);
    private final long ana = usuarios.agregar("Ana Administradora", "ana@sivcr.test", hasher.hash(CLAVE), UserRole.ADMIN);
    private final long luis = usuarios.agregar("Luis Analista", "luis@sivcr.test", hasher.hash(CLAVE), UserRole.ANALISTA);

    private static UserRequest cuenta(String nombre, String correo, String rol) {
        return new UserRequest(nombre, correo, rol, CLAVE);
    }

    // ---- sesión ----

    @Test
    void elLoginDevuelveElTokenYLaCuentaConSusPermisosOrdenados() {
        AuthResponse r = fachada.iniciarSesion("ana@sivcr.test", CLAVE);

        assertFalse(r.token().isBlank());
        assertEquals(ana, r.usuario().id());
        assertEquals("Administrador", r.usuario().rolNombre());
        List<String> esperados = AccessPolicy.permisosDe(UserRole.ADMIN).stream().map(p -> p.codigo()).sorted().toList();
        assertEquals(esperados, r.usuario().permisos());
    }

    @Test
    void unaContrasenaIncorrectaLaRechazaElSubsistemaNoLaFachada() {
        SivcrException e = assertThrows(SivcrException.class, () -> fachada.iniciarSesion("ana@sivcr.test", "mala"));
        assertEquals(Tipo.NO_AUTENTICADO, e.tipo());
    }

    @Test
    void identificarDaLaCuentaYSusPermisosMientrasLaSesionVive() {
        String token = fachada.iniciarSesion("luis@sivcr.test", CLAVE).token();

        UserFacade.Identidad i = fachada.identificar(token).orElseThrow();
        assertEquals(luis, i.usuario().id());
        assertTrue(i.permisos().contains("dashboard.ver"));
        assertFalse(i.permisos().contains("usuarios.administrar"));
    }

    @Test
    void cerrarSesionInvalidaElTokenYUnTokenFalsoNoIdentificaANadie() {
        String token = fachada.iniciarSesion("luis@sivcr.test", CLAVE).token();

        fachada.cerrarSesion(token);

        assertTrue(fachada.identificar(token).isEmpty());
        assertTrue(fachada.identificar("inventado").isEmpty());
        fachada.cerrarSesion(token); // idempotente
    }

    // ---- roles y cuentas ----

    @Test
    void losRolesSonLosDeLaPolitica() {
        assertEquals(AccessPolicy.roles(), fachada.roles());
    }

    @Test
    void creaUnaCuentaConElIdentificadorDeRolYLaDevuelveComoVista() {
        UserView v = fachada.crearCuenta(cuenta("Carla Consulta", "carla@sivcr.test", "CONSULTOR_PUBLICO"));

        assertEquals("CONSULTOR_PUBLICO", v.rol());
        assertEquals("Consultor Público", v.rolNombre());
        assertTrue(v.activo());
        assertEquals("carla@sivcr.test", v.correo());
        assertEquals(3, fachada.listarCuentas().size());
    }

    @Test
    void unRolDesconocidoEsUnaSolicitudInvalidaYNoCreaNada() {
        SivcrException e = assertThrows(SivcrException.class,
            () -> fachada.crearCuenta(cuenta("Carla Consulta", "carla@sivcr.test", "SUPERUSUARIO")));
        assertEquals(Tipo.SOLICITUD_INVALIDA, e.tipo());
        assertEquals(2, fachada.listarCuentas().size());

        assertThrows(SivcrException.class,
            () -> fachada.actualizarCuenta(luis, cuenta("Luis Analista", "luis@sivcr.test", null), ana));
    }

    @Test
    void lasReglasDelManagerLlegaranIntactasATravesDeLaFachada() {
        // correo repetido: 409 del manager
        assertEquals(Tipo.CONFLICTO, assertThrows(SivcrException.class,
            () -> fachada.crearCuenta(cuenta("Otra Ana", "ana@sivcr.test", "ADMIN"))).tipo());
        // nadie cambia su propio rol
        SivcrException propio = assertThrows(SivcrException.class,
            () -> fachada.actualizarCuenta(ana, cuenta("Ana Administradora", "ana@sivcr.test", "ANALISTA_TRANSITO"), ana));
        assertTrue(propio.getMessage().contains("su propio rol"));
        // ni se desactiva
        assertEquals(Tipo.SOLICITUD_INVALIDA, assertThrows(SivcrException.class,
            () -> fachada.cambiarEstado(ana, new UserStatusRequest(false), ana)).tipo());
    }

    @Test
    void actualizaYCambiaElEstadoAOtraCuentaYLeCierraLasSesiones() {
        String token = fachada.iniciarSesion("luis@sivcr.test", CLAVE).token();

        UserView editada = fachada.actualizarCuenta(luis,
            new UserRequest("Luis A. Analista", "luis@sivcr.test", "ANALISTA_TRANSITO", null), ana);
        assertEquals("Luis A. Analista", editada.nombre());
        assertTrue(fachada.identificar(token).isPresent(), "sin cambio de rol ni de contraseña la sesión sigue");

        UserView inactiva = fachada.cambiarEstado(luis, new UserStatusRequest(false), ana);
        assertFalse(inactiva.activo());
        assertTrue(fachada.identificar(token).isEmpty(), "desactivar cierra sus sesiones");
    }

    @Test
    void cambiarEstadoSinElCampoActivoEsUnaSolicitudInvalida() {
        assertEquals(Tipo.SOLICITUD_INVALIDA, assertThrows(SivcrException.class,
            () -> fachada.cambiarEstado(luis, new UserStatusRequest(null), ana)).tipo());
        assertEquals(Tipo.SOLICITUD_INVALIDA, assertThrows(SivcrException.class,
            () -> fachada.cambiarEstado(luis, null, ana)).tipo());
    }
}
