import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: la retirada, en la sincronización. node claude/herramientas/mutar-cli.mts claude/mutantes/retirar-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/drive/sync/route.ts',
  arnes: 'lib/drive/retirar-version-en-espera',
  proyecto: 'suite',
  tests: 8,
  mutantes: [
    { nombre: "no se retira", ancla: "if (version.retira && stagedRow) {", cambio: "if (false && stagedRow) {" },
    { nombre: "si no se retira, se guarda la fecha", ancla: "            if (retirada !== 'retirada') {\n              failedCount++;\n              continue;\n            }\n", cambio: "" },
    { nombre: "la huella es la de Drive", ancla: "huella: stagedRow.content_hash });", cambio: "huella: contentHash });" },
  ],
};
