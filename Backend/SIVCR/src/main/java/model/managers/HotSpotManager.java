package model.managers;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import model.FilterCriteria;
import model.FiltroInvalidoException;
import model.HotSpotRepository;
import model.dto.HotSpotComparison;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;
import model.interfaces.IHotSpotManager;
import model.strategy.ClassificationRule;

public class HotSpotManager implements IHotSpotManager {

    private final HotSpotRepository repositorio;

    public HotSpotManager(HotSpotRepository repositorio) {
        this.repositorio = Objects.requireNonNull(repositorio);
    }

    @Override
    public List<HotSpotGroup> groupIncidents(FilterCriteria filters) {
        validar(filters);
        return repositorio.agrupar(filters);
    }

    @Override
    public List<HotSpotResult> classify(FilterCriteria filters, ClassificationRule rule) {
        Objects.requireNonNull(rule, "La regla es obligatoria");
        return classifyByPeriod(groupIncidents(filters), rule);
    }

    @Override
    public HotSpotComparison compare(FilterCriteria filters, ClassificationRule first, ClassificationRule second) {
        Objects.requireNonNull(first, "La primera regla es obligatoria");
        Objects.requireNonNull(second, "La segunda regla es obligatoria");
        List<HotSpotGroup> groups = groupIncidents(filters);   // los mismos datos para ambas reglas
        return new HotSpotComparison(groups, classifyByPeriod(groups, first), classifyByPeriod(groups, second));
    }

    @Override
    public long countExcluded(FilterCriteria filters) {
        validar(filters);
        return repositorio.contarExcluidos(filters);
    }

    /** Solo son comparables los grupos del mismo período: cada período se clasifica por separado. */
    private static List<HotSpotResult> classifyByPeriod(List<HotSpotGroup> groups, ClassificationRule rule) {
        Map<String, List<HotSpotGroup>> byPeriod = new LinkedHashMap<>();
        for (HotSpotGroup g : groups) {
            byPeriod.computeIfAbsent(g.period(), k -> new ArrayList<>()).add(g);
        }
        List<HotSpotResult> results = new ArrayList<>();
        byPeriod.values().forEach(list -> results.addAll(rule.classify(list)));
        return results;
    }

    // Mismo criterio que FilterManager: edad y género son datos de víctimas y no se combinan con siniestros.
    private static void validar(FilterCriteria c) {
        c.validar();
        if (c.edadMin() != null || c.edadMax() != null || c.genero() != null) {
            throw new FiltroInvalidoException(
                    "Edad y género son datos de víctimas y no se pueden usar para identificar puntos calientes.");
        }
    }
}