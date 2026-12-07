package model.managers;

import enums.Intervention;
import enums.Province;
import enums.ZoneLevel;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import model.Etiquetas;
import model.FilterCriteria;
import model.SimulationRepository;
import model.SivcrException;
import model.SivcrException.Tipo;
import model.dto.SimulationOptions;
import model.dto.SimulationOptions.Opcion;
import model.dto.SimulationRequest;
import model.dto.SimulationResult;
import model.interfaces.IDashboardManager;

/**
 * Simulación de escenarios (RF-8). Cuenta los siniestros únicos de una zona y un período y aplica
 * simulado = histórico × (1 − porcentaje ÷ 100). No guarda nada ni toca los registros históricos. Sin dependencias del
 * framework.
 */
public class SimulationManager {

    private static final String[] MESES = {"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto",
        "Septiembre", "Octubre", "Noviembre", "Diciembre"};
    private static final BigDecimal CIEN = BigDecimal.valueOf(100);

    private final SimulationRepository repositorio;
    private final IDashboardManager panel;

    public SimulationManager(SimulationRepository repositorio, IDashboardManager panel) {
        this.repositorio = repositorio;
        this.panel = panel;
    }

    public SimulationOptions opciones() {
        List<Opcion> niveles = Arrays.stream(ZoneLevel.values()).map(n -> new Opcion(n.name(), n.nombre())).toList();
        List<Opcion> intervenciones = Arrays.stream(Intervention.values())
            .map(i -> new Opcion(i.name(), i.nombre())).toList();
        return new SimulationOptions(niveles, intervenciones, panel.getOptions());
    }

    public SimulationResult simular(SimulationRequest s) {
        if (s == null) {
            throw invalida("Falta la solicitud de simulación.");
        }
        ZoneLevel nivel = enumerado(ZoneLevel.class, s.nivel(), "Elija el nivel de la zona.");
        Intervention intervencion = enumerado(Intervention.class, s.intervencion(), "Elija una intervención.");
        BigDecimal reduccion = validarReduccion(s);
        int desdeAnio = anio(s.desdeAnio(), "inicial");
        int desdeMes = mes(s.desdeMes(), "inicial");
        int hastaAnio = anio(s.hastaAnio(), "final");
        int hastaMes = mes(s.hastaMes(), "final");
        int desde = desdeAnio * 12 + desdeMes;
        int hasta = hastaAnio * 12 + hastaMes;
        if (desde > hasta) {
            throw invalida("El inicio del período no puede ser posterior a su fin.");
        }
        int meses = hasta - desde + 1;

        Zona zona = zona(nivel, s);
        long historico = repositorio.contarSiniestros(zona.criterios(), desdeAnio, desdeMes, hastaAnio, hastaMes);

        BigDecimal simulado = BigDecimal.valueOf(historico)
            .multiply(CIEN.subtract(reduccion)).divide(CIEN, 2, RoundingMode.HALF_UP);
        BigDecimal diferencia = BigDecimal.valueOf(historico).subtract(simulado).setScale(2, RoundingMode.HALF_UP);
        String periodo = MESES[desdeMes - 1] + " " + desdeAnio + " – " + MESES[hastaMes - 1] + " " + hastaAnio;

        String interpretacion = "Si " + intervencion.frase() + " produjera la reducción del " + num(reduccion)
            + " % que se introdujo como supuesto, el escenario simulado pasaría de " + historico + " a "
            + num(simulado) + " siniestros en la misma zona y en un período de igual duración. Esto equivale a "
            + num(diferencia) + " siniestros menos en la simulación.";
        String aviso = historico == 0
            ? "No hay siniestros registrados en esa zona y período: no hay nada que reducir, el valor simulado es 0."
            : null;
        return new SimulationResult(zona.nombre(), nivel.nombre(), periodo, meses, intervencion.name(),
            intervencion.nombre(), reduccion.stripTrailingZeros(), historico, simulado, diferencia, interpretacion,
            aviso);
    }

    private record Zona(String nombre, FilterCriteria criterios) { }

    private static Zona zona(ZoneLevel nivel, SimulationRequest s) {
        switch (nivel) {
            case RUTA: {
                String ruta = texto(s.ruta());
                if (ruta == null) {
                    throw invalida("Elija la ruta.");
                }
                String numero = ruta.replaceFirst("(?i)^ruta\\s+", "");
                return new Zona("Ruta " + numero,
                    new FilterCriteria(null, null, null, numero, null, null, null, null, null, null, null, null,
                        null, null, null));
            }
            case DISTRITO: {
                String canton = texto(s.canton());
                String distrito = texto(s.distrito());
                if (canton == null || distrito == null) {
                    // los nombres de distrito se repiten entre cantones: hacen falta los dos
                    throw invalida("Elija el cantón y el distrito.");
                }
                return new Zona("Distrito " + distrito + " (cantón " + canton + ")",
                    new FilterCriteria(null, canton, distrito, null, null, null, null, null, null, null, null, null,
                        null, null, null));
            }
            case CANTON: {
                String canton = texto(s.canton());
                if (canton == null) {
                    throw invalida("Elija el cantón.");
                }
                return new Zona("Cantón " + canton,
                    new FilterCriteria(null, canton, null, null, null, null, null, null, null, null, null, null,
                        null, null, null));
            }
            default: {
                String texto = texto(s.provincia());
                if (texto == null) {
                    throw invalida("Elija la provincia.");
                }
                Province provincia = Arrays.stream(Province.values())
                    .filter(p -> norm(Etiquetas.de(p)).equals(norm(texto)) || p.name().equalsIgnoreCase(texto))
                    .findFirst().orElseThrow(() -> invalida("Provincia no válida."));
                return new Zona("Provincia " + Etiquetas.de(provincia),
                    new FilterCriteria(provincia, null, null, null, null, null, null, null, null, null, null, null,
                        null, null, null));
            }
        }
    }

    private static BigDecimal validarReduccion(SimulationRequest s) {
        BigDecimal r = s.reduccion();
        if (r == null) {
            throw invalida("Escriba el porcentaje de reducción.");
        }
        if (r.signum() < 0 || r.compareTo(CIEN) > 0) {
            throw invalida("El porcentaje de reducción debe estar entre 0 y 100.");
        }
        return r;
    }

    private static int anio(Integer valor, String cual) {
        if (valor == null || valor < 1900 || valor > 2100) {
            throw invalida("El año " + cual + " del período debe estar entre 1900 y 2100.");
        }
        return valor;
    }

    private static int mes(Integer valor, String cual) {
        if (valor == null || valor < 1 || valor > 12) {
            throw invalida("El mes " + cual + " del período debe estar entre 1 y 12.");
        }
        return valor;
    }

    private static <E extends Enum<E>> E enumerado(Class<E> tipo, String valor, String mensaje) {
        String t = texto(valor);
        if (t == null) {
            throw invalida(mensaje);
        }
        try {
            return Enum.valueOf(tipo, t.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw invalida(mensaje);
        }
    }

    /** 36.00 → "36"; 4.50 → "4,5" (coma decimal, como se lee en Costa Rica). */
    private static String num(BigDecimal valor) {
        BigDecimal v = valor.stripTrailingZeros();
        return (v.scale() < 0 ? v.setScale(0) : v).toPlainString().replace('.', ',');
    }

    private static String texto(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    private static String norm(String valor) {
        return Normalizer.normalize(valor, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    private static SivcrException invalida(String mensaje) {
        return new SivcrException(Tipo.SOLICITUD_INVALIDA, mensaje);
    }
}
