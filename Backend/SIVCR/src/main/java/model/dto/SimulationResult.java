package model.dto;

import java.math.BigDecimal;

/**
 * Resultado de una simulación (RF-8): lo que muestra la pantalla. El período simulado tiene la misma zona y la misma
 * duración que el de referencia.
 *
 * @param zona          nombre legible de la zona ("Ruta 27")
 * @param nivel         nivel geográfico ("Ruta")
 * @param periodo       "Enero 2025 – Marzo 2025"
 * @param meses         duración del período en meses
 * @param intervencionId  id de la intervención
 * @param intervencion  nombre de la intervención
 * @param reduccion     porcentaje de reducción supuesto
 * @param historico     siniestros únicos registrados en la zona y el período
 * @param simulado      historico × (1 − reduccion ÷ 100), con dos decimales
 * @param diferencia    historico − simulado
 * @param interpretacion explicación en lenguaje natural del resultado
 * @param aviso         null, o una advertencia (por ejemplo, que no hay siniestros de referencia)
 */
public record SimulationResult(
        String zona, String nivel, String periodo, int meses,
        String intervencionId, String intervencion, BigDecimal reduccion,
        long historico, BigDecimal simulado, BigDecimal diferencia,
        String interpretacion, String aviso) { }
