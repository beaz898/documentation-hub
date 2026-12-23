import { cifrasDeLaCola, FRASE_DEL_TEXTO_CAMBIADO, fraseDeLaCola } from '@/lib/analysis/frase-de-la-cola';
import { NO_SE_PUDO_SEGUIR, SIN_CONEXION } from '@/hooks/chat/seguir-en-el-chat';

/**
 * «SEGUIR COMPARANDO» DESDE LA VENTANA DE LA BANDEJA (4c-3, 23/12/2026; arquitecto, 09:20 y 09:45): la tanda siguiente, con
 * el texto RECIÉN leído del servidor y la huella del análisis que se ve. Si Drive ha traído otra versión, el servidor lo
 * rechaza antes de cobrar, y la lista se refresca. Si la tanda sale bien, la ventana se vuelve a abrir desde la lista ya
 * recargada: enseña el análisis GUARDADO, con su id, que es el que la aprobación a mano exige.
 *
 * Lo que toca la red y la pantalla entra por parámetro, para poder probarlo sin ninguna de las dos.
 */
export interface DocumentoQueSeSigue {
  id: string;
  name: string;
  /** `huellaDelAnalizado` del análisis que enseña la ventana. */
  huella: string;
}

type Respuesta = { ok: boolean; json: () => Promise<Record<string, unknown>> };

export interface SalidasDeLaBandeja {
  leerTexto: () => Promise<Respuesta>;
  pedir: (cuerpo: Record<string, unknown>) => Promise<Respuesta>;
  /** Cierra la ventana y recarga la lista. */
  cerrarYRecargar: () => Promise<void>;
  /** Recarga la lista y vuelve a abrir la ventana con lo guardado, si el documento sigue ahí con su análisis. */
  recargarYReabrir: () => Promise<void>;
  /** `bueno`: la versión se ha activado. */
  avisar: (texto: string, bueno: boolean) => void;
}

export const NO_SE_PUDO_LEER = 'No se pudo leer el texto del documento. Prueba de nuevo en unos segundos.';
export const SIN_GUARDAR = 'El análisis se completó pero no pudo guardarse. Reinténtalo.';

/** Lo que se dice cuando la versión nueva YA se ha activado. */
export function mensajeDeActivada(name: string, analysis: unknown): string {
  const cola = cifrasDeLaCola(analysis);
  const frase = cola ? fraseDeLaCola(cola) : null;
  return `${frase ? `${frase} ` : ''}Sin problemas: la versión nueva de «${name}» se ha activado.`;
}

/** Lo que el servidor dice de una versión en espera que NO se ha activado; `null` si se activó o no había ninguna. */
export function mensajeDelPortero(datos: Record<string, unknown>): string | null {
  const m = datos.versionPromotedMessage;
  return datos.versionPromoted !== true && typeof m === 'string' && m ? m : null;
}

/** Con qué se abre la ventana tras recargar. Una versión en espera sin su análisis no se enseña: nadie la ha analizado. */
export function comoReabrir(
  doc: { stagedPending: boolean; stagedAnalysisResultId: string | null } | undefined,
): 'decidir' | 'abrir' | 'cerrar' {
  if (!doc) return 'cerrar';
  if (!doc.stagedPending) return 'abrir';
  return doc.stagedAnalysisResultId ? 'decidir' : 'cerrar';
}

export async function seguirEnLaBandeja(doc: DocumentoQueSeSigue, s: SalidasDeLaBandeja): Promise<void> {
  try {
    const leido = await s.leerTexto();
    const text = leido.ok ? (await leido.json()).text : null;
    if (typeof text !== 'string' || !text) {
      s.avisar(NO_SE_PUDO_LEER, false);
      return;
    }
    const res = await s.pedir({
      fileName: doc.name, text, documentoEnRevision: doc.id, seguirComparando: true, huellaDelAnalizado: doc.huella,
    });
    if (!res.ok) {
      const datos = await res.json().catch(() => ({} as Record<string, unknown>));
      if (datos.errorType === 'texto_cambiado') {
        await s.cerrarYRecargar();
        s.avisar(FRASE_DEL_TEXTO_CAMBIADO, false);
        return;
      }
      s.avisar(typeof datos.error === 'string' ? datos.error : NO_SE_PUDO_SEGUIR, false);
      return;
    }
    const datos = await res.json();
    if (datos.versionPromoted === true) {
      await s.cerrarYRecargar();
      s.avisar(mensajeDeActivada(doc.name, datos.analysis), true);
      return;
    }
    await s.recargarYReabrir();
    const mensaje = mensajeDelPortero(datos) ?? (datos.guardado === false ? SIN_GUARDAR : null);
    if (mensaje) s.avisar(mensaje, false);
  } catch {
    s.avisar(SIN_CONEXION, false);
  }
}
