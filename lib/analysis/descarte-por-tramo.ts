import type { TextoNormalizado } from './coincidencia-de-cita';
import type { CitasDelDescarte } from './descartes';
import { generateContentHash } from './hash-check';
import type { PosicionDeLaCita, PosicionDelHallazgo } from './posicion-de-las-citas';
import { compararLado, esElMismo, esElMismoPorLaCorta, type LadoComparado } from './regla-del-tramo';
import { prepararTexto, ubicarCita } from './ubicar-cita';

/**
 * ¿ES ESTE HALLAZGO UNO QUE EL USUARIO YA DESCARTÓ, AUNQUE LA CITA HAYA CAMBIADO? — paso 6 de los descartes por tramo
 * (director, 07/12/2026, aprobado SÓLO EN EL RÁPIDO). Se pregunta sólo cuando la huella de hoy no lo ha reconocido,
 * y un hallazgo reconocido aquí se trata en pantalla exactamente igual que uno reconocido por la huella.
 *
 * LA REGLA DEL DIRECTOR, la de `SQL_CHG_07` (04/12): mismos dos documentos; en cada lado, caracteres compartidos /
 * longitud de la cita MÁS CORTA, sobre el texto normalizado; es el mismo hallazgo si llega al 40 % EN LOS DOS LADOS, o
 * si las dos citas son iguales. Cita mínima, 40 caracteres normalizados. Precisiones de Code, declaradas:
 *   · «caracteres compartidos» es el solape de la MEJOR pareja de apariciones (la de la cita publicada, guardada en su
 *     `posicion`, y la del descarte, buscada ahora), como en `SQL_CHG_07`.
 *   · «las dos citas son iguales» es en los dos lados a la vez (la identidad exacta de `SQL_CHG_03`), sobre el texto
 *     normalizado, y no pide los 40 caracteres: dos citas iguales en los mismos dos documentos son el mismo hallazgo
 *     aunque sean cortas. La cita mínima vale para el 40 %, que es donde una cita corta puede «compartir» por azar.
 *   · OPCIÓN C (director, 11/12/2026): un lado llega también si la más corta, de 20 a 39, está ENTERA dentro de la
 *     otra (`llegaElLado`, `regla-del-tramo.ts`). Un «No es error» sobre la cita larga reconoce a la corta, y al revés.
 *     El hallazgo reconocido sólo así se cuenta además en `descartes.por_cita_corta`.
 *   · Un descarte con el mismo documento a los dos lados no se compara: no se sabe qué cita es de qué lado.
 * ANTE LA DUDA, SE ENSEÑA. No hay reconocimiento por tramo si en algún lado: el hallazgo no tiene posición, su cita
 * no está «ubicada» (fila de tabla, no encontrada…), el texto de hoy no es el de la posición guardada (otra huella
 * del texto), o la cita del descarte no se encuentra en ese texto. Las citas del descarte se buscan cada vez.
 */
// 07/12/2026: la regla del 40 % vive en `regla-del-tramo.ts`, la pieza común con la memoria del rápido.
export { UMBRAL_DEL_TRAMO, CITA_MINIMA_DEL_TRAMO } from './regla-del-tramo';

export interface DescarteConCitas extends CitasDelDescarte { huella: string }

/** El texto de hoy de un documento, preparado una vez: normalizado y con su huella (la de `documents.content_hash`). */
export interface TextoActual { normalizado: TextoNormalizado; huella: string }
export const textoActual = (texto: string): TextoActual =>
  ({ normalizado: prepararTexto(texto), huella: generateContentHash(texto) });

export interface HallazgoComparable {
  newDocSays?: string;
  existingDocSays?: string;
  existingDocumentId?: string;
  origen?: string;
  posicion?: PosicionDelHallazgo;
}

export interface Porcentajes { nuevo: number; existente: number }
export type Comparacion =
  /** `porLaCorta: true` (sólo entonces va el campo): el mismo SÓLO por una corta entera dentro (`esElMismoPorLaCorta`). */
  | { resultado: 'mismo' | 'distinto'; porcentajes: Porcentajes; porLaCorta?: true }
  | { resultado: 'sin_comprobar' };

type Lado = ({ estado: 'comparado' } & LadoComparado) | { estado: 'sin_comprobar' };

function compararLadoConDescarte(posicion: PosicionDeLaCita | undefined, citaHallazgo: string, citaDescarte: string, texto: TextoActual | undefined): Lado {
  if (posicion?.estado !== 'ubicada' || !texto || texto.huella !== posicion.huellaDelTexto) return { estado: 'sin_comprobar' };
  const delDescarte = ubicarCita(texto.normalizado, citaDescarte);
  if (delDescarte.estado !== 'ubicada') return { estado: 'sin_comprobar' };
  return {
    estado: 'comparado',
    ...compararLado({ apariciones: posicion.apariciones, cita: citaHallazgo }, { apariciones: delDescarte.apariciones, cita: citaDescarte }),
  };
}

/** Las citas del descarte puestas en los lados del hallazgo, o `null` si no son los mismos dos documentos. */
function citasPorLado(d: DescarteConCitas, enRevision: string, existente: string): { nuevo: string; existente: string } | null {
  if (d.doc_a === d.doc_b) return null;
  if (d.doc_a === enRevision && d.doc_b === existente) return { nuevo: d.cita_a, existente: d.cita_b };
  if (d.doc_b === enRevision && d.doc_a === existente) return { nuevo: d.cita_b, existente: d.cita_a };
  return null;
}

