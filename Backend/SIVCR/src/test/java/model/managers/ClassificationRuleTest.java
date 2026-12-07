package model.managers;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;
import model.strategy.FixedThresholdRule;
import model.strategy.PercentileRule;

import org.junit.jupiter.api.Test;

/** Ejemplo del documento de la fase 3: distritos A a E con 2, 4, 6, 8 y 10 siniestros. */
class ClassificationRuleTest {

    private static List<HotSpotGroup> example() {
        return List.of(group("A", 2), group("B", 4), group("C", 6), group("D", 8), group("E", 10));
    }

    private static HotSpotGroup group(String district, long incidents) {
        return new HotSpotGroup("DISTRITO", district, "2024-03", incidents);
    }

    private static List<String> hotSpots(List<HotSpotResult> results) {
        return results.stream().filter(HotSpotResult::hotSpot).map(HotSpotResult::location).toList();
    }

    @Test
    void umbralFijoDe6MarcaCDE() {
        assertEquals(List.of("C", "D", "E"), hotSpots(new FixedThresholdRule(6).classify(example())));
    }

    @Test
    void percentil80MarcaDE() {
        List<HotSpotResult> results = new PercentileRule(80).classify(example());
        assertEquals(List.of("D", "E"), hotSpots(results));
        assertEquals(8.0, results.get(0).limit());
    }

    @Test
    void elLimiteDelPercentilCambiaSiCambianLosConteos() {
        List<HotSpotGroup> otros = List.of(group("A", 20), group("B", 40), group("C", 60), group("D", 80), group("E", 100));
        assertEquals(80.0, new PercentileRule(80).classify(otros).get(0).limit());
    }

    @Test
    void conjuntoVacioDevuelveListaVacia() {
        assertEquals(List.of(), new PercentileRule(80).classify(List.of()));
    }
}