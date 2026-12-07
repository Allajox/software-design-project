package model;

import java.util.List;
import model.dto.HotSpotGroup;

public interface HotSpotRepository {

    List<HotSpotGroup> agrupar(FilterCriteria criterios);

    long contarExcluidos(FilterCriteria criterios);
}