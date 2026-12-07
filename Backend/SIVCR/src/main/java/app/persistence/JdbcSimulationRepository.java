package app.persistence;

import model.FilterCriteria;
import model.SimulationRepository;
import model.StatsRepository.Alcance;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Conteo de siniestros de una zona en un rango de meses. Reusa Filtros (mismos criterios de calidad y fuente que los
 * KPI, así el valor histórico coincide con el del dashboard). COSEVI solo trae año y mes, por eso el rango se compara
 * como anio * 12 + mes. Cada fila de sinister es un siniestro: count(*) ya son siniestros únicos.
 */
@Repository
public class JdbcSimulationRepository implements SimulationRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public JdbcSimulationRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long contarSiniestros(FilterCriteria zona, int desdeAnio, int desdeMes, int hastaAnio, int hastaMes) {
        Filtros.Consulta q = Filtros.siniestrosParaKpi(zona, Alcance.COMPLETO);
        q.parametros().addValue("desde", desdeAnio * 12 + desdeMes);
        q.parametros().addValue("hasta", hastaAnio * 12 + hastaMes);
        Long total = jdbc.queryForObject(
            "SELECT count(*) FROM sinister" + q.where() + " AND (anio * 12 + mes) BETWEEN :desde AND :hasta",
            q.parametros(), Long.class);
        return total == null ? 0 : total;
    }
}
