import { describe, expect, it } from 'vitest';
import {
  FORMULARIO_HOTSPOTS, ResultadoHotspot, armarMapa, aSolicitudHotspots, partesUbicacion, pasoDeColor, periodosDe,
  resumirPeriodo, validarHotspots,
} from './hotspots-api';

const r = (location: string, incidents: number, hotSpot: boolean, period = '2024'): ResultadoHotspot => ({
  scale: 'DISTRITO', location, period, incidents, rule: 'Umbral fijo (>= 6 siniestros)', limit: 6, hotSpot,
});

// El ejemplo de la especificación: A=2, B=4, C=6, D=8, E=10 con umbral 6 → C, D y E
const EJEMPLO = [
  r('San José / Central / A', 2, false), r('San José / Central / B', 4, false), r('San José / Central / C', 6, true),
  r('San José / Escazú / D', 8, true), r('San José / Escazú / E', 10, true),
];

describe('formulario de puntos calientes', () => {
  it('acepta el formulario por defecto (ambas reglas, valores del servidor)', () => {
    expect(validarHotspots(FORMULARIO_HOTSPOTS)).toBeNull();
  });

  it('un mes necesita su año', () => {
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, mes: 3 })).toMatch(/también el año/);
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, anio: 2024, mes: 3 })).toBeNull();
  });

  it('valida umbral y percentil solo si la regla los usa', () => {
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, umbral: '0' })).toMatch(/umbral/);
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, umbral: '2,5' })).toMatch(/umbral/);
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, percentil: '101' })).toMatch(/percentil/);
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, regla: 'PERCENTILE', umbral: 'x' })).toBeNull();
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, regla: 'FIXED', percentil: 'x' })).toBeNull();
    expect(validarHotspots({ ...FORMULARIO_HOTSPOTS, umbral: '6', percentil: '80' })).toBeNull();
  });

  it('arma la solicitud: vacío significa valor predefinido y sin año no viaja el mes', () => {
    expect(aSolicitudHotspots(FORMULARIO_HOTSPOTS)).toEqual({
      criterios: { anio: null, mes: null, provincia: null }, regla: 'FIXED', umbral: null, percentil: null,
    });
    const s = aSolicitudHotspots({ ...FORMULARIO_HOTSPOTS, anio: 2024, mes: 3, provincia: 'SAN_JOSE', regla: 'PERCENTILE', umbral: '6', percentil: '80' });
    expect(s).toEqual({ criterios: { anio: 2024, mes: 3, provincia: 'SAN_JOSE' }, regla: 'PERCENTILE', umbral: 6, percentil: 80 });
  });
});

describe('mapa de calor', () => {
  it('separa la ubicación en provincia, cantón y distrito', () => {
    expect(partesUbicacion('San José / Escazú / San Rafael')).toEqual({ provincia: 'San José', canton: 'Escazú', distrito: 'San Rafael' });
  });

  it('reparte el color en tramos del máximo y deja sin color el cero', () => {
    expect(pasoDeColor(0, 10)).toBe(-1);
    expect(pasoDeColor(1, 10)).toBe(0);
    expect(pasoDeColor(10, 10)).toBe(6);
    expect(pasoDeColor(99, 10)).toBe(6);
  });

  it('agrupa por provincia y cantón y marca los puntos calientes', () => {
    const mapa = armarMapa(EJEMPLO, '2024');
    expect(mapa).toHaveLength(1);
    // Escazú suma 18 y Central 12: el cantón con más siniestros va primero
    expect(mapa[0].cantones.map((c) => c.canton)).toEqual(['Escazú', 'Central']);
    expect(mapa[0].cantones[0].celdas.map((c) => [c.distrito, c.caliente])).toEqual([['E', true], ['D', true]]);
    expect(mapa[0].cantones[1].celdas.map((c) => c.distrito)).toEqual(['C', 'B', 'A']);
    expect(mapa[0].cantones[0].celdas[0].paso).toBe(6);
  });

  it('solo toma el período pedido', () => {
    const dos = [...EJEMPLO, r('Cartago / Paraíso / F', 3, false, '2025')];
    expect(armarMapa(dos, '2025')[0].provincia).toBe('Cartago');
    expect(armarMapa(dos, '2023')).toEqual([]);
    expect(periodosDe(dos)).toEqual(['2024', '2025']);
  });

  it('resume el período con el ejemplo de la especificación', () => {
    expect(resumirPeriodo(EJEMPLO, '2024')).toEqual({ total: 5, calientes: 3, limite: 6 });
    expect(resumirPeriodo(EJEMPLO, '2030')).toEqual({ total: 0, calientes: 0, limite: null });
  });
});
