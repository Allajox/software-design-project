package model.dto;

import java.util.List;

/** Listas con las que se arma el formulario de simulación (GET /api/simulation/options). */
public record SimulationOptions(List<Opcion> niveles, List<Opcion> intervenciones, OpcionesPanel zonas) {

    /** Un valor que se envía (id) y el texto que se muestra (nombre). */
    public record Opcion(String id, String nombre) { }
}
