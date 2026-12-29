import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_COLA_05_se_escribio_el_sello.sql (29/12/2026).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/cola/mutantes-sql-cola-05.ts
export const definicion: Definicion = {
  fichero: 'SQL_COLA_05_se_escribio_el_sello.sql',
  arnes: 'claude/arneses/cola/sql-cola-05',
  proyecto: 'arneses',
  tests: 3,
  mutantes: [
    { nombre: 'el documento de otra organización entra', ancla: ' AND d.org_id::text = p.org', cambio: '' },
    { nombre: 'el borde de abajo del descarte queda fuera', ancla: 'cambio >= desde', cambio: 'cambio > desde' },
    { nombre: 'sin límite por abajo', ancla: 'cambio >= desde AND ', cambio: '' },
    { nombre: 'la hora de la sincronización cuenta', ancla: 'cambio < hasta', cambio: 'cambio <= hasta' },
    { nombre: 'antes de la activación cuenta', ancla: 'cambio >= activada AND ', cambio: '' },
    { nombre: 'la hora justa de la activación no cuenta', ancla: 'cambio >= activada', cambio: 'cambio > activada' },
    { nombre: 'el margen de la activación, más ancho', ancla: "interval '5 seconds'", cambio: "interval '6 seconds'" },
    { nombre: 'el margen de la activación, más corto', ancla: "interval '5 seconds'", cambio: "interval '4 seconds'" },
    { nombre: 'el disparador apagado vale', ancla: " AND t.tgenabled <> 'D'", cambio: '' },
    { nombre: 'sin disparador se decide igual', ancla: 'WHEN disparadores = 0 THEN \'NO SE', cambio: 'WHEN false THEN \'NO SE' },
    { nombre: 'la ventana, en UTC', ancla: '12:04:03 Europe/Madrid', cambio: '12:04:03 UTC' },
  ],
};
