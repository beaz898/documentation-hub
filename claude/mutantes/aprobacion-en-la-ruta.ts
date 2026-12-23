import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: el cableado de mark-analyzed. node claude/herramientas/mutar-cli.mts claude/mutantes/aprobacion-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/documents/[id]/mark-analyzed/route.ts',
  arnes: 'lib/documents/aprobacion-a-mano',
  proyecto: 'suite',
  tests: 22,
  mutantes: [
    { nombre: 'decide y no frena', ancla: '    if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);\n', cambio: '' },
    { nombre: 'la activación no recibe la huella', ancla: ', huellaDelTexto(stagedRow.full_text))', cambio: ')' },
    { nombre: 'la activación rechazada se marca revisada', ancla: "    if (swapResult.otraVersion) return noEsLaRevisada(mensajeLlegoOtra('activar'), id, orgId);\n", cambio: '' },
  ],
};
