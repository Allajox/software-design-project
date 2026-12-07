package model.managers;

import java.time.Clock;
import java.time.ZoneId;
import java.util.List;
import model.export.ReportWriter;
import model.interfaces.IReportManager;
import model.interfaces.IStatsManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ReportConfig {

    @Bean
    Clock clock() {
        return Clock.system(ZoneId.of("America/Costa_Rica"));
    }

    @Bean
    IReportManager reportManager(FilterManager filtros, IStatsManager estadisticas,
                                 List<ReportWriter> escritores, Clock reloj) {
        return new ReportManager(filtros, estadisticas, escritores, reloj);
    }
}