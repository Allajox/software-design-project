package controller;

import enums.Permission;
import java.util.List;
import model.FilterCriteria;
import model.dto.HotSpotComparison;
import model.dto.HotSpotResult;
import model.interfaces.IHotSpotManager;
import model.strategy.ClassificationRules;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/api/hotspots")
@PreAuthorize("hasAuthority('" + Permission.Codes.ANALISIS_VER + "')")
public class HotSpotController {

    private final IHotSpotManager hotSpots;

    public HotSpotController(IHotSpotManager hotSpots) {
        this.hotSpots = hotSpots;
    }

    public record Solicitud(FilterCriteria criterios, String regla, Long umbral, Integer percentil) {
        FilterCriteria filtros() {
            return criterios == null ? FilterCriteria.vacio() : criterios;
        }
    }

    public record Exclusion(long excluidos) { }

    @PostMapping("/classify")
    public List<HotSpotResult> clasificar(@RequestBody Solicitud s) {
        return hotSpots.classify(s.filtros(),
                ClassificationRules.crear(s.regla(), s.umbral(), s.percentil(), s.filtros()));
    }

    @PostMapping("/compare")
    public HotSpotComparison comparar(@RequestBody Solicitud s) {
        return hotSpots.compare(s.filtros(),
                ClassificationRules.crear("FIXED", s.umbral(), s.percentil(), s.filtros()),
                ClassificationRules.crear("PERCENTILE", s.umbral(), s.percentil(), s.filtros()));
    }

    @PostMapping("/excluded")
    public Exclusion excluidos(@RequestBody Solicitud s) {
        return new Exclusion(hotSpots.countExcluded(s.filtros()));
    }
}