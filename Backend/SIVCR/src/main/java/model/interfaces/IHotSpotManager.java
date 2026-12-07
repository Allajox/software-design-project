package model.interfaces;

import java.util.List;
import model.FilterCriteria;
import model.dto.HotSpotComparison;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;
import model.strategy.ClassificationRule;

/**
 * Contrato del HotSpotManager (RF-6 / HU 24). Es el "contexto" del patrón Strategy:
 * agrupa los siniestros y aplica la regla que reciba, sin conocer cómo clasifica.
 *
 * Definición operativa:
 * - Unidad geográfica: distrito (provincia + cantón + distrito).
 * - Período: si el filtro fija año y mes, "AAAA-MM"; en cualquier otro caso, "AAAA".
 *   Si el filtro no fija año, cada año se clasifica por separado, porque solo son
 *   comparables los grupos de la misma escala y el mismo período.
 * - Medida: cantidad de siniestros con calidad VALIDO, cada siniestro contado una sola vez.
 * - Los demás campos de FilterCriteria (provincia, vehículo, severidad, etc.) restringen
 *   qué siniestros entran a los grupos.
 * - "Sin filtro": null en los campos de objeto y 0 en anio, mes, edadMin y edadMax.
 */
public interface IHotSpotManager {

    /** Agrupa los siniestros según la definición operativa. Es el dato de entrada de las reglas. */
    List<HotSpotGroup> groupIncidents(FilterCriteria filters);

    /** Agrupa y clasifica con la regla recibida. Cada período se clasifica por separado. */
    List<HotSpotResult> classify(FilterCriteria filters, ClassificationRule rule);

    /** Aplica dos reglas sobre los mismos grupos y devuelve ambos resultados para compararlos. */
    HotSpotComparison compare(FilterCriteria filters, ClassificationRule first, ClassificationRule second);

    /**
     * Cantidad de registros que no pudieron agruparse: los INCOMPLETO y los VALIDO sin distrito.
     * Se muestra junto al resultado para que se vea qué datos faltan (exigencia del documento).
     */
    long countExcluded(FilterCriteria filters);
}