import { describe, expect, it } from 'vitest';

import { estructuraDeLaBandeja, puedeUsarLaEstructura } from './estructura-del-modal';
import type { StoredChunk } from '../read-chunks';

/**
 * B.175 — la estructura del original solo vale si el texto no cambió.
 *
 * ⚠️ LO QUE NO PRUEBAN: que `analyze-v2` extraiga los segmentos ni que el diff
 * los use. Eso descarga un fichero y habla con el modelo. Lo que sí prueban es
 * LA CONDICIÓN, que es donde equivocarse produce un informe falso.
 */

const original = 'Tratamiento | Precio | Clínica\nEND-03 | 320 | Norte\nEST-03 | 180 | Sur';

describe('mismo texto: la estructura del original vale', () => {
  it('idéntico', () => {
    expect(puedeUsarLaEstructura(original, original)).toBe(true);
  });

  /** Abrir el modal y guardar sin tocar nada puede reescribir saltos o espacios.
   *  Eso NO es editar, y contarlo como edición dejaría el arreglo sin efecto en
   *  el caso más común. */
  it('los saltos, los tabuladores y las mayúsculas no son una edición', () => {
    expect(puedeUsarLaEstructura(original, original.replace(/\n/g, '\r\n'))).toBe(true);
    expect(puedeUsarLaEstructura(original, original.replace(/ \| /g, '\t|\t'))).toBe(true);
    expect(puedeUsarLaEstructura(original, original.toUpperCase())).toBe(true);
    expect(puedeUsarLaEstructura(`  ${original}\n\n`, original)).toBe(true);
  });
});

describe('TEXTO EDITADO: la estructura NO vale', () => {
  /**
   * ⚠️ LA MITAD CONTRARIA, y es el arreglo entero. Con los segmentos del
   * original y el texto editado, el diff emitiría diferencias sobre celdas que
   * el usuario YA CORRIGIÓ — un informe falso con sello de estructura, peor que
   * no emitir nada.
   */
  it('una sola cifra cambiada invalida la estructura', () => {
    expect(puedeUsarLaEstructura(original.replace('320', '350'), original)).toBe(false);
  });

  it('una fila borrada también', () => {
    expect(puedeUsarLaEstructura(original.split('\n').slice(0, 2).join('\n'), original)).toBe(false);
  });

  it('una línea añadida también', () => {
    expect(puedeUsarLaEstructura(`${original}\nURG-03 | 90 | Norte`, original)).toBe(false);
  });
});

describe('lo que falta o no es texto no habilita nada', () => {
  it('vacío, ausente o de otro tipo dan false', () => {
    expect(puedeUsarLaEstructura('', original)).toBe(false);
    expect(puedeUsarLaEstructura(original, '')).toBe(false);
    expect(puedeUsarLaEstructura(undefined as unknown as string, original)).toBe(false);
    expect(puedeUsarLaEstructura(original, 42 as unknown as string)).toBe(false);
  });

  /**
   * ⚠️ DOS VACÍOS TIENEN EL MISMO HASH, así que sin la guarda de longitud esto
   * diría que SÍ se puede usar la estructura de un fichero que no dio texto.
   * Lo cazó una mutación que sobrevivió: la comparación por hash sola no basta.
   */
  it('dos vacíos no son «el mismo texto»', () => {
    expect(puedeUsarLaEstructura('', '')).toBe(false);
    expect(puedeUsarLaEstructura('   ', '   ')).toBe(false);
  });
});

/**
 * ⚠️ EL CONTROL POSITIVO DE LA GUARDA — B.177.
 *
 * Sin esto, la guarda solo tiene casos que la ven decir QUE NO. Y una guarda que
 * solo sabe decir que no es indistinguible de una rota: el rescate quedaría
 * muerto y su registro —`usada=false`— se leería como «el usuario editó el
 * texto», que es la explicación cómoda y falsa.
 *
 * El caso REAL que lo motivó, y por eso vale: la primera versión del rescate de
 * la bandeja unía los chunks con `'\n'`. `stripSegmentationMarkers` solo sabe
 * quitar el separador de segmentación, así que el hash NUNCA coincidía y la
 * guarda decía «editado» siempre. Se cazó midiendo antes de desplegar; este caso
 * es para que no haga falta volver a cazarlo.
 */
