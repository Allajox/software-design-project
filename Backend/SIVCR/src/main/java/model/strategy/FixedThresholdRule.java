package model.strategy;

import java.util.List;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;

// Primera regla: Umbral fijo con valor predefinido. 
// Un grupo es punto caliente si su conteo es mayor o igual al umbral. El umbral no depende de 
// los demás grupos, es el mismo para cualquier conjunto.
public class FixedThresholdRule implements ClassificationRule {

    private final long threshold;

    public FixedThresholdRule(long threshold) {
        if (threshold <= 0) {
            throw new IllegalArgumentException("El umbral debe ser mayor que 0");
        }
        this.threshold = threshold;
    }

    @Override
    public String name() {
        return "Umbral fijo (>= " + threshold + " siniestros)";
    }

    @Override
    public List<HotSpotResult> classify(List<HotSpotGroup> groups) {
        return groups.stream()
                .map(g -> HotSpotResult.of(g, name(), threshold, g.incidents() >= threshold))
                .toList();
    }
}
