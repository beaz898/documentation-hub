import { cifrasDeLaCola, fraseDeLaCola } from '@/lib/analysis/frase-de-la-cola';
import { anadirSolo } from './limpio-de-la-respuesta';
import type { PendingAnalysis } from './types';

/**
 * «SEGUIR COMPARANDO» DESDE LA VENTANA DE RESULTADOS DEL CHAT (4c-2, 23/12/2026): la tanda siguiente, con el fichero ya
 * subido. Si la respuesta dice `limpio` (N = M y ningún problema; `anadirSolo`), el documento se añade solo y se dice
 * (director, 22/12). Si no, la ventana vuelve con el análisis nuevo. Si falla, vuelve con el que había: no se pierde nada.
 *
 * Lo que toca la red y la pantalla entra por parámetro, para poder probarlo sin ninguna de las dos.
 */
export interface SalidasDeSeguir {
  pedir: (cuerpo: Record<string, unknown>) => Promise<{ ok: boolean; json: () => Promise<Record<string, unknown>> }>;
  /** Indexa el documento. `true` sólo si ha entrado en el corpus. */
  anadir: (p: PendingAnalysis) => Promise<boolean>;
  mostrarVentana: (p: PendingAnalysis) => void;
  decir: (role: 'assistant' | 'error', content: string) => void;
  progreso: (porcentaje: number, fase: string) => void;
  recargarCreditos: () => void;
}

export const FASE_DE_SEGUIR = 'Comparando con los documentos siguientes...';
export const FASE_DE_ANADIR = 'Sin problemas. Añadiendo al corpus...';
export const NO_SE_PUDO_SEGUIR = 'No se pudo seguir comparando. Prueba de nuevo en unos segundos.';
export const SIN_CONEXION = 'Error de conexión. Prueba de nuevo en unos segundos.';

/** Lo que dice el chat cuando el documento YA se ha añadido solo. */
export function mensajeDeAnadido(fileName: string, analysis: unknown): string {
  const cola = cifrasDeLaCola(analysis);
  const frase = cola ? fraseDeLaCola(cola) : null;
  return `${frase ? `${frase} ` : ''}Sin problemas: **${fileName}** se ha añadido al corpus.`;
}

export async function seguirEnElChat(antes: PendingAnalysis, s: SalidasDeSeguir): Promise<void> {
  const { ref, storagePath, fileName } = antes;
  // El análisis que vuelve a la ventana si algo falla: el de antes, hasta que llega el nuevo.
  let vigente = antes;
  try {
    s.progreso(10, FASE_DE_SEGUIR);
    const res = await s.pedir({ ref, storagePath, fileName, seguirComparando: true });
    if (!res.ok) {
      const datos = await res.json().catch(() => ({} as Record<string, unknown>));
      s.decir('error', typeof datos.error === 'string' ? datos.error : NO_SE_PUDO_SEGUIR);
      s.mostrarVentana(vigente);
      return;
    }
    const datos = await res.json();
    vigente = {
      ...antes,
      analysis: datos.analysis as PendingAnalysis['analysis'],
      documentSources: (datos.documentSources as PendingAnalysis['documentSources']) ?? antes.documentSources,
      guardado: datos.guardado as boolean | undefined,
    };
    if (!anadirSolo(datos)) {
      s.mostrarVentana(vigente);
      return;
    }
    s.progreso(96, FASE_DE_ANADIR);
    if (await s.anadir(vigente)) s.decir('assistant', mensajeDeAnadido(fileName, vigente.analysis));
  } catch {
    s.decir('error', SIN_CONEXION);
    s.mostrarVentana(vigente);
  } finally {
    s.progreso(0, '');
    s.recargarCreditos();
  }
}
