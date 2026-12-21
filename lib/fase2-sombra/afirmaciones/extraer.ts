import { createHash } from 'node:crypto';
import { jsonDe } from '../lectura';

/**
 * EXTRAER LAS AFIRMACIONES CON DATO DE UN DOCUMENTO (arquitecto, 21/12/2026, 00:40, punto 1). En el banco, fuera del
 * pipeline y del índice. El documento va en PARTES de trozos consecutivos de la generación activa, cada trozo con su
 * número, para que cada afirmación diga de qué trozo sale y para que la salida de una llamada no crezca con el
 * documento entero. Respuesta cerrada en JSON; lo que no se puede usar no se guarda y se cuenta con su motivo.
 */

export interface TrozoDelDocumento {
  chunkIndex: number;
  text: string;
}

export interface Parte {
  documentId: string;
  /** El nombre del documento sin la extensión: le da al lector el sujeto y el ámbito. */
  titulo: string;
  trozos: TrozoDelDocumento[];
  caracteres: number;
}

/** Tope de una parte. Un trozo más largo va solo en la suya. Con el ensayo, NOR-10 (60.322) sale en unas 8 partes. */
export const CARACTERES_POR_PARTE = 8_000;
/** Una afirmación más larga no es «una frase corta»: no se guarda y se cuenta. */
export const LARGO_MAXIMO_DE_UNA_AFIRMACION = 500;

export function tituloDelNombre(nombre: string): string {
  return nombre.replace(/\.[A-Za-z0-9]{1,5}$/, '');
}

/** Las partes de un documento: trozos consecutivos, por orden de trozo, hasta `tope` caracteres de texto. */
export function partesDelDocumento(documentId: string, titulo: string, trozos: readonly TrozoDelDocumento[], tope = CARACTERES_POR_PARTE): Parte[] {
  const ordenados = [...trozos].sort((a, b) => a.chunkIndex - b.chunkIndex);
  const partes: Parte[] = [];
  let actual: Parte | null = null;
  for (const t of ordenados) {
    if (actual && actual.caracteres + t.text.length > tope) { partes.push(actual); actual = null; }
    if (!actual) actual = { documentId, titulo, trozos: [], caracteres: 0 };
    actual.trozos.push(t);
    actual.caracteres += t.text.length;
  }
  if (actual) partes.push(actual);
  return partes;
}

export const ENUNCIADO_DE_EXTRAER = [
  'Eres un lector de documentos de una empresa. Abajo va una parte de un documento, en trozos numerados.',
  'Saca TODAS las afirmaciones que llevan un dato o una regla: plazos, frecuencias, cantidades, temperaturas, tiempos, quién hace algo, dónde se hace, obligaciones y prohibiciones.',
  'Cada afirmación es UNA frase corta que se entiende sola, sin el resto del documento: lleva su sujeto y su ámbito («Los albaranes de retirada de residuos se guardan dos años», no «Se guardan dos años»).',
  'Copia el dato tal como está en el texto, sin redondearlo ni cambiarlo. No inventes nada, no opines y no juntes en una afirmación cosas de trozos distintos.',
  'Las frases sin dato ni regla (presentaciones, títulos, explicaciones generales) no se sacan.',
  'Cada afirmación lleva además su ASUNTO: de qué habla, en pocas palabras, SIN el valor y SIN la negación («punto de retirada centralizado de los residuos», «conservación de los registros de esterilización», «ciclo de esterilización en autoclave»).',
  'Responde SÓLO con JSON, sin nada más: {"afirmaciones":[{"trozo":<número del trozo del que sale>,"texto":"<la afirmación>","asunto":"<su asunto>"}]}',
].join('\n');

export const HUELLA_DE_EXTRAER = createHash('sha256').update(ENUNCIADO_DE_EXTRAER).digest('hex').slice(0, 16);

