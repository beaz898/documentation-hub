import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: los avisos de la bandeja. node claude/herramientas/mutar-cli.mts claude/mutantes/avisos-de-la-decision.ts
export const definicion: Definicion = {
  fichero: 'app/(authenticated)/settings/review/page.tsx',
  arnes: 'hooks/review/avisos-de-la-decision',
  proyecto: 'suite',
  tests: 12,
  mutantes: [
    { nombre: "activar no dice nada", ancla: "      setActivada(mensajeDeActivadaAMano(reviewDoc.name));\n", cambio: "" },
    { nombre: "descartar no dice nada", ancla: "      setActivada(mensajeDeDescartada(reviewDoc.name));\n", cambio: "" },
    { nombre: "el resumen viejo se queda", ancla: "    clearSummary();\n", cambio: "" },
    { nombre: "seguir comparando no borra lo de antes", ancla: "    const { id, name } = reviewDoc;\n    limpiarAvisos();\n", cambio: "    const { id, name } = reviewDoc;\n" },
    { nombre: "analizar no borra lo de antes", ancla: "    limpiarAvisos();\n    await analyze(", cambio: "    await analyze(" },
  ],
};
