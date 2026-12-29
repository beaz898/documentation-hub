import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: la decisión de si lo que trae Drive es una versión nueva. node claude/herramientas/mutar-cli.mts claude/mutantes/version-nueva.ts
export const definicion: Definicion = {
  fichero: 'lib/drive/version-nueva.ts',
  arnes: 'lib/drive/version-nueva',
  proyecto: 'suite',
  tests: 39,
  mutantes: [
    { nombre: "la que espera no se mira", ancla: "if (h.enEspera && deDrive === h.enEspera) return", cambio: "if (false) return" },
    { nombre: "la activa no se mira", ancla: "if (deDrive === h.activa) return", cambio: "if (false) return" },
    { nombre: "lo descartado renace", ancla: "if (deDrive === h.descartada) return", cambio: "if (false) return" },
    { nombre: "sin huella activa, sin cambios", ancla: "if (deDrive === h.activa) return", cambio: "if (!h.activa || h.activa === deDrive) return" },
    { nombre: "sin huella descartada, sin cambios", ancla: "if (deDrive === h.descartada) return", cambio: "if (!h.descartada || h.descartada === deDrive) return" },
    { nombre: "todo es sin cambios", ancla: "  return { especie: 'nueva' };\n}", cambio: "  return { especie: 'sin_cambios', igualA: 'activa', retira: false };\n}" },
    { nombre: "no se retira nunca", ancla: "const retira = Boolean(h.enEspera) && h.enEspera !== h.activa;", cambio: "const retira = false;" },
    { nombre: "se retira sin que haya ninguna", ancla: "Boolean(h.enEspera) && ", cambio: "" },
    { nombre: "se retira un reindexado a medias", ancla: " && h.enEspera !== h.activa;", cambio: ";" },
  ],
};