/** `null` si este descarte no puede ser este hallazgo (otra especie, otros documentos, sin coordenadas). */
export function compararConDescarte(
  h: HallazgoComparable,
  documentoEnRevision: string | null | undefined,
  d: DescarteConCitas,
  textos: ReadonlyMap<string, TextoActual>,
): Comparacion | null {
  if (h.origen === 'diff_tabular') return null;
  if (!documentoEnRevision || !h.existingDocumentId || !h.newDocSays || !h.existingDocSays) return null;
  const citas = citasPorLado(d, documentoEnRevision, h.existingDocumentId);
  if (!citas) return null;
  const n = compararLadoConDescarte(h.posicion?.nuevo, h.newDocSays, citas.nuevo, textos.get(documentoEnRevision));
  const e = compararLadoConDescarte(h.posicion?.existente, h.existingDocSays, citas.existente, textos.get(h.existingDocumentId));
  if (n.estado !== 'comparado' || e.estado !== 'comparado') return { resultado: 'sin_comprobar' };
  return {
    resultado: esElMismo(n, e) ? 'mismo' : 'distinto', porcentajes: { nuevo: n.porcentaje, existente: e.porcentaje },
    ...(esElMismoPorLaCorta(n, e) ? { porLaCorta: true as const } : {}),
  };
}

/** Los ids cuyo texto hace falta para comparar: los dos documentos de cada hallazgo con algún descarte de su par. */
export function documentosAComparar(
  lista: readonly HallazgoComparable[],
  documentoEnRevision: string | null | undefined,
  descartes: readonly DescarteConCitas[],
): string[] {
  const ids = new Set<string>();
  if (!documentoEnRevision) return [];
  for (const h of lista) {
    if (!h.existingDocumentId || h.origen === 'diff_tabular') continue;
    if (descartes.some(d => citasPorLado(d, documentoEnRevision, h.existingDocumentId!) !== null)) {
      ids.add(documentoEnRevision);
      ids.add(h.existingDocumentId);
    }
  }
  return [...ids];
}

export interface ReconocidoPorTramo { indice: number; huellaDelDescarte: string; porcentajes: Porcentajes }
/** `porLaCorta`: de los `reconocidos`, los que TODOS los descartes que los reconocen reconocen sólo por la corta entera dentro. */
export interface MarcadoPorTramo<T> { lista: T[]; reconocidos: ReconocidoPorTramo[]; porDebajo: number; sinComprobar: number; porLaCorta: number }

/**
 * Marca `dismissed: true` en los hallazgos que la huella no reconoció y algún descarte reconoce por tramo. MARCA, NO
 * FILTRA, como `marcarDescartadas`. Por hallazgo con algún descarte de su par: reconocido (el de mejor porcentaje en su
 * lado más bajo), por debajo (se pudo comparar con alguno y ninguno llega) o sin comprobar (con ninguno se pudo).
 *
 * Y A CADA HALLAZGO TACHADO —por la huella o aquí— le añade en `descartesQueLoReconocen` las huellas de TODOS los
 * descartes que lo reconocen por tramo, no sólo el mejor (director, 07/12/2026): «restaurar» los borra todos, y si
 * quedara uno, volvería tachado. Los ya tachados por la huella no se cuentan en nada: sólo se les añaden huellas.
 */
export function marcarPorTramo<T extends HallazgoComparable & { dismissed?: boolean; descartesQueLoReconocen?: string[] }>(
  lista: T[],
  params: { documentoEnRevision: string | null | undefined; descartes: readonly DescarteConCitas[]; textos: ReadonlyMap<string, TextoActual> },
): MarcadoPorTramo<T> {
  const reconocidos: ReconocidoPorTramo[] = [];
  let porDebajo = 0;
  let sinComprobar = 0;
  let porLaCorta = 0;
  const marcada = lista.map((h, indice) => {
    let mejor: ReconocidoPorTramo | null = null;
    const todas: string[] = [];
    let alguno40 = false;
    let comparables = 0;
    let comparados = 0;
    for (const d of params.descartes) {
      const c = compararConDescarte(h, params.documentoEnRevision, d, params.textos);
      if (!c) continue;
      comparables += 1;
      if (c.resultado === 'sin_comprobar') continue;
      comparados += 1;
      if (c.resultado !== 'mismo') continue;
      todas.push(d.huella);
      if (!c.porLaCorta) alguno40 = true;
      const peor = Math.min(c.porcentajes.nuevo, c.porcentajes.existente);
      if (!mejor || peor > Math.min(mejor.porcentajes.nuevo, mejor.porcentajes.existente)) {
        mejor = { indice, huellaDelDescarte: d.huella, porcentajes: c.porcentajes };
      }
    }
    const conLasHuellas = () => ({ ...h, dismissed: true, descartesQueLoReconocen: [...new Set([...(h.descartesQueLoReconocen ?? []), ...todas])] });
    if (h.dismissed) return todas.length > 0 ? conLasHuellas() : h;
    if (mejor) { reconocidos.push(mejor); if (!alguno40) porLaCorta += 1; return conLasHuellas(); }
    if (comparados > 0) porDebajo += 1;
    else if (comparables > 0) sinComprobar += 1;
    return h;
  });
  return { lista: marcada, reconocidos, porDebajo, sinComprobar, porLaCorta };
}
