import { CuentaPublica, RolOpcion } from './usuarios.models';
import {
  FILTRO_CUENTAS_VACIO, enteroAleatorio, filtrarCuentas, generarContrasena, normalizarCorreo, normalizarNombre,
  ordenarCuentas, requisitosContrasena, resumirCuentas, validarContrasena, validarCorreo, validarFormulario,
  validarNombre,
} from './usuarios';

const AHORA = '2026-11-05T12:00:00.000Z';
const cuenta = (p: Partial<CuentaPublica> & { id: number }): CuentaPublica => ({
  nombre: `Persona ${p.id}`, correo: `p${p.id}@sivcr.go.cr`, rol: 'CONSULTOR_PUBLICO', rolNombre: 'Consultor Público',
  activo: true, creadoEn: AHORA, ...p,
});

describe('Gestión de usuarios (RF-9)', () => {
  describe('normalizar', () => {
    it('el nombre pierde espacios dobles, de los bordes y caracteres de control', () => {
      expect(normalizarNombre('  Ana   María \n Pérez\u0007 ')).toBe('Ana María Pérez');
    });
    it('el correo se guarda en minúsculas y sin espacios', () => {
      expect(normalizarCorreo('  ANA@Sivcr.GO.cr ')).toBe('ana@sivcr.go.cr');
    });
  });

  describe('validarNombre', () => {
    it('acepta nombres reales, con tildes y ñ', () => {
      for (const n of ['Ana', 'José Núñez', 'María de los Ángeles Chaves']) expect(validarNombre(n)).toBeNull();
    });
    it('rechaza vacío, muy corto, muy largo y sin letras', () => {
      expect(validarNombre('   ')).toMatch(/obligatorio/);
      expect(validarNombre('Al')).toMatch(/al menos 3/);
      expect(validarNombre('x'.repeat(61))).toMatch(/60/);
      expect(validarNombre('12345')).toMatch(/letras/);
    });
  });

  describe('validarCorreo', () => {
    const existentes = [cuenta({ id: 1, correo: 'ana@sivcr.go.cr' }), cuenta({ id: 2, correo: 'luis@sivcr.go.cr' })];

    it('acepta un correo normal', () => {
      expect(validarCorreo('nuevo@institucion.go.cr', existentes)).toBeNull();
    });
    it('rechaza lo que no parece un correo', () => {
      for (const malo of ['', 'sin-arroba', 'a@b', 'a@@b.cr', 'con espacio@x.cr', '@x.cr', 'a@.cr']) {
        expect(validarCorreo(malo, existentes), malo).not.toBeNull();
      }
    });
    it('detecta repetidos sin importar mayúsculas ni espacios', () => {
      expect(validarCorreo('  ANA@sivcr.go.cr ', existentes)).toMatch(/Ya existe/);
    });
    it('al editar, el correo de la propia cuenta no cuenta como repetido, el de otra sí', () => {
      expect(validarCorreo('ana@sivcr.go.cr', existentes, 1)).toBeNull();
      expect(validarCorreo('luis@sivcr.go.cr', existentes, 1)).toMatch(/Ya existe/);
    });
    it('rechaza correos de más de 100 caracteres', () => {
      expect(validarCorreo('a'.repeat(95) + '@x.cr', existentes)).toBeNull(); // 100 justos: se permite
      expect(validarCorreo('a'.repeat(96) + '@x.cr', existentes)).toMatch(/100/); // 101: no
    });
  });

  describe('contraseña', () => {
    it('acepta una que cumple todo, incluidas las de demostración', () => {
      for (const c of ['Admin123', 'Analista123', 'Consulta123', 'Ñandú2026x']) expect(validarContrasena(c), c).toBeNull();
    });
    it('rechaza las que no cumplen y dice qué falta', () => {
      expect(validarContrasena('')).toMatch(/obligatoria/);
      for (const mala of ['Ab1', 'abcdefgh1', 'ABCDEFGH1', 'Abcdefghi']) expect(validarContrasena(mala), mala).toMatch(/al menos 8/);
      expect(validarContrasena('Aa1' + 'x'.repeat(70))).toMatch(/64/);
    });
    it('requisitosContrasena marca cada condición por separado', () => {
      const estado = (c: string) => Object.fromEntries(requisitosContrasena(c).map((r) => [r.id, r.cumple]));
      expect(estado('')).toEqual({ largo: false, mayuscula: false, minuscula: false, numero: false });
      expect(estado('abc')).toEqual({ largo: false, mayuscula: false, minuscula: true, numero: false });
      expect(estado('Abcdefg1')).toEqual({ largo: true, mayuscula: true, minuscula: true, numero: true });
    });
  });

  describe('validarFormulario', () => {
    const cuentas = [cuenta({ id: 1, correo: 'ana@sivcr.go.cr' })];
    const valido = { nombre: 'Nueva Persona', correo: 'nueva@sivcr.go.cr', rol: 'ANALISTA_TRANSITO', contrasena: 'Clave1234' };

    it('un formulario correcto no tiene errores', () => {
      expect(validarFormulario(valido, { cuentas })).toEqual({});
    });
    it('al crear la contraseña es obligatoria', () => {
      expect(validarFormulario({ ...valido, contrasena: '' }, { cuentas }).contrasena).toMatch(/obligatoria/);
    });
    it('al editar, la contraseña vacía significa «no cambiarla», pero si se escribe debe cumplir', () => {
      expect(validarFormulario({ ...valido, contrasena: '' }, { cuentas, idEditando: 1 })).toEqual({});
      expect(validarFormulario({ ...valido, contrasena: 'corta' }, { cuentas, idEditando: 1 }).contrasena).toBeDefined();
    });
    it('reúne todos los errores a la vez (el rol que se acepta lo decide el servidor: aquí solo debe haber uno elegido)', () => {
      const e = validarFormulario({ nombre: '', correo: 'x', rol: '', contrasena: '' }, { cuentas });
      expect(Object.keys(e).sort()).toEqual(['contrasena', 'correo', 'nombre', 'rol']);
    });
  });

  describe('generarContrasena', () => {
    /** Generador repetible para la prueba */
    const semilla = (s: number) => () => {
      let x = s;
      return (max: number) => {
        x = (x * 1103515245 + 12345) % 2147483648;
        return x % max;
      };
    };

    it('siempre cumple la política, con 200 secuencias distintas', () => {
      for (let s = 1; s <= 200; s++) {
        const c = generarContrasena(semilla(s)());
        expect(validarContrasena(c), c).toBeNull();
        expect(c).toHaveLength(12);
      }
    });
    it('no usa caracteres que se confunden al dictarlos (0, O, 1, l, I)', () => {
      for (let s = 1; s <= 200; s++) expect(generarContrasena(semilla(s)())).not.toMatch(/[0O1lI]/);
    });
    it('respeta el largo pedido pero nunca baja del mínimo de la política', () => {
      expect(generarContrasena(semilla(7)(), 16)).toHaveLength(16);
      expect(generarContrasena(semilla(7)(), 3)).toHaveLength(8);
    });
    it('con otra secuencia da otra contraseña', () => {
      expect(generarContrasena(semilla(1)())).not.toBe(generarContrasena(semilla(2)()));
    });
  });

  describe('buscar, ordenar y resumir', () => {
    const lista = [
      cuenta({ id: 1, nombre: 'José Núñez', correo: 'jose@sivcr.go.cr', rol: 'ADMIN' }),
      cuenta({ id: 2, nombre: 'Ana Zúñiga', correo: 'ana@otra.cr', rol: 'ANALISTA_TRANSITO' }),
      cuenta({ id: 3, nombre: 'Beatriz Mora', correo: 'bea@sivcr.go.cr', activo: false }),
    ];

    it('sin filtros devuelve todo', () => {
      expect(filtrarCuentas(lista, FILTRO_CUENTAS_VACIO)).toHaveLength(3);
    });
    it('el texto busca en nombre y correo, sin importar tildes ni mayúsculas', () => {
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, texto: 'JOSE' }).map((c) => c.id)).toEqual([1]);
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, texto: 'zuniga' }).map((c) => c.id)).toEqual([2]);
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, texto: '@otra' }).map((c) => c.id)).toEqual([2]);
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, texto: 'xyz' })).toEqual([]);
    });
    it('filtra por rol y por estado, y combina todo con «y»', () => {
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, rol: 'ADMIN' }).map((c) => c.id)).toEqual([1]);
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, estado: 'desactivados' }).map((c) => c.id)).toEqual([3]);
      expect(filtrarCuentas(lista, { ...FILTRO_CUENTAS_VACIO, estado: 'activos' }).map((c) => c.id)).toEqual([1, 2]);
      expect(filtrarCuentas(lista, { texto: 'sivcr', rol: 'CONSULTOR_PUBLICO', estado: 'activos' })).toEqual([]);
    });
    it('ordena por nombre en español (Ángel antes que Beatriz) sin cambiar la lista original', () => {
      const orig = [cuenta({ id: 1, nombre: 'Beatriz' }), cuenta({ id: 2, nombre: 'Ángel' }), cuenta({ id: 3, nombre: 'Carlos' })];
      expect(ordenarCuentas(orig).map((c) => c.nombre)).toEqual(['Ángel', 'Beatriz', 'Carlos']);
      expect(orig[0].nombre).toBe('Beatriz');
    });
    it('el resumen cuenta activas por rol (en el orden que da el servidor) y desactivadas aparte', () => {
      const roles: RolOpcion[] = [
        { id: 'ADMIN', nombre: 'Administrador', descripcion: '', porDefecto: false },
        { id: 'ANALISTA_TRANSITO', nombre: 'Analista de Tránsito', descripcion: '', porDefecto: false },
        { id: 'CONSULTOR_PUBLICO', nombre: 'Consultor Público', descripcion: '', porDefecto: true },
      ];
      expect(resumirCuentas(lista, roles)).toEqual({
        total: 3, activas: 2, desactivadas: 1,
        activasPorRol: [
          { id: 'ADMIN', nombre: 'Administrador', activas: 1 },
          { id: 'ANALISTA_TRANSITO', nombre: 'Analista de Tránsito', activas: 1 },
          { id: 'CONSULTOR_PUBLICO', nombre: 'Consultor Público', activas: 0 },
        ],
      });
      expect(resumirCuentas([], roles).total).toBe(0);
      expect(resumirCuentas(lista, []).activasPorRol).toEqual([]); // sin roles aún (no cargaron), no inventa ninguno
    });
  });

  describe('enteroAleatorio', () => {
    it('siempre cae dentro del rango pedido', () => {
      for (let i = 0; i < 200; i++) {
        const n = enteroAleatorio(7);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThan(7);
      }
    });
  });
});