export function promptDeExtraer(parte: Parte): string {
  const cuerpo = parte.trozos.map(t => `=== TROZO ${t.chunkIndex} ===\n${t.text}`).join('\n\n');
  return `${ENUNCIADO_DE_EXTRAER}\n\nDocumento: «${parte.titulo}»\n\n${cuerpo}`;
}

export interface Afirmacion {
  documentId: string;
  trozo: number;
  texto: string;
  /** De qué habla, sin el valor ni la negación (segunda ronda, arquitecto, 21/12/2026, 15:00 punto 2). Si el modelo no lo
   *  da, es el texto, y se cuenta en `sinAsunto`: buscar por el asunto es entonces buscar por la frase. */
  asunto: string;
}

export type MotivoDeAfirmacionInvalida = 'trozo_fuera_de_la_parte' | 'sin_texto' | 'demasiado_larga' | 'repetida';

export type LecturaDeLaParte =
  | { ok: true; afirmaciones: Afirmacion[]; invalidas: Partial<Record<MotivoDeAfirmacionInvalida, number>>; sinAsunto: number }
  | { ok: false; motivo: 'no_es_json' | 'sin_lista_de_afirmaciones' };

/** Los trozos de unas partes LEÍDAS de las que no salió ninguna afirmación, por documento (segunda ronda, 14:45 punto 5a). */
export function trozosSinAfirmaciones(partes: readonly Parte[], afirmaciones: readonly Afirmacion[]): Record<string, number[]> {
  const con = new Set(afirmaciones.map(a => `${a.documentId}#${a.trozo}`));
  const sin: Record<string, number[]> = {};
  for (const p of partes) {
    for (const t of p.trozos) {
      if (con.has(`${p.documentId}#${t.chunkIndex}`)) continue;
      (sin[p.documentId] ??= []).push(t.chunkIndex);
    }
  }
  return sin;
}

const juntar = (t: string) => t.replace(/\s+/g, ' ').trim();

export function leerRespuestaDeExtraer(texto: string, parte: Parte): LecturaDeLaParte {
  const json = jsonDe(texto);
  if (json === undefined || json === null || typeof json !== 'object') return { ok: false, motivo: 'no_es_json' };
  const lista = (json as { afirmaciones?: unknown }).afirmaciones;
  if (!Array.isArray(lista)) return { ok: false, motivo: 'sin_lista_de_afirmaciones' };

  const trozos = new Set(parte.trozos.map(t => t.chunkIndex));
  const vistas = new Set<string>();
  const afirmaciones: Afirmacion[] = [];
  const invalidas: Partial<Record<MotivoDeAfirmacionInvalida, number>> = {};
  const contar = (m: MotivoDeAfirmacionInvalida) => { invalidas[m] = (invalidas[m] ?? 0) + 1; };
  let sinAsunto = 0;

  for (const e of lista) {
    const trozo = (e as { trozo?: unknown } | null)?.trozo;
    const crudo = (e as { texto?: unknown } | null)?.texto;
    const asuntoCrudo = (e as { asunto?: unknown } | null)?.asunto;
    if (typeof trozo !== 'number' || !trozos.has(trozo)) { contar('trozo_fuera_de_la_parte'); continue; }
    const t = typeof crudo === 'string' ? juntar(crudo) : '';
    if (t === '') { contar('sin_texto'); continue; }
    if (t.length > LARGO_MAXIMO_DE_UNA_AFIRMACION) { contar('demasiado_larga'); continue; }
    const clave = t.toLowerCase();
    if (vistas.has(clave)) { contar('repetida'); continue; }
    vistas.add(clave);
    const asunto = typeof asuntoCrudo === 'string' ? juntar(asuntoCrudo) : '';
    if (asunto === '') sinAsunto++;
    afirmaciones.push({ documentId: parte.documentId, trozo, texto: t, asunto: asunto === '' ? t : asunto });
  }
  return { ok: true, afirmaciones, invalidas, sinAsunto };
}
