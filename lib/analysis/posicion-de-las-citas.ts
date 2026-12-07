import type { StoredChunk } from '@/lib/read-chunks';
import type { FinalAnalysis, PuntoDeSolapamiento } from './tipos-del-analisis-publicado';
import type { PipelineCounters } from './counters';
import type { TextoNormalizado } from './coincidencia-de-cita';
import { generateContentHash } from './hash-check';
import { normalize } from './normalize';
import { verifyQuote } from './judge';
import { prepararTexto, ubicarCita, type Aparicion } from './ubicar-cita';

/**
 * ¿DÓNDE ESTÁ CADA CITA PUBLICADA? — paso 2 del plan de los descartes por tramo (director, 06/12/2026, opción C).
 * SE ESCRIBE Y NADIE LA LEE TODAVÍA: la leerá el paso 6, que reconoce un descarte por el solape de las citas. Nada
 * cambia para el usuario.
 *
 * QUÉ SE GUARDA. En cada contradicción, inconsistencia menor y punto de solapamiento publicados, `posicion`, con un
 * lado `nuevo` (el analizado) y otro `existente` (el candidato). Cada lado cae en UNO de estos estados:
 *   · `ubicada`: la cita está en el texto; TODAS sus apariciones (`ubicarCita`), en las dos coordenadas.
 *   · `fila_de_tabla`: no está en el texto, y es una fila de una tabla de ese documento. Se le PREGUNTA a la puerta
 *     de citas (`verifyQuote`), que es quien decidió que lo era: el juez lee las filas sin el nombre de la columna y
 *     el texto las guarda con él (`SQL_CHG_09`, 06/12: las 160 citas de la organización que faltaban eran ésas).
 *   · `no_encontrada`: ni en el texto ni como fila. En el modal, lo normal es que el usuario editara la frase.
 *   · `cita_vacia`: no queda nada al normalizarla. No se buscó.
 *   · `sin_texto`: no había texto en que buscar (candidato sin `full_text`, sin id, o la lectura falló). No se buscó.
 * Los tres primeros llevan `huellaDelTexto` (`generateContentHash`, la de `documents.content_hash`): las posiciones
 * sólo valen para ESE texto. Lo que no se ubica sigue descartándose por la huella de hoy.
 *
 * EN QUÉ TEXTO. El analizado, en el que se analiza en ese momento (`newDocumentText`: el del editor en el modal, el
 * de la versión nueva al llegar por Drive). El candidato, en su `full_text`. Las filas, en los trozos de cada lado.
 * El documento del lado nuevo es el dueño del análisis (`analysis_results.document_id`) y el del existente,
 * `existingDocumentId`: no se copian aquí.
 *
 * SE PONE DESPUÉS DE TODO: sobre el análisis ya montado, así que ninguna lista cerrada del camino (`aInconsistenciaMenor`)
 * puede comérselo.
 */
export type PosicionDeLaCita =
  | { estado: 'ubicada'; huellaDelTexto: string; apariciones: Aparicion[] }
  | { estado: 'fila_de_tabla'; huellaDelTexto: string }
  | { estado: 'no_encontrada'; huellaDelTexto: string }
  | { estado: 'cita_vacia' }
  | { estado: 'sin_texto' };

export interface PosicionDelHallazgo { nuevo: PosicionDeLaCita; existente: PosicionDeLaCita }

/** El texto de un lado y sus trozos (para reconocer las filas de tabla). */
export interface TextoDeUnLado { texto: string; trozos: StoredChunk[] }

export interface LadoPreparado { normalizado: TextoNormalizado; huella: string; trozos: StoredChunk[] }

/** Exportada el 07/12/2026 para la memoria del rápido (`memoria-de-hallazgos.ts`): la misma posición, no otra. */
export const preparar = (l: TextoDeUnLado): LadoPreparado =>
  ({ normalizado: prepararTexto(l.texto), huella: generateContentHash(l.texto), trozos: l.trozos });

