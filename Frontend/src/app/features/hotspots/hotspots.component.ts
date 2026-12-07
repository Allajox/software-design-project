import { Component, computed, inject, signal } from '@angular/core';
import { MESES_API, PROVINCIAS_API } from '../../core/api/etiquetas-api';
import { mensajeDeError } from '../../core/api/errores-api';
import {
  BloqueProvincia, FORMULARIO_HOTSPOTS, FormularioHotspots, ResultadoHotspot, TipoRegla, aSolicitudHotspots,
  armarMapa, partesUbicacion, periodosDe, resumirPeriodo, validarHotspots,
} from '../../core/api/hotspots-api';
import { HotspotsApiService } from '../../core/api/hotspots-api.service';
import { OpcionesPanelService } from '../../core/services/opciones-panel.service';
import { PALETA } from '../../shared/utils/paleta';
import { fmtEntero } from '../../shared/utils/formato';

/** Lo que se muestra de cada regla aplicada */
interface Corrida {
  tipo: TipoRegla;
  resultados: ResultadoHotspot[];
}

/**
 * Puntos calientes (RF-6). El servidor agrupa los siniestros por distrito y período y los clasifica con la regla
 * elegida (Strategy: umbral fijo o percentil); aquí se elige el filtro y la regla y se muestra el mapa de calor
 * (cada distrito es una celda, más oscuro = más siniestros, borde marcado = punto caliente) y la tabla con ubicación,
 * escala, período, valor, regla, límite y clasificación.
 */
@Component({
  selector: 'app-hotspots',
  templateUrl: './hotspots.component.html',
  styleUrl: './hotspots.component.scss',
})
export class HotspotsComponent {
  private readonly api = inject(HotspotsApiService);
  private readonly opciones = inject(OpcionesPanelService);

  protected readonly provincias = PROVINCIAS_API;
  protected readonly meses = MESES_API;
  protected readonly paleta = PALETA;
  protected readonly fmt = fmtEntero;
  protected readonly anios = computed(() => this.opciones.datos().anios);

  protected readonly formulario = signal<FormularioHotspots>({ ...FORMULARIO_HOTSPOTS });
  protected readonly corridas = signal<Corrida[]>([]);
  protected readonly excluidos = signal<number | null>(null);
  protected readonly periodo = signal<string>('');
  protected readonly soloCalientes = signal(true);
  protected readonly cargando = signal(false);
  protected readonly intentado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly listo = signal(false);

  protected readonly problema = computed(() => validarHotspots(this.formulario()));
  protected readonly periodos = computed(() => periodosDe(this.corridas()[0]?.resultados ?? []));
  /** Mapa y resumen salen de la primera regla (con «ambas» se muestran las dos columnas de clasificación) */
  protected readonly mapa = computed<BloqueProvincia[]>(() => {
    const c = this.corridas()[0];
    return c ? armarMapa(c.resultados, this.periodo()) : [];
  });
  protected readonly resumenes = computed(() =>
    this.corridas().map((c) => ({ tipo: c.tipo, nombre: c.resultados[0]?.rule ?? '', ...resumirPeriodo(c.resultados, this.periodo()) })),
  );
  protected readonly filas = computed(() => {
    const [a, b] = this.corridas();
    if (!a) return [];
    const mapaB = new Map((b?.resultados ?? []).map((r) => [r.location + '|' + r.period, r]));
    return a.resultados
      .filter((r) => r.period === this.periodo())
      .map((r) => ({ ...r, ...partesUbicacion(r.location), segunda: mapaB.get(r.location + '|' + r.period) ?? null }))
      .filter((f) => !this.soloCalientes() || f.hotSpot || f.segunda?.hotSpot)
      .sort((x, y) => y.incidents - x.incidents || x.location.localeCompare(y.location, 'es'));
  });

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement | HTMLSelectElement).value;
  }
  protected cambiar(parcial: Partial<FormularioHotspots>): void {
    this.formulario.update((f) => ({ ...f, ...parcial }));
  }
  protected cambiarAnio(ev: Event): void {
    const v = this.valor(ev);
    this.cambiar({ anio: v === '' ? null : Number(v), mes: null });
  }
  protected cambiarMes(ev: Event): void {
    const v = this.valor(ev);
    this.cambiar({ mes: v === '' ? null : Number(v) });
  }

  protected async clasificar(): Promise<void> {
    this.intentado.set(true);
    if (this.problema() !== null || this.cargando()) return;
    this.cargando.set(true);
    this.error.set(null);
    const f = this.formulario();
    const solicitud = aSolicitudHotspots(f);
    try {
      const [corridas, excl] = await Promise.all([this.ejecutar(f.regla, solicitud), this.api.excluidos(solicitud)]);
      this.corridas.set(corridas);
      this.excluidos.set(excl.excluidos);
      const periodos = periodosDe(corridas[0]?.resultados ?? []);
      this.periodo.set(periodos.at(-1) ?? '');
      this.listo.set(true);
    } catch (e) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  private async ejecutar(regla: FormularioHotspots['regla'], s: ReturnType<typeof aSolicitudHotspots>): Promise<Corrida[]> {
    if (regla === 'AMBAS') {
      const c = await this.api.comparar(s);
      return [{ tipo: 'FIXED', resultados: c.first }, { tipo: 'PERCENTILE', resultados: c.second }];
    }
    return [{ tipo: regla, resultados: await this.api.clasificar({ ...s, regla }) }];
  }

  protected fondo(paso: number): string {
    return paso < 0 ? PALETA.vacio : PALETA.secuencial[paso];
  }
  protected texto(paso: number): string {
    return paso >= 4 ? '#ffffff' : '#0b0b0b';
  }
}
