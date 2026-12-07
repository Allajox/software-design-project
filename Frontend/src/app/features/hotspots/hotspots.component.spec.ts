import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ResultadoHotspot } from '../../core/api/hotspots-api';
import { HotspotsApiService } from '../../core/api/hotspots-api.service';
import { OpcionesPanelService } from '../../core/services/opciones-panel.service';
import { HotspotsComponent } from './hotspots.component';

const r = (location: string, incidents: number, hotSpot: boolean, rule: string, limit: number): ResultadoHotspot => ({
  scale: 'DISTRITO', location, period: '2024-03', incidents, rule, limit, hotSpot,
});
// Ejemplo de la especificación: A=2, B=4, C=6, D=8, E=10
const conteos: [string, number][] = [['A', 2], ['B', 4], ['C', 6], ['D', 8], ['E', 10]];
const fijo = conteos.map(([d, n]) => r(`San José / Central / ${d}`, n, n >= 6, 'Umbral fijo (>= 6 siniestros)', 6));
const percentil = conteos.map(([d, n]) => r(`San José / Central / ${d}`, n, n >= 8, 'Percentil 80 (rango más próximo)', 8));

describe('HotspotsComponent', () => {
  async function abrir() {
    const api = {
      clasificar: vi.fn(async () => fijo),
      comparar: vi.fn(async () => ({ groups: [], first: fijo, second: percentil })),
      excluidos: vi.fn(async () => ({ excluidos: 12 })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: HotspotsApiService, useValue: api },
        { provide: OpcionesPanelService, useValue: { datos: () => ({ anios: [2024], provincias: [] }) } },
      ],
    });
    const fixture = TestBed.createComponent(HotspotsComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    return { api, el };
  }

  it('compara las dos reglas sobre los mismos datos y marca los puntos calientes', async () => {
    const { api, el } = await abrir();
    expect(api.comparar).toHaveBeenCalledTimes(1);
    const texto = el.textContent ?? '';
    expect(texto).toContain('Umbral fijo (>= 6 siniestros)');
    expect(texto).toContain('3 de 5 distritos son puntos calientes'); // C, D, E
    expect(texto).toContain('2 de 5 distritos son puntos calientes'); // D, E
    expect(el.querySelectorAll('.celda').length).toBe(5);
    expect(el.querySelectorAll('.celda.caliente').length).toBe(3);
    // la tabla muestra solo los calientes de alguna regla: C, D y E
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
  });

  it('avisa cuántos registros no se pudieron ubicar', async () => {
    const { el } = await abrir();
    expect(el.querySelector('.aviso')?.textContent).toContain('12');
  });
});
