package controller;

import enums.Climate;
import enums.Day;
import enums.Gender;
import enums.Province;
import enums.RoadStatus;
import enums.Severity;
import enums.TimeSlot;
import enums.VehycleType;
import model.FilterCriteria;

public record FilterParams(Province provincia, String canton, String distrito, String ruta,
                           Integer anio, Integer mes, Day dia, TimeSlot franja,
                           VehycleType tipoVehiculo, Severity severidad, Climate clima,
                           RoadStatus calzada, Integer edadMin, Integer edadMax, Gender genero) {

    public FilterCriteria toCriteria() {
        check("anio", anio, 1900, 2100);
        check("mes", mes, 1, 12);
        check("edadMin", edadMin, 0, 120);
        check("edadMax", edadMax, 0, 120);
        if (edadMin != null && edadMax != null && edadMin > edadMax) {
            throw new IllegalArgumentException("edadMin no puede ser mayor que edadMax");
        }

        // el record normaliza 0 y texto en blanco a «sin filtro»
        return new FilterCriteria(provincia, canton, distrito, ruta, anio, mes, dia, franja,
                tipoVehiculo, severidad, clima, calzada, edadMin, edadMax, genero);
    }

    private static void check(String name, Integer v, int min, int max) {
        if (v != null && (v < min || v > max)) {
            throw new IllegalArgumentException(name + " fuera de rango");
        }
    }
}