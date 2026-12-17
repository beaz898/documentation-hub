import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHUNK_SIZE, chunkSegments, extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { toStoredChunks } from '@/lib/read-chunks';
import { buildAnalyzedDocumentText, leerLaPareja } from './judge';
import { trozosDelTextoDelEditor, trozosParaElRapido } from './trozos-del-editor';
import type { StoredChunk } from '@/lib/read-chunks';

/**
 * LOS TROZOS DEL TEXTO DEL EDITOR (director, 07/12/2026, paso 2 de 3). Una partición literal, sin solapes ni texto
 * añadido, y con ella el juez puede leer la pareja entera.
 *
 * LA REVISIÓN DE QUIÉN USA LOS TROZOS DEL ANALIZADO (`newDocumentChunks`; censo: `grep -rn "newDocumentChunks" lib
 * worker app --include=*.ts`), y por qué una partición de prosa encaja en cada uno:
 *   · el juez: monta el texto con ellos (`piezasDelAnalizado`) y decide la lectura (`leerLaPareja`); el pajar de la
 *     puerta de citas y el localizador salen de lo entregado (`loEntregadoDeLaPareja`, `comprobadorDeLado`);
 *   · la segunda selección (`segunda-seleccion.ts`): necesita trozos para la pareja entera; su índice de filas sale
 *     vacío con prosa, como con un documento sin tablas;
 *   · la recuperación (`indiceDelAnalizado`, `retrieval.ts`): sólo mira filas de tabla; con prosa, vacío;
 *   · el verificador (`ladosParaVerificar`, `conLaFraseDelResto`, `orderedColumnsFor`, `cascada-del-verificador.ts` y `decision-de-la-cascada.ts`): el trozo que
 *     contiene la cita, de 1.200 como mucho, igual que con los guardados; las columnas, sólo en tablas;
 *   · el diff de tablas (`groupChunksByTable`, `pipeline.ts`): sin tablas en el analizado no emite nada (aceptado);
 *   · la posición de las citas (`conPosiciones`, `pipeline.ts`): mide sobre el texto y usa los trozos para decir
 *     «fila de tabla»; con prosa, nunca lo dice, y el texto es el mismo del que salen los trozos.
 * Fuera: el exhaustivo (el trabajo lleva sus trozos aparte y no cambia) y las herramientas de `app/api/admin`.
 */
function letras(semilla: number, n: number): string {
  let x = semilla;
  let s = '';
  for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s += String.fromCharCode(97 + (x >> 16) % 26); }
  return s;
}
const sinBlancos = (t: string) => t.replace(/\s+/g, '');

/** Cada trozo está en el texto, en orden y sin pisar al anterior: sin solapes ni texto repetido. */
function posiciones(texto: string, trozos: { text: string }[]): number[] {
  const out: number[] = [];
  let desde = 0;
  for (const t of trozos) {
    const i = texto.indexOf(t.text, desde);
    expect(i, t.text.slice(0, 40)).toBeGreaterThanOrEqual(0);
    out.push(i);
    desde = i + t.text.length;
  }
  return out;
}

describe('trozosDelTextoDelEditor — dónde corta', () => {
  it('hasta 1.200 entero; con 1.201, dos', () => {
    expect(CHUNK_SIZE).toBe(1200);
    expect(trozosDelTextoDelEditor(letras(1, 1200))).toHaveLength(1);
    expect(trozosDelTextoDelEditor(letras(1, 1201)).map(t => t.text.length)).toEqual([1200, 1]);
  });

  it('en el último salto de línea de la segunda mitad', () => {
    const t = `${letras(2, 700)}\n${letras(3, 700)}`;
    expect(trozosDelTextoDelEditor(t).map(c => c.text.length)).toEqual([700, 700]);
  });

  it('un salto en la primera mitad no vale: corta en el fin de frase', () => {
    const t = `${letras(2, 500)}\n${letras(3, 400)}. ${letras(4, 600)}`;
    expect(trozosDelTextoDelEditor(t)[0].text).toBe(`${letras(2, 500)}\n${letras(3, 400)}.`);
  });

  it('un fin de frase en la primera mitad no vale: corta en el último espacio', () => {
    const t = `${letras(2, 300)}. ${letras(3, 500)} ${letras(4, 800)}`;
    expect(trozosDelTextoDelEditor(t)[0].text).toBe(`${letras(2, 300)}. ${letras(3, 500)}`);
  });

  it('sin espacios, a los 1.200', () => {
    expect(trozosDelTextoDelEditor(letras(5, 2500)).map(c => c.text.length)).toEqual([1200, 1200, 100]);
  });

  it('vacío o en blanco: ninguno', () => {
    expect(trozosDelTextoDelEditor('')).toEqual([]);
    expect(trozosDelTextoDelEditor('  \n\n  ')).toEqual([]);
  });
});

