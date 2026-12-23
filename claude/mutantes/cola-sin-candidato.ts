import type { Definicion } from '../herramientas/mutar';

// 4c-1 (23/12/2026): la línea COLA_SIN_CANDIDATO. node claude/herramientas/mutar-cli.mts claude/mutantes/cola-sin-candidato.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/cola-de-parejas.ts',
  arnes: 'lib/analysis/cola-de-parejas',
  proyecto: 'suite',
  tests: 29,
  mutantes: [
    { nombre: 'sale también con X = 0', ancla: 'if (decision.sinCandidato > 0) {', cambio: 'if (decision.sinCandidato >= 0) {' },
    { nombre: 'no sale con X = 1', ancla: 'if (decision.sinCandidato > 0) {', cambio: 'if (decision.sinCandidato > 1) {' },
    { nombre: 'X y M cambiadas', ancla: 'x=${decision.sinCandidato} | m=${decision.conIndicios}', cambio: 'x=${decision.conIndicios} | m=${decision.sinCandidato}' },
    { nombre: 'X no se cuenta', ancla: 'else if (!a.disponibles.has(id)) sinCandidato += 1;', cambio: 'else if (!a.disponibles.has(id)) sinCandidato += 0;' },
  ],
};
