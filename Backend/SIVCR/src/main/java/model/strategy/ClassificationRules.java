package model.strategy;

import java.util.Locale;
import model.FilterCriteria;
import model.FiltroInvalidoException;

public final class ClassificationRules {

    public static final long UMBRAL_ANUAL = 52;
    public static final long UMBRAL_MENSUAL = 5;
    public static final int PERCENTIL = 80;

    private ClassificationRules() { }


    public static ClassificationRule crear(String tipo, Long umbral, Integer percentil, FilterCriteria criterios) {
        String t = tipo == null || tipo.isBlank() ? "FIXED" : tipo.trim().toUpperCase(Locale.ROOT);
        try {
            return switch (t) {
                case "FIXED" -> new FixedThresholdRule(umbral != null ? umbral : umbralPorDefecto(criterios));
                case "PERCENTILE" -> new PercentileRule(percentil != null ? percentil : PERCENTIL);
                default -> throw new FiltroInvalidoException("Regla desconocida: " + tipo + ". Use FIXED o PERCENTILE.");
            };
        } catch (IllegalArgumentException e) {
            throw new FiltroInvalidoException(e.getMessage());
        }
    }

    public static long umbralPorDefecto(FilterCriteria c) {
        return c.anio() != null && c.mes() != null ? UMBRAL_MENSUAL : UMBRAL_ANUAL;
    }
}