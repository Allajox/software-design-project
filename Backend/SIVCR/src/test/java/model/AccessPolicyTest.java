package model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import enums.Permission;
import enums.UserRole;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import model.AccessPolicy.RoleInfo;
import org.junit.jupiter.api.Test;

/** AccessPolicy: la única tabla rol → permisos, y lo que se ofrece al administrador para asignar roles. */
class AccessPolicyTest {

    @Test
    void todoRolDeLaBaseDeDatosTieneDefinicion() {
        for (UserRole rol : UserRole.values()) {
            assertFalse(AccessPolicy.idDe(rol).isBlank(), rol.name());
            assertFalse(AccessPolicy.nombreDe(rol).isBlank(), rol.name());
            assertFalse(AccessPolicy.permisosDe(rol).isEmpty(), rol.name());
        }
    }

    @Test
    void cadaPermisoTieneUnCodigoDistinto() {
        Set<String> codigos = new HashSet<>();
        for (Permission p : Permission.values()) {
            assertTrue(codigos.add(p.codigo()), "código repetido: " + p.codigo());
        }
    }

    @Test
    void elAdministradorTieneTodosLosPermisos() {
        assertEquals(Set.of(Permission.values()), AccessPolicy.permisosDe(UserRole.ADMIN));
    }

    @Test
    void elAnalistaAnalizaPeroNoCargaDatosNiAdministra() {
        Set<Permission> p = AccessPolicy.permisosDe(UserRole.ANALISTA);

        assertTrue(p.containsAll(Set.of(Permission.MENU_VER, Permission.DASHBOARD_VER, Permission.REGISTROS_VER, Permission.CONSULTAS_USAR,
                Permission.CONFIG_VER)));
        assertFalse(p.contains(Permission.INGESTA_CARGAR));
        assertFalse(p.contains(Permission.CONFIG_EDITAR));
        assertFalse(p.contains(Permission.USUARIOS_ADMINISTRAR));
    }

    @Test
    void elConsultorSoloVeLaVistaPublicaYNoEntraAlMenu() {
        assertEquals(Set.of(Permission.PUBLICO_VER), AccessPolicy.permisosDe(UserRole.CONSULTOR));
    }

    @Test
    void entrarAlMenuNoDaAccesoAPantallaAlguna() {
        // menu.ver es solo de interfaz: ningún otro permiso depende de él ni él abre una pantalla
        assertEquals("menu.ver", Permission.MENU_VER.codigo());
        assertTrue(AccessPolicy.permisosDe(UserRole.ADMIN).contains(Permission.MENU_VER));
        assertTrue(AccessPolicy.permisosDe(UserRole.ANALISTA).contains(Permission.MENU_VER));
        assertFalse(AccessPolicy.permisosDe(UserRole.CONSULTOR).contains(Permission.MENU_VER));
    }

    @Test
    void cambiarLaCopiaDeLosPermisosNoAlteraLaPolitica() {
        AccessPolicy.permisosDe(UserRole.CONSULTOR).add(Permission.USUARIOS_ADMINISTRAR);

        assertEquals(Set.of(Permission.PUBLICO_VER), AccessPolicy.permisosDe(UserRole.CONSULTOR));
    }

    @Test
    void losRolesOfrecidosTienenUnSoloPorDefectoYEsElDeMenosPermisos() {
        List<RoleInfo> roles = AccessPolicy.roles();

        assertEquals(UserRole.values().length, roles.size());
        List<RoleInfo> porDefecto = roles.stream().filter(RoleInfo::porDefecto).toList();
        assertEquals(1, porDefecto.size());
        assertEquals(AccessPolicy.idDe(UserRole.CONSULTOR), porDefecto.get(0).id());
    }

    @Test
    void elIdentificadorDeLaApiVuelveAlRolSinImportarMayusculasNiEspacios() {
        for (UserRole rol : UserRole.values()) {
            assertEquals(Optional.of(rol), AccessPolicy.rolDeId(" " + AccessPolicy.idDe(rol).toLowerCase() + " "));
        }
        assertEquals(Optional.empty(), AccessPolicy.rolDeId("SUPERUSUARIO"));
        assertEquals(Optional.empty(), AccessPolicy.rolDeId(null));
        assertEquals(Optional.empty(), AccessPolicy.rolDeId("ANALISTA")); // el nombre interno no es un identificador de la API
    }
}
