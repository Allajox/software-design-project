package model.managers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import enums.Province;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import model.FilterCriteria;
import model.SimulationRepository;
import model.SivcrException;
import model.dto.DashboardFilters;
import model.dto.DashboardPanel;
import model.dto.OpcionesPanel;
import model.dto.ResumenPublico;
import model.dto.SimulationRequest;
import model.dto.SimulationResult;
import model.interfaces.IDashboardManager;
import org.junit.jupiter.api.Test;

/** RF-8: la fórmula, el ejemplo de la especificación y las validaciones, con un repositorio falso. */
class SimulationManagerTest {

    /** Devuelve un conteo fijo y recuerda con qué zona y período se le preguntó. */
    private static final class FakeRepo implements SimulationRepository {
        long total;
        FilterCriteria zona;
        final List<Integer> periodo = new ArrayList<>();

        @Override
        public long contarSiniestros(FilterCriteria z, int da, int dm, int ha, int hm) {
            zona = z;
            periodo.addAll(List.of(da, dm, ha, hm));
            return total;
        }
    }

    private static final IDashboardManager PANEL = new IDashboardManager() {
        @Override public DashboardPanel getPanel(DashboardFilters f) { throw new UnsupportedOperationException(); }
        @Override public OpcionesPanel getOptions() {
            return new OpcionesPanel(List.of("San José"), java.util.Map.of(), java.util.Map.of(), List.of("Ruta 27"),
                List.of(2024), List.of());
        }
        @Override public ResumenPublico getPublicSummary() { throw new UnsupportedOperationException(); }
    };

    private final FakeRepo repo = new FakeRepo();
    private final SimulationManager manager = new SimulationManager(repo, PANEL);

    private static SimulationRequest ruta27(String reduccion) {
        return new SimulationRequest("RUTA", null, null, null, "Ruta 27", 2025, 1, 2025, 3, "SENALIZACION",
            new BigDecimal(reduccion));
    }

    private static void rechaza(SimulationManager m, SimulationRequest s, String fragmento) {
        SivcrException e = assertThrows(SivcrException.class, () -> m.simular(s));
        assertEquals(SivcrException.Tipo.SOLICITUD_INVALIDA, e.tipo());
        assertTrue(e.getMessage().contains(fragmento), e.getMessage());
    }

    @Test
    void ejemploDeLaEspecificacionConDiezPorCiento() {
        repo.total = 40;
        SimulationResult r = manager.simular(ruta27("10"));
        assertEquals(40, r.historico());
        assertEquals(0, new BigDecimal("36").compareTo(r.simulado()));
        assertEquals(0, new BigDecimal("4").compareTo(r.diferencia()));
        assertEquals("Ruta 27", r.zona());
        assertEquals("Enero 2025 – Marzo 2025", r.periodo());
        assertEquals(3, r.meses());
        assertEquals("Mejora de la señalización", r.intervencion());
        assertEquals("Si la mejora de la señalización produjera la reducción del 10 % que se introdujo como supuesto, "
            + "el escenario simulado pasaría de 40 a 36 siniestros en la misma zona y en un período de igual "
            + "duración. Esto equivale a 4 siniestros menos en la simulación.", r.interpretacion());
        assertNull(r.aviso());
    }

    @Test
    void ejemploDeLaEspecificacionConVeintePorCiento() {
        repo.total = 40;
        SimulationResult r = manager.simular(ruta27("20"));
        assertEquals(0, new BigDecimal("32").compareTo(r.simulado()));
        assertEquals(0, new BigDecimal("8").compareTo(r.diferencia()));
    }

    @Test
    void conservaLosDecimalesDelResultado() {
        repo.total = 7;
        SimulationResult r = manager.simular(ruta27("12.5"));
        assertEquals(0, new BigDecimal("6.125").setScale(2, java.math.RoundingMode.HALF_UP).compareTo(r.simulado()));
        assertTrue(r.interpretacion().contains("12,5 %"));
    }

