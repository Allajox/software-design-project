package model;

import enums.Climate;
import enums.Day;
import enums.Gender;
import enums.Province;
import enums.RoadStatus;
import enums.Severity;
import enums.TimeSlot;
import enums.VehycleType;

public class FilterCriteriaCreator {
    private FilterCriteria filtro = FilterCriteria.vacio();

    private Province provincia;
    private String canton;
    private String distrito;
    private String ruta;
    private Integer anio;
    private Integer mes;
    private Day diaSemana;
    private TimeSlot franja;
    private VehycleType tipoVehiculo;
    private Severity severidad;
    private Climate clima;
    private RoadStatus calzada;
    private Integer edadMin;
    private Integer edadMax;
    private Gender genero;

    public FilterCriteriaCreator() {}

    public void setProvincia(Province p) {
        this.provincia = p;
    }

    public void setCanton(String c) {
        this.canton = c;
    }

    public void setDistrito(String d) {
        this.distrito = d;
    }

    public void setRuta(String r) {
        this.ruta = r;
    }

    public void setAnio(Integer a) {
        this.anio = a;
    }

    public void setMes(Integer m) {
        this.mes = m;
    }

    public void setDia(Day d) {
        this.diaSemana = d;
    }

    public void setFranja(TimeSlot f) {
        this.franja = f;
    }

    public void setVehiculo(VehycleType v) {
        this.tipoVehiculo = v;
    }

    public void setSeveridad(Severity s) {
        this.severidad = s;
    }

    public void setClima(Climate c) {
        this.clima = c;
    }

    public void setCalzada(RoadStatus c) {
        this.calzada = c;
    }

    public void setEdad(Integer min, Integer max) {
        this.edadMin = min;
        this.edadMax = max;
    }

    public void setGenero(Gender g) {
        this.genero = g;
    }

    /** Descarta todo lo acumulado: el siguiente resultado es un filtro sin criterios. */
    public void reset() {
        this.provincia = null;
        this.canton = null;
        this.distrito = null;
        this.ruta = null;
        this.anio = null;
        this.mes = null;
        this.diaSemana = null;
        this.franja = null;
        this.tipoVehiculo = null;
        this.severidad = null;
        this.clima = null;
        this.calzada = null;
        this.edadMin = null;
        this.edadMax = null;
        this.genero = null;
        this.filtro = FilterCriteria.vacio();
    }

    public void build() {
        this.filtro = new FilterCriteria(provincia, canton, distrito, ruta, anio, mes, diaSemana,
                franja, tipoVehiculo, severidad, clima, calzada, edadMin, edadMax, genero);
    }

    /** Entrega el filtro armado y deja el creator listo para empezar de nuevo. */
    public FilterCriteria getResult() {
        FilterCriteria result = this.filtro;
        this.reset();
        return result;
    }
}
