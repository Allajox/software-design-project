import { PERMISOS } from '../core/config/permisos.config';
import { SeccionMenu } from './menu.models';

/** Las pantallas de predicción aún no tienen endpoint: trabajan con datos de demostración y se marcan «Demo» en el menú */
const DEMO = true;

/**
 * Definición del menú lateral. Para agregar una pantalla nueva:
 *   1) agrega aquí el ítem, 2) agrega su ruta en app.routes.ts con el mismo permiso.
 */
export const MENU: SeccionMenu[] = [
  {
    titulo: 'Análisis',
    items: [
      { ruta: 'dashboard', etiqueta: 'Dashboard', icono: 'dashboard', permiso: PERMISOS.dashboardVer, fase: 1 },
      { ruta: 'registros', etiqueta: 'Explorador de registros', icono: 'tabla', permiso: PERMISOS.registrosVer, fase: 1 },
      { ruta: 'historial', etiqueta: 'Historial de consultas', icono: 'historial', permiso: PERMISOS.consultasUsar, fase: 1 },
    ],
  },
  {
    titulo: 'Datos',
    items: [
      { ruta: 'ingesta', etiqueta: 'Carga de datos', icono: 'subir', permiso: PERMISOS.ingestaCargar, fase: 1 },
    ],
  },
  {
    titulo: 'Predicción',
    items: [
      { ruta: 'hotspots', etiqueta: 'Hotspots de riesgo', icono: 'mapa', permiso: PERMISOS.analisisVer, fase: 2, demo: DEMO },
      { ruta: 'riesgo', etiqueta: 'Predicción de riesgo', icono: 'riesgo', permiso: PERMISOS.analisisVer, fase: 2, demo: DEMO },
      { ruta: 'simulador', etiqueta: 'Simulador What-If', icono: 'simulador', permiso: PERMISOS.analisisVer, fase: 2, demo: DEMO },
    ],
  },
  {
    titulo: 'Administración',
    items: [
      // Cuentas de usuario y configuración del ISS
      { ruta: 'usuarios', etiqueta: 'Usuarios y Configuración', icono: 'usuarios', permiso: PERMISOS.usuariosAdministrar, fase: 2 },
    ],
  },
];
