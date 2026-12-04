package enums;

/**
 * Lo que una cuenta puede hacer en el sistema. Es la única unidad de permiso: los controladores exigen un permiso
 * (nunca un rol) y el frontend se entera de cuáles tiene la persona al iniciar sesión, sin conocer los roles.
 * Qué permisos tiene cada rol se decide en un solo lugar: model.AccessPolicy.
 *
 * MENU_VER es solo de interfaz: deja entrar al menú general (menú lateral y barra superior). No abre ninguna opción por
 * sí solo: cada opción del menú exige su propio permiso, así que con MENU_VER y nada más el menú aparece vacío. Ningún
 * endpoint lo exige.
 */
public enum Permission {
    MENU_VER(Codes.MENU_VER),
    PUBLICO_VER(Codes.PUBLICO_VER),
    DASHBOARD_VER(Codes.DASHBOARD_VER),
    REGISTROS_VER(Codes.REGISTROS_VER),
    CONSULTAS_USAR(Codes.CONSULTAS_USAR),
    ANALISIS_VER(Codes.ANALISIS_VER),
    INGESTA_CARGAR(Codes.INGESTA_CARGAR),
    CONFIG_VER(Codes.CONFIG_VER),
    CONFIG_EDITAR(Codes.CONFIG_EDITAR),
    USUARIOS_ADMINISTRAR(Codes.USUARIOS_ADMINISTRAR);

    /**
     * Los códigos que viajan al cliente y que usa Spring Security como autoridad. Son constantes para poder usarlas en
     * las anotaciones: {@code @PreAuthorize("hasAuthority('" + Permission.Codes.DASHBOARD_VER + "')")}.
     */
    public static final class Codes {
        public static final String MENU_VER = "menu.ver";
        public static final String PUBLICO_VER = "publico.ver";
        public static final String DASHBOARD_VER = "dashboard.ver";
        public static final String REGISTROS_VER = "registros.ver";
        public static final String CONSULTAS_USAR = "consultas.usar";
        public static final String ANALISIS_VER = "analisis.ver";
        public static final String INGESTA_CARGAR = "ingesta.cargar";
        public static final String CONFIG_VER = "config.ver";
        public static final String CONFIG_EDITAR = "config.editar";
        public static final String USUARIOS_ADMINISTRAR = "usuarios.administrar";

        private Codes() {
        }
    }

    private final String codigo;

    Permission(String codigo) {
        this.codigo = codigo;
    }

    public String codigo() {
        return codigo;
    }
}
