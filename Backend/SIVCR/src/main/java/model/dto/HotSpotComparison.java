package model.dto;

import java.util.List;

// evidencia para comparar dos reglas sobre los mismos datos
public record HotSpotComparison(List<HotSpotGroup> groups, List<HotSpotResult> first, List<HotSpotResult> second) { }