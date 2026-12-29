import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: se activa o se descarta lo revisado. node claude/herramientas/mutar-cli.mts claude/mutantes/aprobacion-a-mano.ts
export const definicion: Definicion = {
  fichero: 'lib/documents/aprobacion-a-mano.ts',
  arnes: 'lib/documents/aprobacion-a-mano',
  proyecto: 'suite',
  tests: 26,
  mutantes: [
    { nombre: 'sin análisis sigue', ancla: 'return { sigue: false, mensaje: mensajeSinAnalisis(gesto) };', cambio: 'return { sigue: true };' },
    { nombre: 'la cadena vacía vale', ancla: " || analisisQueSeEnsena === ''", cambio: '' },
    { nombre: 'con otra versión sigue', ancla: 'if (puntero === null) return { sigue: false, mensaje: mensajeLlegoOtra(gesto) };', cambio: 'if (puntero === null) return { sigue: true };' },
    { nombre: 'con otro análisis sigue', ancla: 'if (puntero !== analisisQueSeEnsena) return { sigue: false, mensaje: mensajeSeAnalizoOtraVez(gesto) };', cambio: '' },
    { nombre: 'nunca sigue', ancla: '  return { sigue: true };', cambio: '  return { sigue: false, mensaje: mensajeLlegoOtra(gesto) };' },
    { nombre: 'el descarte dice que no se ha activado', ancla: "descartar: 'No se ha descartado'", cambio: "descartar: 'No se ha activado'" },
    { nombre: 'ya no espera: dice que se ha activado', ancla: 'en espera. No se ha activado.', cambio: 'en espera. Se ha activado.' },
  ],
};
