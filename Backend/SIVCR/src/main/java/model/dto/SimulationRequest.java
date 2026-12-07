package model.dto;

import java.math.BigDecimal;

/**
 * Solicitud de simulación (RF-8). Los textos de zona usan las etiquetas de OpcionesPanel ("San José", "Ruta 27").
 *
 * @param nivel       RUTA, DISTRITO, CANTON o PROVINCIA
 * @param provincia   solo con nivel PROVINCIA
 * @param canton      con nivel CANTON o DISTRITO
 * @param distrito    solo con nivel DISTRITO
 * @param ruta        solo con nivel RUTA ("Ruta 27" o "27")
 * @param intervencion SENALIZACION o PATRULLAJE
 * @param reduccion   porcentaje supuesto de reducción, de 0 a 100
 */
public record SimulationRequest(
        String nivel, String provincia, String canton, String distrito, String ruta,
        Integer desdeAnio, Integer desdeMes, Integer hastaAnio, Integer hastaMes,
        String intervencion, BigDecimal reduccion) { }