describe('la estructura rescatada de los chunks SÍ pasa la guarda', () => {
  it('rejuntar los chunks reproduce el texto del fichero', async () => {
    const { extractSegments, chunkSegments, joinSegments } = await import('../chunking');
    const { toStoredChunks } = await import('../read-chunks');
    const { readFileSync } = await import('node:fs');

    const segs = await extractSegments(
      readFileSync('corpus-pruebas/OPE-11_tarifario-tratamientos-seguros.xlsx'), 'OPE-11.xlsx');
    const chunks = toStoredChunks(chunkSegments(segs, 'id', 'OPE-11.xlsx', 'org'));
    const rejuntado = joinSegments(chunks.map(c => ({ type: 'text' as const, text: c.text })));

    expect(puedeUsarLaEstructura(joinSegments(segs), rejuntado)).toBe(true);
  });
});

/**
 * LA DEUDA DEL 06/12, CERRADA (director, 07/12/2026): en un documento con secciones partidas los trozos unidos NO
 * reconstruyen el texto (título delante de cada pedazo, solapes), y la guarda vieja decía «editado» sin que nadie
 * editara. NOR-10 es uno de los cinco de SQL_CHG_08. La guarda nueva compara con el texto guardado del documento.
 */
describe('estructuraDeLaBandeja — el texto sin editar usa los trozos guardados', () => {
  const cargar = async () => {
    const { extractSegments, chunkSegments, joinSegments, stripSegmentationMarkers } = await import('../chunking');
    const { toStoredChunks } = await import('../read-chunks');
    const { readFileSync } = await import('node:fs');
    const nombre = 'NOR-10_protocolo-esterilizacion-instrumental.docx';
    const segs = await extractSegments(readFileSync(`corpus-pruebas/${nombre}`), nombre);
    const trozos = toStoredChunks(chunkSegments(segs, 'id', nombre, 'org'));
    // Lo que la indexación guarda en `full_text` (ingest: stripSegmentationMarkers del texto unido).
    const guardado = stripSegmentationMarkers(joinSegments(segs));
    const rejuntado = joinSegments(trozos.map(c => ({ type: 'text' as const, text: c.text })));
    return { trozos, guardado, rejuntado };
  };
  const leyendo = (trozos: StoredChunk[], guardado: string | null) =>
    ({ trozos: async () => trozos, textoGuardado: async () => guardado });

  it('el caso decisivo: en NOR-10 la guarda vieja (trozos unidos) decía «editado»; la nueva dice «sin editar»', async () => {
    const { trozos, guardado, rejuntado } = await cargar();
    expect(puedeUsarLaEstructura(guardado, rejuntado)).toBe(false);
    const r = await estructuraDeLaBandeja(guardado, leyendo(trozos, guardado));
    expect(r.motivo).toBe('usada');
    // Los MISMOS trozos que lee la bandeja, sin tocar: la petición del juez es la misma.
    expect(r.trozos).toBe(trozos);
  });

  it('abrir y no tocar (saltos de línea reescritos) no es editar', async () => {
    const { trozos, guardado } = await cargar();
    expect((await estructuraDeLaBandeja(guardado.split('\n').join('\r\n'), leyendo(trozos, guardado))).motivo).toBe('usada');
  });

  it('una frase corregida es editar: sin trozos guardados', async () => {
    const { trozos, guardado } = await cargar();
    const editado = guardado.replace('Director Clínico', 'Coordinador de Calidad');
    expect(editado).not.toBe(guardado);
    expect(await estructuraDeLaBandeja(editado, leyendo(trozos, guardado))).toEqual({ trozos: null, motivo: 'editado' });
  });

  it('sin trozos o sin texto guardado: no se usa nada, con su motivo', async () => {
    const { trozos, guardado } = await cargar();
    expect(await estructuraDeLaBandeja(guardado, leyendo([], guardado))).toEqual({ trozos: null, motivo: 'sin_trozos' });
    expect(await estructuraDeLaBandeja(guardado, leyendo(trozos, null))).toEqual({ trozos: null, motivo: 'sin_texto_guardado' });
    expect(await estructuraDeLaBandeja(guardado, leyendo(trozos, ''))).toEqual({ trozos: null, motivo: 'sin_texto_guardado' });
  });
});

describe('el cableado en analyze-v2 (se lee el código)', () => {
  it('la guarda del modal de la bandeja es la nueva, contra el texto guardado, y ya no los trozos unidos', async () => {
    const { readFileSync } = await import('node:fs');
    const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');
    expect(ruta).toContain('const estructura = await estructuraDeLaBandeja(text, {');
    expect(ruta).toContain('(await leerTextosActuales(supabase, orgId, [documentoConEstructura])).get(documentoConEstructura) ?? null');
    expect(ruta).toContain('storedChunks = estructura.trozos;');
    expect(ruta).not.toContain('textoDeLosChunks');
  });
});
