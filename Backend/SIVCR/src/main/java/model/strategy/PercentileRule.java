package model.strategy;

import java.util.Comparator;
import java.util.List;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;


// Segunda regla: Percentil entre grupos comparables, por el método de rango más próximo.
// Un grupo es punto caliente si su conteo es mayor o igual al límite.
// se ordenan de menor a mayor y se toma el valor en la posición ceil(p / 100 * N)
public class PercentileRule implements ClassificationRule {

    private final int percentile;

    public PercentileRule(int percentile) {
        if (percentile < 1 || percentile > 100) {
            throw new IllegalArgumentException("El percentil debe estar entre 1 y 100");
        }
        this.percentile = percentile;
    }

    @Override
    public String name() {
        return "Percentil " + percentile + " (rango más próximo)";
    }

    @Override
    public List<HotSpotResult> classify(List<HotSpotGroup> groups) {
        if (groups.isEmpty()) {
            return List.of();
        }

        List<Long> sorted = groups.stream()
                .map(HotSpotGroup::incidents)
                .sorted(Comparator.naturalOrder())
                .toList();

        // Redondeo
        int rank = (percentile * sorted.size() + 99) / 100;   // ceil(p * N / 100)
        long limit = sorted.get(rank - 1);

        return groups.stream()
                .map(g -> HotSpotResult.of(g, name(), limit, g.incidents() >= limit))
                .toList();
    }
}
