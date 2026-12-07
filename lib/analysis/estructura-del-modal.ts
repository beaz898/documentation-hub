import { generateContentHash } from '@/lib/analysis/hash-check';
import { stripSegmentationMarkers } from '@/lib/chunking';
import type { StoredChunk } from '@/lib/read-chunks';

/**
 * ¿PUEDE ESTE REANÁLISIS USAR LA ESTRUCTURA DEL FICHERO ORIGINAL? (B.175)
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EL PROBLEMA. El reanálisis del modal de mejora manda TEXTO, no fichero. Con
 * texto no se llama a `extractSegments`, así que no hay `cells` — y sin celdas
 * `emparejarTablas` recibe cero grupos y el diff no emite nada. Medido: el mismo
 * documento en el mismo modo exhaustivo daba **15 discrepancias por la subida y
 * 4 por el modal**, y las 4 eran todas del juez leyendo texto aplanado.
 * Lo grave no era el número: era que **nadie lo declaraba**.
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * LA SALIDA. El modal SÍ manda la ruta del fichero. Así que se extraen los
 * segmentos del original y se usan… con una condición.
 *
 * ⚠️ LA CONDICIÓN ES EL ARREGLO, NO UN ADORNO: solo si el texto que se va a
 * analizar es EL MISMO que el del fichero. Si el usuario editó, los segmentos
 * describen el original y el texto describe la edición — el diff emitiría
 * diferencias sobre celdas QUE EL USUARIO YA CORRIGIÓ. Eso no es medio arreglo:
 * es un informe falso con sello de estructura, que es peor que no emitir nada.
 *
 * ⚠️ Y SE COMPARA POR EL MISMO HASH QUE USA TODO LO DEMÁS. No por igualdad de
 * cadenas: `generateContentHash` normaliza saltos, tabuladores, espacios
 * repetidos y mayúsculas, así que abrir el modal y guardar sin tocar nada —que
 * puede reescribir un salto de línea— NO cuenta como edición. Reimplementar aquí
 * una comparación propia sería una segunda definición de «el mismo texto».
 */
export function puedeUsarLaEstructura(
  textoAAnalizar: string,
  textoDelFichero: string,
): boolean {
  if (typeof textoAAnalizar !== 'string' || typeof textoDelFichero !== 'string') return false;
  // ⚠️ SE RECORTA ANTES DE MEDIR, y lo cazó una mutación que sobrevivió: con
  // `length === 0` a secas, `'   '` pasa la guarda y luego normaliza a vacío —
  // dos textos en blanco tendrían el mismo hash y esto diría que SÍ se puede
  // usar la estructura de un fichero que no dio texto.
  if (textoAAnalizar.trim().length === 0 || textoDelFichero.trim().length === 0) return false;
  return generateContentHash(stripSegmentationMarkers(textoAAnalizar))
      === generateContentHash(stripSegmentationMarkers(textoDelFichero));
}

export type EstructuraDeLaBandeja =
  | { trozos: StoredChunk[]; motivo: 'usada' }
  | { trozos: null; motivo: 'sin_trozos' | 'sin_texto_guardado' | 'editado' };

/**
 * LOS TROZOS GUARDADOS DEL DOCUMENTO, SI EL TEXTO DEL EDITOR NO HA CAMBIADO (B.177; arreglo de la deuda del 06/12,
 * director, 07/12/2026). «No ha cambiado» es: el texto del editor es el `full_text` del documento, por
 * `puedeUsarLaEstructura`, la misma definición de «el mismo texto» que todo lo demás.
 *
 * ⚠️ HASTA HOY SE COMPARABA CON LOS TROZOS UNIDOS, y eso no reconstruye el texto en los documentos con secciones
 * partidas: `subdivideSection` pega el título de la sección delante de cada pedazo y los pedazos se solapan
 * (`lib/chunking.ts`). La guarda decía «editado» sin que nadie editara —NOR-10, CLI-12, CLI-13, NOR-11 y CLI-01 en
 * `SQL_CHG_08`— y el modal leía en plano. Con el `full_text` se compara contra el texto del que salieron los trozos.
 *
 * Sin editar, los trozos son los MISMOS que lee la bandeja (el documento y su generación activa), y así la petición
 * del juez desde el modal es la de la bandeja. Las lecturas van inyectadas: la decisión se prueba sin Supabase.
 */
export async function estructuraDeLaBandeja(
  textoDelEditor: string,
  leer: { trozos: () => Promise<StoredChunk[]>; textoGuardado: () => Promise<string | null> },
): Promise<EstructuraDeLaBandeja> {
  const trozos = await leer.trozos();
  if (trozos.length === 0) return { trozos: null, motivo: 'sin_trozos' };
  const guardado = await leer.textoGuardado();
  if (!guardado) return { trozos: null, motivo: 'sin_texto_guardado' };
  if (!puedeUsarLaEstructura(textoDelEditor, guardado)) return { trozos: null, motivo: 'editado' };
  return { trozos, motivo: 'usada' };
}
