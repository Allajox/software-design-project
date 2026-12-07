package app.persistence;

import java.util.List;
import model.Etiquetas;
import model.FilterCriteria;
import model.HotSpotRepository;
import model.StatsRepository.Alcance;
import model.dto.HotSpotGroup;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Agrupa los siniestros por distrito y período para los puntos calientes (RF-6). Reusa Filtros: mismos criterios de
 * calidad y fuente que los KPI, así cada siniestro se cuenta una sola vez y las cifras coinciden con el dashboard.
 * Período: "AAAA-MM" si el filtro fija año y mes; en cualquier otro caso, "AAAA".
 */
@Repository
public class JdbcHotSpotRepository implements HotSpotRepository {

    private static final String ESCALA = "DISTRITO";
    private static final String CON_DISTRITO = " AND distrito IS NOT NULL AND btrim(distrito) <> ''";

    private final NamedParameterJdbcTemplate jdbc;

    public JdbcHotSpotRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<HotSpotGroup> agrupar(FilterCriteria criterios) {
        Filtros.Consulta q = Filtros.siniestrosParaKpi(criterios, Alcance.COMPLETO);
        boolean mensual = criterios.anio() != null && criterios.mes() != null;
        // el período es una constante de esta clase, no un valor del usuario
        String periodo = mensual ? "anio::text || '-' || lpad(mes::text, 2, '0')" : "anio::text";
        String hayPeriodo = mensual ? " AND anio IS NOT NULL AND mes IS NOT NULL" : " AND anio IS NOT NULL";
        return jdbc.query(
            "SELECT provincia, canton, btrim(distrito) AS distrito, " + periodo + " AS periodo, count(*) AS n"
          + " FROM sinister" + q.where() + CON_DISTRITO + hayPeriodo
          + " GROUP BY provincia, canton, btrim(distrito), " + periodo
          + " ORDER BY periodo, n DESC, provincia, canton, distrito",
            q.parametros(),
            (rs, fila) -> new HotSpotGroup(ESCALA,
                ubicacion(rs.getString("provincia"), rs.getString("canton"), rs.getString("distrito")),
                rs.getString("periodo"), rs.getLong("n")));
    }

    /** Registros que no entran a ningún grupo: los INCOMPLETO y los VALIDO sin distrito (misma fuente y filtros). */
    @Override
    public long contarExcluidos(FilterCriteria criterios) {
        Filtros.Consulta q = Filtros.siniestrosParaKpi(criterios, Alcance.COMPLETO);
        String donde = q.where().replaceFirst("calidad = 'VALIDO'", "calidad IN ('VALIDO', 'INCOMPLETO')");
        Long total = jdbc.queryForObject(
            "SELECT count(*) FROM sinister" + donde
          + " AND (calidad = 'INCOMPLETO' OR distrito IS NULL OR btrim(distrito) = '')",
            q.parametros(), Long.class);
        return total == null ? 0 : total;
    }

    private static String ubicacion(String provincia, String canton, String distrito) {
        return Etiquetas.de(provincia) + " / " + canton + " / " + distrito;
    }
}
