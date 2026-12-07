package model.strategy;

import java.util.List;
import model.dto.HotSpotGroup;
import model.dto.HotSpotResult;

public interface ClassificationRule {

    String name();

    List<HotSpotResult> classify(List<HotSpotGroup> groups);
}