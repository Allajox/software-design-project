package model;

/**
 * Puerto de lectura de la simulación de escenarios (RF-8). Solo cuenta: la simulación nunca modifica los registros
 * históricos.
 */
public interface SimulationRepository {

    /**
     * Siniestros únicos (VALIDO, de la fuente de los KPI) de la zona entre el mes inicial y el mes final, ambos
     * incluidos. La zona viaja en un FilterCriteria con solo provincia, cantón, distrito y ruta.
     */
    long contarSiniestros(FilterCriteria zona, int desdeAnio, int desdeMes, int hastaAnio, int hastaMes);
}
