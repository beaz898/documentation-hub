import type { Definicion } from '../herramientas/mutar';

// 4c-1 (23/12/2026): el cableado de «Seguir comparando» en la ruta. node claude/herramientas/mutar-cli.mts claude/mutantes/seguir-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/analyze-v2/route.ts',
  arnes: 'lib/analysis/seguir-comparando',
  proyecto: 'suite',
  tests: 18,
  mutantes: [
    { nombre: 'la comprobación no recibe la huella', ancla: 'huella: body.huellaDelAnalizado })', cambio: 'huella: undefined })' },
    { nombre: 'el rechazo no cuenta', ancla: '      await logUsage(supabase, filaDeTextoCambiado({ userId, orgId, latencyMs: Date.now() - startedAt }));\n', cambio: '' },
    { nombre: 'el rechazo no es un 409', ancla: "errorType: 'texto_cambiado' }, { status: 409 }", cambio: "errorType: 'texto_cambiado' }, { status: 200 }" },
    { nombre: 'la caducada, siempre con el mensaje de siempre', ancla: 'mensajeDeLaSubida({ sigue, motivo: origen.motivo, mensaje: origen.mensaje })', cambio: 'origen.mensaje' },
    { nombre: 'la huella no vuelve', ancla: '        huellaDelAnalizado: analysis.cola ? analysis.huellaDelAnalizado : undefined,\n', cambio: '' },
    { nombre: 'la huella vuelve sin cola', ancla: 'analysis.cola ? analysis.huellaDelAnalizado : undefined', cambio: 'analysis.huellaDelAnalizado' },
  ],
};
