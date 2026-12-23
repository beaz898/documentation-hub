import type { Definicion } from '../herramientas/mutar';

// 4c-3 (23/12/2026): la tanda siguiente desde la bandeja. node claude/herramientas/mutar-cli.mts claude/mutantes/seguir-en-la-bandeja.ts
export const definicion: Definicion = {
  fichero: 'hooks/review/seguir-en-la-bandeja.ts',
  arnes: 'hooks/review/seguir-en-la-bandeja',
  proyecto: 'suite',
  tests: 16,
  mutantes: [
    { nombre: 'la petición no lleva la marca', ancla: 'seguirComparando: true, ', cambio: '' },
    { nombre: 'la petición no lleva la huella', ancla: ', huellaDelAnalizado: doc.huella', cambio: '' },
    { nombre: 'la petición no dice qué documento es', ancla: 'documentoEnRevision: doc.id, ', cambio: '' },
    { nombre: 'sin texto se pide igual', ancla: "if (typeof text !== 'string' || !text) {", cambio: 'if (false) {' },
    { nombre: 'con el texto cambiado la lista no se refresca', ancla: "        await s.cerrarYRecargar();\n        s.avisar(FRASE_DEL_TEXTO_CAMBIADO", cambio: '        s.avisar(FRASE_DEL_TEXTO_CAMBIADO' },
    { nombre: 'el motivo del servidor se calla', ancla: "typeof datos.error === 'string' ? datos.error : NO_SE_PUDO_SEGUIR", cambio: 'NO_SE_PUDO_SEGUIR' },
    { nombre: 'la activación no se reconoce', ancla: 'if (datos.versionPromoted === true) {', cambio: 'if (false) {' },
    { nombre: 'cualquier respuesta cuenta como activada', ancla: 'if (datos.versionPromoted === true) {', cambio: 'if (datos.versionPromoted !== undefined) {' },
    { nombre: 'el mensaje del portero se pierde', ancla: 'mensajeDelPortero(datos) ?? (', cambio: '(' },
    { nombre: 'no se dice que no se ha guardado', ancla: 'datos.guardado === false ? SIN_GUARDAR : null', cambio: 'null' },
    { nombre: 'la ventana no se vuelve a abrir', ancla: '    await s.recargarYReabrir();\n', cambio: '' },
    { nombre: 'activada y con mensaje: se dice que no', ancla: 'datos.versionPromoted !== true && ', cambio: '' },
    { nombre: 'una versión sin analizar se abre', ancla: "doc.stagedAnalysisResultId ? 'decidir' : 'cerrar'", cambio: "'decidir'" },
    { nombre: 'la versión en espera se abre como un documento normal', ancla: "if (!doc.stagedPending) return 'abrir';", cambio: "return 'abrir';" },
    { nombre: 'sin conexión se calla', ancla: '    s.avisar(SIN_CONEXION, false);\n', cambio: '' },
  ],
};