describe('sobre NOR-10 del corpus, con una frase corregida', () => {
  const nombre = 'NOR-10_protocolo-esterilizacion-instrumental.docx';
  const cargar = async () => {
    const segs = await extractSegments(readFileSync(`corpus-pruebas/${nombre}`), nombre);
    return stripSegmentationMarkers(joinSegments(segs)).replace('Director Clínico', 'Coordinador de Calidad');
  };

  it('una partición: literal, en orden, sin solapes, que cubre el texto entero', async () => {
    const texto = await cargar();
    const trozos = trozosDelTextoDelEditor(texto);
    posiciones(texto, trozos);
    expect(sinBlancos(trozos.map(t => t.text).join(''))).toBe(sinBlancos(texto));
    expect(Math.max(...trozos.map(t => t.text.length))).toBeLessThanOrEqual(1200);
    expect(trozos.every((t, i) => t.chunkIndex === i && t.chunkType === 'text' && t.cells === null && t.tableId === null)).toBe(true);
  });

  it('el juez no lee texto repetido: lo montado no es más largo que el texto más los separadores', async () => {
    const texto = await cargar();
    const trozos = trozosDelTextoDelEditor(texto);
    expect(buildAnalyzedDocumentText(trozos, nombre).length).toBeLessThanOrEqual(texto.length + 2 * trozos.length);
  });

  it('el caso que importa: con estos trozos la pareja NOR-10 ↔ CLI-12 se lee entera; sin ellos, sin_fuente_comun', async () => {
    const texto = await cargar();
    const trozos = trozosDelTextoDelEditor(texto);
    const cli = 'CLI-12_manual-calidad-clinica.docx';
    const candidato = toStoredChunks(chunkSegments(await extractSegments(readFileSync(`corpus-pruebas/${cli}`), cli), 'cli', cli, 'org'));
    const lado = { caracteres: texto.length, mostrados: 6000, dejoFuera: true };
    const pareja = (analizadoConTrozos: boolean) => leerLaPareja({
      parejaEntera: true, documentId: 'cli', documentName: cli,
      analizadoCompleto: buildAnalyzedDocumentText(trozos, nombre), analizadoConTrozos,
      analizadoViejo: { texto: texto.slice(0, 6000), lado },
      candidatoChunks: candidato, fragmentosEnviados: [], bloqueRelevancia: '',
    });
    expect(pareja(true).lectura.regimen).toBe('pareja_entera');
    expect(pareja(true).textoAnalizado).toBe(buildAnalyzedDocumentText(trozos, nombre));
    expect(pareja(false).lectura.regimen).toBe('sin_fuente_comun');
  });
});

describe('trozosParaElRapido — qué trozos recibe el rápido (paso 3)', () => {
  const trozo = (text: string): StoredChunk => ({ chunkIndex: 0, chunkType: 'text', text, sheetName: null, tableId: null, rowIndex: null, cells: null, columnOrder: null });
  const guardados = [trozo('guardado')];
  const delFichero = [trozo('fichero')];
  const texto = `${letras(9, 700)}\n${letras(10, 700)}`;

  it('la bandeja con trozos: los guardados, el MISMO objeto (la petición del juez no cambia ni un byte)', () => {
    const r = trozosParaElRapido({ guardados, delFichero: null, documentoEnRevision: 'doc', texto });
    expect(r.trozos).toBe(guardados);
    expect(r.fuente).toBe('guardados');
  });

  it('el modal de la bandeja sin editar (sin documento en revisión): los guardados, el mismo objeto', () => {
    expect(trozosParaElRapido({ guardados, delFichero: null, documentoEnRevision: null, texto }).trozos).toBe(guardados);
  });

  it('la subida o el modal del chat sin editar: los del fichero, el mismo objeto', () => {
    const r = trozosParaElRapido({ guardados: null, delFichero, documentoEnRevision: null, texto });
    expect(r.trozos).toBe(delFichero);
    expect(r.fuente).toBe('fichero');
  });

  it('la bandeja sin trozos: ninguno, como hoy (no se trocea el texto)', () => {
    expect(trozosParaElRapido({ guardados: null, delFichero: null, documentoEnRevision: 'doc', texto })).toEqual({ trozos: undefined, fuente: 'ninguna' });
  });

  it('el modal con el texto editado: los del editor', () => {
    const r = trozosParaElRapido({ guardados: null, delFichero: null, documentoEnRevision: null, texto });
    expect(r.fuente).toBe('editor');
    expect(r.trozos).toEqual(trozosDelTextoDelEditor(texto));
    expect(trozosParaElRapido({ guardados: null, delFichero: null, documentoEnRevision: null, texto: '  ' })).toEqual({ trozos: undefined, fuente: 'ninguna' });
  });
});

describe('el cableado en analyze-v2 (se lee el código)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');

  it('el rápido recibe los trozos de trozosParaElRapido, con el texto que se analiza', () => {
    expect(ruta).toContain('guardados: storedChunks, delFichero: newDocChunks, documentoEnRevision, texto: stripSegmentationMarkers(text),');
    expect(ruta).toContain('newDocumentChunks: delAnalizado.trozos,');
    expect(ruta).not.toContain('newDocumentChunks: storedChunks ?? newDocChunks ?? undefined,');
  });

  it('el exhaustivo, como está: su trabajo sigue llevando los guardados o los del fichero, y se decide antes', () => {
    expect(ruta).toContain('new_document_chunks: JSON.stringify(storedChunks ?? newDocChunks ?? null),');
    expect(ruta.indexOf('new_document_chunks:')).toBeLessThan(ruta.indexOf('const delAnalizado = trozosParaElRapido('));
  });
});
