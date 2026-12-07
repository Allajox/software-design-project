package model;

import enums.Permission;
import enums.UserRole;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * La política de acceso del sistema, en un solo lugar: qué roles existen, cómo se llaman y qué permisos da cada uno.
 * Es lo único que conoce los roles. El resto del servidor trabaja con permisos y el frontend recibe solo permisos y
 * textos para mostrar, así que agregar o cambiar un rol se hace aquí (y en el CHECK de app_user), no en la pantalla.
 *
 * Los identificadores de rol que viajan por la API (ADMIN, ANALISTA_TRANSITO, CONSULTOR_PUBLICO) son opacos para el
 * cliente: los recibe de GET /api/users/roles y los devuelve tal cual al crear o editar una cuenta.
 */
public final class AccessPolicy {

    /** Un rol tal como se ofrece al administrador al crear o editar una cuenta. */
    public record RoleInfo(String id, String nombre, String descripcion, boolean porDefecto) { }

    private record Definicion(String id, String nombre, String descripcion, boolean porDefecto,
                              Set<Permission> permisos) { }

    /** El orden del mapa es el orden en que se ofrecen los roles. */
    private static final Map<UserRole, Definicion> ROLES = new EnumMap<>(UserRole.class);

    static {
        ROLES.put(UserRole.ADMIN, new Definicion("ADMIN", "Administrador",
                "Gestiona cuentas, roles y la configuración del ISS, carga datos y "
                        + "entra a todas las pantallas del sistema.",
                false, EnumSet.of(Permission.MENU_VER, Permission.INGESTA_CARGAR, 
                        Permission.CONFIG_VER, Permission.CONFIG_EDITAR,
                        Permission.USUARIOS_ADMINISTRAR)));
        ROLES.put(UserRole.ANALISTA, new Definicion("ANALISTA_TRANSITO", "Analista de Tránsito",
                "Analiza siniestros con el dashboard, el explorador de registros y "
                        + "el historial de consultas. No carga datos ni gestiona cuentas.",
                false, EnumSet.of(Permission.MENU_VER, Permission.PUBLICO_VER, 
                        Permission.DASHBOARD_VER, Permission.REGISTROS_VER,
                        Permission.CONSULTAS_USAR, Permission.ANALISIS_VER, Permission.CONFIG_VER)));
        ROLES.put(UserRole.CONSULTOR, new Definicion("CONSULTOR_PUBLICO", "Consultor Público",
                "Solo ve la vista pública: totales nacionales de siniestros, sin filtros "
                        + "ni datos de personas.",
                true, EnumSet.of(Permission.MENU_VER, Permission.PUBLICO_VER, 
                        Permission.DASHBOARD_VER)));
    }

    private AccessPolicy() {
    }

    /* Los permisos que da el rol (una copia: quien la reciba no puede cambiar la política). */
    public static Set<Permission> permisosDe(UserRole rol) {
        return EnumSet.copyOf(definicion(rol).permisos());
    }

    /* El identificador del rol para la API. */
    public static String idDe(UserRole rol) {
        return definicion(rol).id();
    }

    /* El nombre del rol para mostrar. */
    public static String nombreDe(UserRole rol) {
        return definicion(rol).nombre();
    }

    /* Los roles que se pueden asignar, con el que se propone por defecto 
      (el de menos permisos) marcado. */
    public static List<RoleInfo> roles() {
        return Arrays.stream(UserRole.values()).map(AccessPolicy::definicion)
                .map(d -> new RoleInfo(d.id(), d.nombre(), d.descripcion(), 
                        d.porDefecto())).toList();
    }

    /* El rol que corresponde a un identificador de la API (sin importar 
     mayúsculas ni espacios); vacío si no existe. */
    public static Optional<UserRole> rolDeId(String id) {
        if (id == null) {
            return Optional.empty();
        }
        String buscado = id.trim().toUpperCase(Locale.ROOT);
        return Arrays.stream(UserRole.values()).filter(r -> definicion(r)
                .id().equals(buscado)).findFirst();
    }

    private static Definicion definicion(UserRole rol) {
        Definicion d = ROLES.get(rol);
        if (d == null) {
            /* un rol nuevo en UserRole sin definir aquí: que falle fuerte al arrancar 
            las pruebas, no con permisos vacíos*/
            throw new IllegalStateException("El rol " + rol + " no está definido en AccessPolicy.");
        }
        return d;
    }
}
