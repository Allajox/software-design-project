package enums;

/** Nivel de detalle geográfico con el que el analista elige la zona a simular (RF-8). */
public enum ZoneLevel {
    RUTA("Ruta"),
    DISTRITO("Distrito"),
    CANTON("Cantón"),
    PROVINCIA("Provincia");

    private final String nombre;

    ZoneLevel(String nombre) {
        this.nombre = nombre;
    }

    public String nombre() {
        return nombre;
    }
}
