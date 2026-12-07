import { Component, computed, inject, signal } from '@angular/core';
import { SimulacionApiService } from '../../core/api/simulacion-api.service';
import { mensajeDeError } from '../../core/api/errores-api';
import {
  FORMULARIO_VACIO, FormularioSimulacion, MESES_SIMULACION, NivelZona, OpcionesSimulacionApi, ResultadoSimulacion,
  aSolicitud, cantonesDe, validarSimulacion,
} from '../../core/api/simulacion-api';

/** Cuántos escenarios se pueden comparar a la vez */
const MAX_ESCENARIOS = 8;

/**
 * Simulación de escenarios (RF-8). La persona elige zona, período, intervención y el porcentaje de reducción que
 * supone; el servidor cuenta los siniestros históricos y calcula el escenario. Cada cálculo se agrega a una tabla para
 * compararlos (por ejemplo 10 % y 20 %, o dos intervenciones). Nada se guarda: los registros históricos no cambian.
 */
@Component({
  selector: 'app-simulador',
  templateUrl: './simulador.component.html',
  styleUrl: './simulador.component.scss',
})
export class SimuladorComponent {
  private readonly api = inject(SimulacionApiService);

  protected readonly meses = MESES_SIMULACION;
  protected readonly opciones = signal<OpcionesSimulacionApi | null>(null);
  protected readonly formulario = signal<FormularioSimulacion>({ ...FORMULARIO_VACIO });
  protected readonly escenarios = signal<ResultadoSimulacion[]>([]);
  protected readonly cargando = signal(false);
  protected readonly calculando = signal(false);
  /** Frase para la persona si algo falló (null = sin problema) */
  protected readonly error = signal<string | null>(null);
  protected readonly intentado = signal(false);

  protected readonly problema = computed(() => validarSimulacion(this.formulario()));
  protected readonly ultimo = computed(() => this.escenarios().at(-1) ?? null);
  protected readonly cantones = computed(() => {
    const o = this.opciones();
    // los nombres de cantón no se repiten entre provincias: basta con ofrecer todos
    return o ? cantonesDe(o.zonas, '') : [];
  });
  protected readonly distritos = computed(() => this.opciones()?.zonas.distritos[this.formulario().canton] ?? []);
  protected readonly hayVarias = computed(() => new Set(this.escenarios().map((e) => e.intervencionId)).size > 1);

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);
    try {
      this.opciones.set(await this.api.opciones());
    } catch (e) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  private cambiar(parcial: Partial<FormularioSimulacion>): void {
    this.formulario.update((f) => ({ ...f, ...parcial }));
  }

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement | HTMLSelectElement).value;
  }
  protected cambiarNivel(ev: Event): void {
    this.cambiar({ nivel: this.valor(ev) as NivelZona, provincia: '', canton: '', distrito: '', ruta: '' });
  }
  protected cambiarCanton(ev: Event): void {
    this.cambiar({ canton: this.valor(ev), distrito: '' });
  }
  protected cambiarAnio(cual: 'desdeAnio' | 'hastaAnio', ev: Event): void {
    const v = this.valor(ev);
    this.cambiar({ [cual]: v === '' ? null : Number(v) });
  }
  protected cambiarMes(cual: 'desdeMes' | 'hastaMes', ev: Event): void {
    this.cambiar({ [cual]: Number(this.valor(ev)) });
  }

  protected async simular(): Promise<void> {
    this.intentado.set(true);
    if (this.problema() !== null || this.calculando()) return;
    this.calculando.set(true);
    this.error.set(null);
    try {
      const r = await this.api.simular(aSolicitud(this.formulario()));
      this.escenarios.update((lista) => [...lista, r].slice(-MAX_ESCENARIOS));
    } catch (e) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.calculando.set(false);
    }
  }

  protected quitar(indice: number): void {
    this.escenarios.update((lista) => lista.filter((_, i) => i !== indice));
  }
  protected limpiar(): void {
    this.escenarios.set([]);
  }

  /** 36 → «36»; 6,125 → «6,13» (coma decimal, hasta dos decimales) */
  protected cifra(n: number): string {
    return new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 }).format(n);
  }
}
