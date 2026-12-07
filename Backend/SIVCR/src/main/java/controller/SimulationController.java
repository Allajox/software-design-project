package controller;

import enums.Permission;
import model.dto.SimulationOptions;
import model.dto.SimulationRequest;
import model.dto.SimulationResult;
import model.managers.SimulationManager;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Simulación de escenarios (RF-8). Solo para quien tiene analisis.ver; recibe, delega en el manager y responde. */
@RestController
@RequestMapping("/api/simulation")
@PreAuthorize("hasAuthority('" + Permission.Codes.ANALISIS_VER + "')")
public class SimulationController {

    private final SimulationManager simulacion;

    public SimulationController(SimulationManager simulacion) {
        this.simulacion = simulacion;
    }

    /** Niveles de zona, intervenciones y las listas de zonas y años con datos. */
    @GetMapping("/options")
    public SimulationOptions opciones() {
        return simulacion.opciones();
    }

    /** Calcula un escenario. No guarda nada. */
    @PostMapping
    public SimulationResult simular(@RequestBody SimulationRequest solicitud) {
        return simulacion.simular(solicitud);
    }
}
