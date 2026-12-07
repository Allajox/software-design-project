import { describe, expect, it } from 'vitest';
import {
  FORMULARIO_VACIO, FormularioSimulacion, ZonasApi, aSolicitud, cantonesDe, leerPorcentaje, validarSimulacion,
} from './simulacion-api';

const completo: FormularioSimulacion = {
  ...FORMULARIO_VACIO, ruta: 'Ruta 27', desdeAnio: 2025, desdeMes: 1, hastaAnio: 2025, hastaMes: 3,
  intervencion: 'SENALIZACION', reduccion: '10',
};

describe('formulario de simulación', () => {
  it('acepta un formulario completo', () => {
    expect(validarSimulacion(completo)).toBeNull();
  });

  it('pide la zona que corresponde al nivel', () => {
    expect(validarSimulacion({ ...completo, ruta: '' })).toBe('Elija la ruta.');
    expect(validarSimulacion({ ...completo, nivel: 'DISTRITO', canton: 'Central' })).toBe('Elija el cantón y el distrito.');
    expect(validarSimulacion({ ...completo, nivel: 'CANTON' })).toBe('Elija el cantón.');
    expect(validarSimulacion({ ...completo, nivel: 'PROVINCIA' })).toBe('Elija la provincia.');
  });

  it('rechaza un período al revés o incompleto', () => {
    expect(validarSimulacion({ ...completo, desdeAnio: null })).toMatch(/año inicial/);
    expect(validarSimulacion({ ...completo, desdeMes: 6, hastaMes: 2 })).toMatch(/posterior/);
    expect(validarSimulacion({ ...completo, desdeAnio: 2024, desdeMes: 12, hastaAnio: 2025, hastaMes: 1 })).toBeNull();
  });

  it('exige intervención y un porcentaje entre 0 y 100', () => {
    expect(validarSimulacion({ ...completo, intervencion: '' })).toBe('Elija una intervención.');
    expect(validarSimulacion({ ...completo, reduccion: '' })).toMatch(/Escriba/);
    expect(validarSimulacion({ ...completo, reduccion: 'abc' })).toMatch(/Escriba/);
    expect(validarSimulacion({ ...completo, reduccion: '-1' })).toMatch(/entre 0 y 100/);
    expect(validarSimulacion({ ...completo, reduccion: '101' })).toMatch(/entre 0 y 100/);
    expect(validarSimulacion({ ...completo, reduccion: '0' })).toBeNull();
    expect(validarSimulacion({ ...completo, reduccion: '100' })).toBeNull();
  });

  it('entiende la coma decimal', () => {
    expect(leerPorcentaje('12,5')).toBe(12.5);
    expect(leerPorcentaje(' 20 ')).toBe(20);
    expect(leerPorcentaje('')).toBeNaN();
  });

  it('envía solo la zona del nivel elegido', () => {
    const lleno = { ...completo, provincia: 'San José', canton: 'Central', distrito: 'Carmen', ruta: 'Ruta 27' };
    expect(aSolicitud(lleno)).toMatchObject({ nivel: 'RUTA', ruta: 'Ruta 27', canton: null, distrito: null, provincia: null, reduccion: 10 });
    expect(aSolicitud({ ...lleno, nivel: 'DISTRITO' })).toMatchObject({ canton: 'Central', distrito: 'Carmen', ruta: null, provincia: null });
    expect(aSolicitud({ ...lleno, nivel: 'PROVINCIA' })).toMatchObject({ provincia: 'San José', canton: null });
  });

  it('ofrece los cantones de la provincia, o todos sin provincia', () => {
    const zonas: ZonasApi = {
      provincias: ['San José', 'Cartago'], rutas: [], anios: [],
      cantones: { 'San José': ['Escazú', 'Central'], Cartago: ['Paraíso'] }, distritos: {},
    };
    expect(cantonesDe(zonas, 'San José')).toEqual(['Central', 'Escazú']);
    expect(cantonesDe(zonas, '')).toEqual(['Central', 'Escazú', 'Paraíso']);
    expect(cantonesDe(zonas, 'Limón')).toEqual([]);
  });
});
