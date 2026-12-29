import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: el cableado de discard-staged. node claude/herramientas/mutar-cli.mts claude/mutantes/descarte-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/documents/[id]/discard-staged/route.ts',
  arnes: 'lib/documents/aprobacion-a-mano',
  proyecto: 'suite',
  tests: 23,
  mutantes: [
    { nombre: 'decide y no frena', ancla: '  if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);\n', cambio: '' },
    { nombre: 'se borra sin condición', ancla: "    .eq('analysis_result_id', staged.analysis_result_id)\n", cambio: '' },
    { nombre: 'sin fila borrada se borran los vectores', ancla: "  if (!descartada) return noEsLaRevisada(mensajeLlegoOtra('descartar'), id, orgId);\n", cambio: '' },
    { nombre: 'los vectores son los de la primera lectura', ancla: 'buildVectorId(id, descartada.generation, i)', cambio: 'buildVectorId(id, staged.generation, i)' },
    // 29/12/2026: la huella de lo descartado.
    { nombre: 'la huella es la de la primera lectura', ancla: 'discarded_content_hash: descartada.content_hash', cambio: 'discarded_content_hash: staged.content_hash' },
    { nombre: 'la fila borrada no devuelve la huella', ancla: "'generation, chunk_count, content_hash'", cambio: "'generation, chunk_count'" },
    { nombre: 'sin huella, el descarte falla', ancla: 'if (huellaError) {\n', cambio: "if (huellaError !== null) {\n    return NextResponse.json({ error: '' }, { status: 500 });\n" },
  ],
};
