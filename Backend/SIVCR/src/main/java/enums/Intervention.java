package enums;

/** Intervenciones que el analista puede simular (RF-8). El porcentaje de reducción lo escribe él: no es un dato del sistema. */
public enum Intervention {
    SENALIZACION("Mejora de la señalización", "la mejora de la señalización"),
    PATRULLAJE("Aumento del patrullaje", "el aumento del patrullaje");

    private final String nombre;
    private final String frase;

    Intervention(String nombre, String frase) {
        this.nombre = nombre;
        this.frase = frase;
    }

    /** Nombre que se muestra en pantalla. */
    public String nombre() {
        return nombre;
    }

    /** Con artículo y en minúscula, para armar la interpretación del resultado. */
    public String frase() {
        return frase;
    }
}
