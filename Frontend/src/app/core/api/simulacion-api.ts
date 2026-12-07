/**
 * Simulación de escenarios (RF-8): tipos de /api/simulation y las reglas del formulario. Aquí no se calcula nada: el
 * servidor cuenta los siniestros y aplica histórico × (1 − porcentaje ÷ 100). El formulario solo comprueba que lo
 * escrito tenga sentido antes de enviarlo; el servidor vuelve a validar.
 */

export type NivelZona = 'RUTA' | 'DISTRITO' | 'CANTON' | 'PROVINCIA';

export interface OpcionApi { id: string; nombre: string; }

export interface ZonasApi {
  provincias: string[];
  cantones: Record<string, string[]>;
  distritos: Record<string, string[]>;
  rutas: string[];
  anios: number[];
}

export interface OpcionesSimulacionApi {
  niveles: OpcionApi[];
  intervenciones: OpcionApi[];
  zonas: ZonasApi;
}

export interface SolicitudSimulacion {
  nivel: NivelZona;
  provincia: string | null;
  canton: string | null;
  distrito: string | null;
  ruta: string | null;
  desdeAnio: number;
  desdeMes: number;
  hastaAnio: number;
  hastaMes: number;
  intervencion: string;
  reduccion: number;
}

export interface ResultadoSimulacion {
  zona: string;
  nivel: string;
  periodo: string;
  meses: number;
  intervencionId: string;
  intervencion: string;
  reduccion: number;
  historico: number;
  simulado: number;
  diferencia: number;
  interpretacion: string;
  aviso: string | null;
}

export interface FormularioSimulacion {
  nivel: NivelZona;
  provincia: string;
  canton: string;
  distrito: string;
  ruta: string;
  desdeAnio: number | null;
  desdeMes: number;
  hastaAnio: number | null;
  hastaMes: number;
  intervencion: string;
  /** Lo que escribió la persona (puede traer coma decimal) */
  reduccion: string;
}

export const MESES_SIMULACION = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre',
  'Diciembre',
] as const;

export const FORMULARIO_VACIO: FormularioSimulacion = {
  nivel: 'RUTA', provincia: '', canton: '', distrito: '', ruta: '',
  desdeAnio: null, desdeMes: 1, hastaAnio: null, hastaMes: 12, intervencion: '', reduccion: '',
};

/** «12,5» o «12.5» → 12.5; texto vacío o no numérico → NaN. */
export function leerPorcentaje(texto: string): number {
  const t = texto.trim().replace(',', '.');
  return t === '' ? Number.NaN : Number(t);
}

/** Primer problema del formulario, en una frase para la persona; null si se puede enviar. */
export function validarSimulacion(f: FormularioSimulacion): string | null {
  switch (f.nivel) {
    case 'RUTA': if (!f.ruta) return 'Elija la ruta.'; break;
    case 'DISTRITO': if (!f.canton || !f.distrito) return 'Elija el cantón y el distrito.'; break;
    case 'CANTON': if (!f.canton) return 'Elija el cantón.'; break;
    case 'PROVINCIA': if (!f.provincia) return 'Elija la provincia.'; break;
  }
  if (f.desdeAnio === null || f.hastaAnio === null) return 'Elija el año inicial y el final del período.';
  if (f.desdeAnio * 12 + f.desdeMes > f.hastaAnio * 12 + f.hastaMes) {
    return 'El inicio del período no puede ser posterior a su fin.';
  }
  if (!f.intervencion) return 'Elija una intervención.';
  const r = leerPorcentaje(f.reduccion);
  if (!Number.isFinite(r)) return 'Escriba el porcentaje de reducción.';
  if (r < 0 || r > 100) return 'El porcentaje de reducción debe estar entre 0 y 100.';
  return null;
}

/** Cuerpo de POST /api/simulation; solo viajan los datos de la zona que corresponden al nivel elegido. */
export function aSolicitud(f: FormularioSimulacion): SolicitudSimulacion {
  return {
    nivel: f.nivel,
    provincia: f.nivel === 'PROVINCIA' ? f.provincia : null,
    canton: f.nivel === 'CANTON' || f.nivel === 'DISTRITO' ? f.canton : null,
    distrito: f.nivel === 'DISTRITO' ? f.distrito : null,
    ruta: f.nivel === 'RUTA' ? f.ruta : null,
    desdeAnio: f.desdeAnio as number,
    desdeMes: f.desdeMes,
    hastaAnio: f.hastaAnio as number,
    hastaMes: f.hastaMes,
    intervencion: f.intervencion,
    reduccion: leerPorcentaje(f.reduccion),
  };
}

/** Cantones que se ofrecen: los de la provincia elegida o, sin provincia, todos. */
export function cantonesDe(zonas: ZonasApi, provincia: string): string[] {
  const lista = provincia ? (zonas.cantones[provincia] ?? []) : Object.values(zonas.cantones).flat();
  return [...new Set(lista)].sort((a, b) => a.localeCompare(b, 'es'));
}
