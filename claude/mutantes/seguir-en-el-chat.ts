import type { Definicion } from '../herramientas/mutar';

// 4c-2 (23/12/2026): la tanda siguiente desde el chat. node claude/herramientas/mutar-cli.mts claude/mutantes/seguir-en-el-chat.ts
export const definicion: Definicion = {
  fichero: 'hooks/chat/seguir-en-el-chat.ts',
  arnes: 'hooks/chat/seguir-en-el-chat',
  proyecto: 'suite',
  tests: 9,
  mutantes: [
    { nombre: 'la petición no lleva la marca', ancla: 'fileName, seguirComparando: true }', cambio: 'fileName }' },
    { nombre: 'se añade aunque queden pendientes', ancla: 'if (!anadirSolo(datos)) {', cambio: 'if (false) {' },
    { nombre: 'nunca se añade solo', ancla: 'if (!anadirSolo(datos)) {', cambio: 'if (true) {' },
    { nombre: 'se dice que se ha añadido aunque no haya entrado', ancla: "if (await s.anadir(vigente)) s.decir(", cambio: "await s.anadir(vigente); s.decir(" },
    { nombre: 'el fallo del servidor se calla', ancla: "typeof datos.error === 'string' ? datos.error : NO_SE_PUDO_SEGUIR", cambio: 'NO_SE_PUDO_SEGUIR' },
    { nombre: 'tras un rechazo la ventana no vuelve', ancla: "NO_SE_PUDO_SEGUIR);\n      s.mostrarVentana(vigente);", cambio: "NO_SE_PUDO_SEGUIR);" },
    { nombre: 'sin conexión la ventana no vuelve', ancla: "s.decir('error', SIN_CONEXION);\n    s.mostrarVentana(vigente);", cambio: "s.decir('error', SIN_CONEXION);" },
    { nombre: 'si se corta al añadir, vuelve el análisis viejo', ancla: "s.decir('error', SIN_CONEXION);\n    s.mostrarVentana(vigente);", cambio: "s.decir('error', SIN_CONEXION);\n    s.mostrarVentana(antes);" },
    { nombre: 'se pierden los orígenes de antes', ancla: " ?? antes.documentSources", cambio: '' },
    { nombre: 'el aviso de no guardado se pierde', ancla: '      guardado: datos.guardado as boolean | undefined,\n', cambio: '' },
    { nombre: 'la barra se queda puesta', ancla: "    s.progreso(0, '');\n", cambio: '' },
    { nombre: 'los créditos no se refrescan', ancla: '    s.recargarCreditos();\n', cambio: '' },
  ],
};
