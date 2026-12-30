import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: el texto de REVISAR con sólo solapamientos. node claude/herramientas/mutar-cli.mts claude/mutantes/texto-de-revisar.ts
export const definicion: Definicion = {
  fichero: 'components/AnalysisModal/texto-de-revisar.ts',
  arnes: 'components/AnalysisModal/texto-de-revisar',
  proyecto: 'suite',
  tests: 10,
  mutantes: [
    { nombre: "sin solapamientos, también", ancla: "(a.overlaps?.length ?? 0) > 0", cambio: "true" },
    { nombre: "con contradicciones, también", ancla: "    && contarProblemas(a.discrepancies ?? []) === 0\n", cambio: "" },
    { nombre: "las descartadas cuentan", ancla: "contarProblemas(a.discrepancies ?? []) === 0", cambio: "(a.discrepancies ?? []).length === 0" },
    { nombre: "con menores, también", ancla: "    && (a.minorInconsistencies?.length ?? 0) === 0\n", cambio: "" },
    { nombre: "con el análisis incompleto, también", ancla: "    && (a.stageFailures?.length ?? 0) === 0;", cambio: ";" },
  ],
};