export function posicionDeLaCita(lado: LadoPreparado | null, cita: string): PosicionDeLaCita {
  if (normalize(cita) === '') return { estado: 'cita_vacia' };
  if (lado === null) return { estado: 'sin_texto' };
  const u = ubicarCita(lado.normalizado, cita);
  if (u.estado === 'ubicada') return { estado: 'ubicada', huellaDelTexto: lado.huella, apariciones: u.apariciones };
  const fila = verifyQuote(lado.trozos, null, cita);
  return fila?.chunk?.chunkType === 'table_row'
    ? { estado: 'fila_de_tabla', huellaDelTexto: lado.huella }
    : { estado: 'no_encontrada', huellaDelTexto: lado.huella };
}

/** Los candidatos cuyo texto hace falta leer: los que tienen alguna cita publicada. */
export function candidatosConCitas(a: FinalAnalysis): string[] {
  const ids = new Set<string>();
  for (const d of [...a.discrepancies, ...(a.minorInconsistencies ?? [])]) if (d.existingDocumentId) ids.add(d.existingDocumentId);
  for (const o of a.overlaps) if (o.existingDocumentId && o.puntos?.length) ids.add(o.existingDocumentId);
  return [...ids];
}

const CONTADOR: Record<PosicionDeLaCita['estado'], keyof PipelineCounters> = {
  ubicada: 'ubicacion.citas_ubicadas',
  fila_de_tabla: 'ubicacion.citas_fila_de_tabla',
  no_encontrada: 'ubicacion.citas_no_encontradas',
  cita_vacia: 'ubicacion.citas_vacias',
  sin_texto: 'ubicacion.citas_sin_texto',
};

/** El análisis con `posicion` en cada hallazgo con citas, y sus contadores (los cinco, también a cero). */
export function conPosiciones(
  a: FinalAnalysis,
  analizado: TextoDeUnLado | null,
  candidatos: ReadonlyMap<string, TextoDeUnLado>,
): { analysis: FinalAnalysis; contadores: PipelineCounters } {
  const contadores: PipelineCounters = {};
  for (const k of Object.values(CONTADOR)) contadores[k] = 0;
  const nuevo = analizado ? preparar(analizado) : null;
  const preparados = new Map<string, LadoPreparado>();
  const delCandidato = (id: string | undefined): LadoPreparado | null => {
    const t = id ? candidatos.get(id) : undefined;
    if (!id || !t) return null;
    if (!preparados.has(id)) preparados.set(id, preparar(t));
    return preparados.get(id)!;
  };
  const contar = (p: PosicionDeLaCita): PosicionDeLaCita => {
    contadores[CONTADOR[p.estado]]! += 1;
    return p;
  };
  const posicion = (citaNuevo: string, existenteId: string | undefined, citaExistente: string): PosicionDelHallazgo => ({
    nuevo: contar(posicionDeLaCita(nuevo, citaNuevo)),
    existente: contar(posicionDeLaCita(delCandidato(existenteId), citaExistente)),
  });

  const discrepancies = a.discrepancies.map(d =>
    ({ ...d, posicion: posicion(d.newDocSays, d.existingDocumentId, d.existingDocSays) }));
  const minorInconsistencies = a.minorInconsistencies?.map(d =>
    ({ ...d, posicion: posicion(d.newDocSays, d.existingDocumentId, d.existingDocSays) }));
  const overlaps = a.overlaps.map(o => o.puntos === undefined ? o : {
    ...o,
    puntos: o.puntos.map((p): PuntoDeSolapamiento =>
      ({ ...p, posicion: posicion(p.citaNuevo, o.existingDocumentId, p.citaExistente) })),
  });
  return {
    analysis: { ...a, discrepancies, overlaps, ...(minorInconsistencies ? { minorInconsistencies } : {}) },
    contadores,
  };
}