    @Test
    void consultaLaZonaYElPeriodoPedidos() {
        repo.total = 1;
        manager.simular(ruta27("10"));
        assertEquals("27", repo.zona.ruta());
        assertEquals(List.of(2025, 1, 2025, 3), repo.periodo);
    }

    @Test
    void sinSiniestrosAvisaYNoInventaNumeros() {
        repo.total = 0;
        SimulationResult r = manager.simular(ruta27("30"));
        assertEquals(0, BigDecimal.ZERO.compareTo(r.simulado()));
        assertNotNull(r.aviso());
    }

    @Test
    void provinciaPorEtiquetaConTilde() {
        SimulationRequest s = new SimulationRequest("PROVINCIA", "San José", null, null, null, 2024, 1, 2024, 12,
            "PATRULLAJE", BigDecimal.TEN);
        SimulationResult r = manager.simular(s);
        assertEquals(Province.SAN_JOSE, repo.zona.provincia());
        assertEquals("Provincia San José", r.zona());
        assertEquals(12, r.meses());
        assertTrue(r.interpretacion().startsWith("Si el aumento del patrullaje"));
    }

    @Test
    void distritoNecesitaCantonYDistrito() {
        rechaza(manager, new SimulationRequest("DISTRITO", null, null, "Carmen", null, 2024, 1, 2024, 2,
            "SENALIZACION", BigDecimal.TEN), "cantón y el distrito");
        SimulationRequest ok = new SimulationRequest("DISTRITO", null, "Central", "Carmen", null, 2024, 1, 2024, 2,
            "SENALIZACION", BigDecimal.TEN);
        assertEquals("Distrito Carmen (cantón Central)", manager.simular(ok).zona());
        assertEquals("Carmen", repo.zona.distrito());
    }

    @Test
    void validaLosDatosDeEntrada() {
        rechaza(manager, new SimulationRequest(null, null, null, null, null, 2024, 1, 2024, 2, "SENALIZACION",
            BigDecimal.TEN), "nivel");
        rechaza(manager, new SimulationRequest("RUTA", null, null, null, "27", 2024, 1, 2024, 2, null,
            BigDecimal.TEN), "intervención");
        rechaza(manager, ruta27("-1"), "entre 0 y 100");
        rechaza(manager, ruta27("100.5"), "entre 0 y 100");
        rechaza(manager, new SimulationRequest("RUTA", null, null, null, "27", 2024, 1, 2024, 2, "SENALIZACION",
            null), "porcentaje");
        rechaza(manager, new SimulationRequest("RUTA", null, null, null, "27", 2024, 6, 2024, 2, "SENALIZACION",
            BigDecimal.TEN), "posterior");
        rechaza(manager, new SimulationRequest("RUTA", null, null, null, "27", 2024, 13, 2024, 14, "SENALIZACION",
            BigDecimal.TEN), "mes");
        rechaza(manager, new SimulationRequest("RUTA", null, null, null, null, 2024, 1, 2024, 2, "SENALIZACION",
            BigDecimal.TEN), "ruta");
        rechaza(manager, new SimulationRequest("PROVINCIA", "Narnia", null, null, null, 2024, 1, 2024, 2,
            "SENALIZACION", BigDecimal.TEN), "Provincia no válida");
    }

    @Test
    void cienPorCientoLlevaElEscenarioACero() {
        repo.total = 9;
        SimulationResult r = manager.simular(ruta27("100"));
        assertEquals(0, BigDecimal.ZERO.compareTo(r.simulado()));
        assertEquals(0, new BigDecimal("9").compareTo(r.diferencia()));
    }

    @Test
    void lasOpcionesTraenNivelesIntervencionesYZonas() {
        assertEquals(4, manager.opciones().niveles().size());
        assertEquals(2, manager.opciones().intervenciones().size());
        assertEquals(List.of("Ruta 27"), manager.opciones().zonas().rutas());
    }
}
