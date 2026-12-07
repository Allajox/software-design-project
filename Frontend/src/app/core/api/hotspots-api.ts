import { PALETA } from '../../shared/utils/paleta';

/**
 * Puntos calientes (RF-6) con el servidor: tipos de /api/hotspots y las funciones puras que preparan lo que se dibuja.
 * La clasificación la hace el servidor con el patrón Strategy (umbral fijo o percentil); aquí solo se arman la
 * solicitud y las vistas (mapa de calor y tabla).
 */

export type TipoRegla = 'FIXED' | 'PERCENTILE';

export interface CriteriosHotspots {
  anio: number | null;
  mes: number | null;
  /** Nombre del enum del backend: SAN_JOSE, LIMON… */
  provincia: string | null;
}

export interface SolicitudHotspots {
  criterios: CriteriosHotspots;
  regla: TipoRegla;
  umbral: number | null;
  percentil: number | null;
}

export interface GrupoHotspot {
  scale: string;
  /** «Provincia / cantón / distrito» */
  location: string;
  /** «2024» o «2024-03» */
  period: string;
  incidents: number;
}

export interface ResultadoHotspot extends GrupoHotspot {
  rule: string;
  limit: number;
  hotSpot: boolean;
}

export interface ComparacionHotspots {
  groups: GrupoHotspot[];
  first: ResultadoHotspot[];
  second: ResultadoHotspot[];
}

export interface ExclusionApi { excluidos: number; }

export interface FormularioHotspots {
  anio: number | null;
  mes: number | null;
  provincia: string;
  /** 'AMBAS' ejecuta las dos reglas sobre los mismos datos */
  regla: TipoRegla | 'AMBAS';
  /** Lo que escribió la persona; vacío = el valor predefinido del servidor */
  umbral: string;
  percentil: string;
}

export const FORMULARIO_HOTSPOTS: FormularioHotspots = {
  anio: null, mes: null, provincia: '', regla: 'AMBAS', umbral: '', percentil: '',
};

function entero(texto: string): number {
  const t = texto.trim();
  return t === '' ? Number.NaN : Number(t);
}

/** Primer problema del formulario; null si se puede enviar. */
export function validarHotspots(f: FormularioHotspots): string | null {
  if (f.mes !== null && f.anio === null) return 'Para elegir un mes, elija también el año.';
  if (f.regla !== 'PERCENTILE' && f.umbral.trim() !== '') {
    const u = entero(f.umbral);
    if (!Number.isInteger(u) || u < 1) return 'El umbral debe ser un número entero de 1 o más.';
  }
  if (f.regla !== 'FIXED' && f.percentil.trim() !== '') {
    const p = entero(f.percentil);
    if (!Number.isInteger(p) || p < 1 || p > 100) return 'El percentil debe ser un número entero entre 1 y 100.';
  }
  return null;
}

/** Cuerpo de POST /api/hotspots/*; `regla` solo importa en /classify (en /compare se usan las dos). */
export function aSolicitudHotspots(f: FormularioHotspots): SolicitudHotspots {
  const u = entero(f.umbral);
  const p = entero(f.percentil);
  return {
    criterios: { anio: f.anio, mes: f.anio === null ? null : f.mes, provincia: f.provincia || null },
    regla: f.regla === 'PERCENTILE' ? 'PERCENTILE' : 'FIXED',
    umbral: Number.isFinite(u) ? u : null,
    percentil: Number.isFinite(p) ? p : null,
  };
}

export interface UbicacionPartes { provincia: string; canton: string; distrito: string; }

/** «San José / Escazú / San Rafael» → sus tres partes. */
export function partesUbicacion(location: string): UbicacionPartes {
  const [provincia = '', canton = '', ...resto] = location.split(' / ');
  return { provincia, canton, distrito: resto.join(' / ') };
}

/** Períodos distintos, del más antiguo al más reciente. */
export function periodosDe(resultados: readonly { period: string }[]): string[] {
  return [...new Set(resultados.map((r) => r.period))].sort();
}

export interface CeldaMapa { distrito: string; incidentes: number; caliente: boolean; paso: number; }
export interface BloqueCanton { canton: string; celdas: CeldaMapa[]; }
export interface BloqueProvincia { provincia: string; cantones: BloqueCanton[]; }

/** Tramo de color (0 a pasos−1) según el valor frente al máximo; -1 si no hay siniestros. */
export function pasoDeColor(valor: number, maximo: number, pasos = PALETA.secuencial.length): number {
  if (valor <= 0 || maximo <= 0) return -1;
  return Math.min(pasos - 1, Math.ceil((valor / maximo) * pasos) - 1);
}

/**
 * Los distritos de un período agrupados por provincia y cantón, de mayor a menor cantidad dentro de cada cantón, y los
 * cantones con más siniestros primero. Es la base del mapa de calor: cada distrito es una celda.
 */
export function armarMapa(resultados: readonly ResultadoHotspot[], periodo: string): BloqueProvincia[] {
  const delPeriodo = resultados.filter((r) => r.period === periodo);
  const maximo = Math.max(0, ...delPeriodo.map((r) => r.incidents));
  const porProvincia = new Map<string, Map<string, CeldaMapa[]>>();
  for (const r of delPeriodo) {
    const { provincia, canton, distrito } = partesUbicacion(r.location);
    const cantones = porProvincia.get(provincia) ?? new Map<string, CeldaMapa[]>();
    const celdas = cantones.get(canton) ?? [];
    celdas.push({ distrito, incidentes: r.incidents, caliente: r.hotSpot, paso: pasoDeColor(r.incidents, maximo) });
    cantones.set(canton, celdas);
    porProvincia.set(provincia, cantones);
  }
  const suma = (c: BloqueCanton): number => c.celdas.reduce((a, x) => a + x.incidentes, 0);
  return [...porProvincia.entries()]
    .map(([provincia, cantones]) => ({
      provincia,
      cantones: [...cantones.entries()]
        .map(([canton, celdas]) => ({ canton, celdas: [...celdas].sort((a, b) => b.incidentes - a.incidentes) }))
        .sort((a, b) => suma(b) - suma(a)),
    }))
    .sort((a, b) => a.provincia.localeCompare(b.provincia, 'es'));
}

export interface ResumenPeriodo { total: number; calientes: number; limite: number | null; }

/** Cuántos distritos hay en el período, cuántos quedaron como punto caliente y qué límite usó la regla. */
export function resumirPeriodo(resultados: readonly ResultadoHotspot[], periodo: string): ResumenPeriodo {
  const delPeriodo = resultados.filter((r) => r.period === periodo);
  return {
    total: delPeriodo.length,
    calientes: delPeriodo.filter((r) => r.hotSpot).length,
    limite: delPeriodo[0]?.limit ?? null,
  };
}
