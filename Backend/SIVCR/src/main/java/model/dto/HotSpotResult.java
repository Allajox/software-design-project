package model.dto;

/**
 * @param scale     escala geográfica ("DISTRITO")
 * @param location  ubicación legible: "provincia / cantón / distrito"
 * @param period    período analizado, por ejemplo "2024" o "2024-03"
 * @param incidents valor calculado: siniestros VALIDO del grupo
 * @param rule      nombre de la regla aplicada
 * @param limit     límite que usó la regla (el umbral fijo, o el valor del percentil calculado) <- esto es para ver quienes quedaron fuera y porque
 * @param hotSpot   true si el grupo se clasificó como punto caliente
 * esta guia fue generada por IA 
*/
public record HotSpotResult(String scale, String location, String period, long incidents,
                            String rule, double limit, boolean hotSpot) {

    /** Crea el resultado de un grupo a partir de lo que decidió la regla. */
    public static HotSpotResult of(HotSpotGroup group, String rule, double limit, boolean hotSpot) {
        return new HotSpotResult(group.scale(), group.location(), group.period(),
                group.incidents(), rule, limit, hotSpot);
    }
}