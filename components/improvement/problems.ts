// Shared types and helpers for problem detection in ImprovementModal.

import type { ComparedValue, PuntoDeSolapamiento } from '@/lib/analysis/types';
import type { GrupoDeProsa } from '@/lib/analysis/tipos-del-analisis-publicado';
import { findTolerant } from '@/lib/texto/localizar-cita';

export type { ComparedValue };

export type ProblemType =
  | 'contradiccion'
  | 'inconsistencia_menor'
  | 'duplicidad'
  | 'ortografia'
  | 'ambiguedad'
  | 'sugerencia';

export interface Problem {
  id: string;
  type: ProblemType;
  title: string;
  description: string;
  textRef?: string;
  relatedDoc?: string;
  /**
   * F-86 paso 0 — el ID del documento relacionado, HERMANO de `relatedDoc`.
   *
   * `relatedDoc` (el nombre) sigue siendo lo que se pinta y lo que entra en los
   * prompts de ImprovementModal; esto NO se enseña ni se le da a ningún modelo.
   *
   * ES EL FINAL DEL RECORRIDO de este commit: aquí es donde el id tiene que
   * llegar para que el commit siguiente —la persistencia de descartes— pueda
   * pedirle al servidor una huella bidireccional en vez de calcularla en el
   * cliente con el nombre, que es lo que hace hoy `makeDiscrepancyFingerprint`
   * en useCrossDocAnalysis.ts.
   *
   * OPCIONAL PARA SIEMPRE: los análisis del jsonb anteriores a este commit no
   * lo traen, y la bandeja los relee meses después.
   */
  relatedDocId?: string;
  /**
   * F-86 paso 3 — LO QUE DICE EL OTRO DOCUMENTO, en crudo.
   *
   * Hasta ahora esto solo existía EMBEBIDO dentro de `description` («En "X":
   * "…"»), o sea inseparable de una frase pensada para leerse. La huella de
   * prosa lo necesita SUELTO: `huellaDeProsa` se construye con las citas de
   * los DOS lados, y sacarlo de la descripción a base de expresiones regulares
   * habría hecho la identidad dependiente del formato de una frase.
   *
   * HERMANO, como `relatedDocId`: `description` no cambia y sigue siendo lo
   * que el usuario lee y lo que leen los tres prompts de ImprovementModal.
   */
  relatedDocSays?: string;
  /**
   * F-88 paso 2 — DE QUÉ MATERIA ES ESTE HALLAZGO.
   *
   * `diff_tabular` = viene del diff de tablas. Su única consecuencia HOY es
   * que se le SUPRIMEN LAS ACCIONES POR FILA, y el motivo no es estético: la
   * tarjeta actual trae el botón de descarte respaldado por la maquinaria de
   * huella de PROSA. Un usuario que lo pulsara sobre una fila tabular
   * registraría el juicio con una identidad de texto — el desajuste exacto que
   * F-86 acaba de matar.
   *
   * Las acciones de verdad llegan con la ficha (commit siguiente), sobre huella
   * TABULAR. Mientras tanto el hallazgo se ve, que es lo que importa: verdad
   * sin promesa de memoria, y es un intervalo de obra, no un estado del
   * producto (F-88 P2).
   */
  origen?: 'diff_tabular';
  /**
   * F-88 ficha A — CON QUÉ TARJETA SE JUNTA ESTA FILA.
   *
   * OPACO, y su oficio es ensamblar dentro de UN resultado: la huella
   * recuerda, el groupId ensambla (F-88 P3). Lo genera el servidor al emitir y
   * lo comparten las filas de una misma pareja de tablas con su entrada en
   * `tableDiffs`.
   *
   * NO SE USA COMO MEMORIA. Si algún día alguien lo guarda para reconocer un
   * hallazgo entre análisis, tendrá dos memorias que divergen — para eso está
   * la huella, que sí es estable.
   */
  groupId?: string;
  /** 09/12/2026, fase 2b: el grupo de prosa que puso el servidor (`grupos-de-hallazgos.ts`). Sólo para pintar:
   *  lo junta y lo ordena `grupos-de-problemas.ts`. Ausente en lo guardado antes de los grupos y en el exhaustivo. */
  grupo?: GrupoDeProsa;
  /** Nivel de confianza de la contradicción (solo para type 'contradiccion'). */
  confidence?: 'alta' | 'posible';
  /** Si el usuario marcó este problema como "no es un error". */
  dismissed?: boolean;
  /**
   * 07/12/2026 — LAS HUELLAS DE TODOS LOS DESCARTES GUARDADOS QUE LO RECONOCEN, por la huella o por tramo. Las pone
   * el servidor junto a `dismissed` y aquí sólo se TRANSPORTAN: «restaurar» las devuelve y el servidor las borra
   * todas (`deshacer-descartes.ts`). Sin ellas, un hallazgo tachado por tramo volvía tachado tras restaurarlo.
   */
  descartesQueLoReconocen?: string[];
  /**
   * F-94 — LA HUELLA TABULAR DE ESTA FILA, tal como la calculó el diff.
   *
   * ⚠️ NO SE RECALCULA EN NINGÚN SITIO, y ésa es toda la decisión: la calcula
   * `huellaDeFila` en `diff-emision.ts` con la clave cruda de los dos lados, sus
   * dos `tableId` y la columna, y viaja hasta aquí por `synthesize.ts`. El
   * cliente la DEVUELVE al descartar; el servidor comprueba que es un sha256
   * bien formado y la registra.
   *
   * POR QUÉ ASÍ Y NO MANDANDO COORDENADAS, que es lo que F-94 P1 proponía:
   * recalcularla en el servidor sería una SEGUNDA implementación del mismo
   * criterio —lo que CLAUDE.md prohíbe y lo que costó B.124— y exigiría mandar
   * las dos claves crudas, los dos tableId y la columna, o sea MÁS datos que la
   * propia huella. Y no gana nada en confianza: una huella inventada registra un
   * descarte que no casa con nada, igual que unas coordenadas inventadas.
   * Lo que Fable decidió —una identidad por especie, calculada en UN sitio— se
   * cumple mejor así, porque el sitio es el diff.
   *
   * AUSENTE en los hallazgos de prosa (usan la huella de prosa) y en los
   * tabulares del camino PRE-INDEXADO, donde no hay id del documento analizado
   * y no se puede construir (F-87 P1). Su ausencia decide: sin huella no hay
   * acciones por fila — ver `mostrarAccionesDeFila`.
   */
  huella?: string;
  /** F-70: valores enfrentados por columna. Solo en contradicciones
   *  confirmadas por estructura. Es material de PRESENTACIÓN: no entra en
   *  `description` ni en nada que lea un modelo. */
  comparedValues?: ComparedValue[];
  /** B.314: sólo en los solapamientos, y SÓLO PARA PINTAR. Lo que leen los
   *  prompts sigue siendo `description`, que no cambia: ver solapamientos.ts. */
  puntos?: Array<PuntoDeSolapamiento & { localizable?: boolean }>;
  severidad?: 'alta' | 'media' | 'baja';
  estructural?: boolean;
  /** B.328: ¿se encontró `textRef` en el texto contra el que se construyó la
   *  lista? Ausente = no se comprobó (sin texto, o un tipo fuera de la regla). */
  localizable?: boolean;
  newDocRow?: string;
  existingDocRow?: string;
}

export type { RawAnalysis } from './analisis-crudo';
import type { RawAnalysis } from './analisis-crudo';

// ⚠️ `findMatchRange` SE BORRÓ EL 05/10/2026: no la llamaba nadie, y era una
// SEGUNDA búsqueda de citas viviendo en la casa. El salto del editor usa
// `findTolerant` (`lib/texto/localizar-cita.ts`), que es el único sitio donde se
// decide dónde está una cita. Dos criterios de «dónde está» se separan sin avisar.

/** `texto`: el del documento contra el que se hizo ESTE análisis (B.328). Con
 *  él, cada cita se busca aquí, una sola vez, y no al pintar. */
export function problemsFromAnalysis(analysis: RawAnalysis, texto?: string): Problem[] {
  const out: Problem[] = [];

  if (analysis.isDuplicate && analysis.duplicateOf) {
    out.push({
      id: `dup-main`,
      type: 'duplicidad',
      title: `Posible duplicado de "${analysis.duplicateOf}"`,
      description: `Confianza ${analysis.duplicateConfidence ?? 0}%. Gran parte del contenido ya existe en el otro documento.`,
      relatedDoc: analysis.duplicateOf,
    });
  }

  if (analysis.overlaps) {
    analysis.overlaps.forEach((o, i) => {
      out.push({
        id: `ovl-${i}`,
        type: 'duplicidad',
        title: `Solapamiento con "${o.existingDocument}"`,
        description: `${o.description} (severidad: ${o.severity})`,
        textRef: o.textRef || undefined,
        relatedDoc: o.existingDocument,
        relatedDocId: o.existingDocumentId,
        puntos: o.puntos,
        severidad: o.severity === 'alta' || o.severity === 'media' || o.severity === 'baja' ? o.severity : undefined,
        estructural: !!o.confirmedBy,
      });
    });
  }

  if (analysis.discrepancies) {
    analysis.discrepancies
      .filter(d => d.confidence !== 'posible')
      .forEach((d, i) => {
        out.push({
          id: `disc-${i}`,
          type: 'contradiccion',
          title: d.topic || `Contradicción con "${d.existingDocument}"`,
          description: `En este documento: "${d.newDocSays}". En "${d.existingDocument}": "${d.existingDocSays}".`,
          textRef: d.newDocSays,
          relatedDoc: d.existingDocument,
          // F-86 paso 0: hermano de relatedDoc. NO entra en `description` ni en
          // `title` — no se enseña y ningún prompt lo lee.
          relatedDocId: d.existingDocumentId,
          // F-86 paso 3: los dos hermanos que la huella de prosa necesita, más
          // el veredicto que el servidor ya dio sobre este hallazgo.
          relatedDocSays: d.existingDocSays,
          dismissed: d.dismissed,
          descartesQueLoReconocen: d.descartesQueLoReconocen,
          origen: d.origen,
          groupId: d.groupId,
          grupo: d.grupo,
          confidence: d.confidence,
          // F-70: solo para pintar. `description` (arriba) queda intacta, y con
          // ella lo que leen los tres prompts de ImprovementModal.
          // F-94: se TRANSPORTA, no se recalcula. Es la identidad con la que
          // el descarte tabular se recordará.
          huella: d.huella,
          comparedValues: d.comparedValues,
          newDocRow: d.newDocRow,
          existingDocRow: d.existingDocRow,
        });
      });
  }

  if (analysis.minorInconsistencies) {
    analysis.minorInconsistencies.forEach((d, i) => {
      out.push({
        id: `minor-${i}`,
        type: 'inconsistencia_menor',
        title: d.topic || `Inconsistencia con "${d.existingDocument}"`,
        description: `En este documento: "${d.newDocSays}". En "${d.existingDocument}": "${d.existingDocSays}".`,
        textRef: d.newDocSays,
        relatedDoc: d.existingDocument,
        relatedDocId: d.existingDocumentId,
        relatedDocSays: d.existingDocSays,
        dismissed: d.dismissed,
        descartesQueLoReconocen: d.descartesQueLoReconocen,
      });
    });
  }

  return texto === undefined ? out : marcarLocalizables(out, texto);
}

/**
 * B.328 (05/10/2026): SÓLO SE CLICA LO QUE SE ENCUENTRA. Cada cita de los
 * solapamientos y de las contradicciones se busca con `findTolerant`, la misma
 * función del salto, contra el texto con el que se construye la lista.
 *
 * ⚠️ UNA VEZ, ATADO AL ANÁLISIS Y NO AL TEXTO EDITABLE: en cada tecla costaba
 * ~200 ms. El precio aceptado: si el usuario edita y una cita deja de existir,
 * su clic puede no encontrar nada. Eso es comprensible; un clic que nunca iba
 * a funcionar es el producto mintiendo.
 */
const TIPOS_CON_SALTO_COMPROBADO: ProblemType[] = ['contradiccion', 'inconsistencia_menor', 'duplicidad'];

export function marcarLocalizables(problemas: Problem[], texto: string): Problem[] {
  const seEncuentra = (cita: string) => cita.trim().length > 0 && findTolerant(texto, cita) !== null;
  const marcados = problemas.map(p => {
    if (!TIPOS_CON_SALTO_COMPROBADO.includes(p.type)) return p;
    return {
      ...p,
      localizable: p.textRef ? seEncuentra(p.textRef) : undefined,
      puntos: p.puntos?.map(punto => ({ ...punto, localizable: seEncuentra(punto.citaNuevo) })),
    };
  });
  // El tamaño real de la ceguera de tablas (B.319), sólo cifras y sólo en el navegador.
  if (typeof window !== 'undefined') console.info('[B.328] citas no localizables', contarNoLocalizables(marcados));
  return marcados;
}

export function contarNoLocalizables(problemas: Problem[]): { puntos: number; deTotalPuntos: number; contradicciones: number; deTotalContradicciones: number } {
  const puntos = problemas.flatMap(p => p.puntos ?? []);
  const contradicciones = problemas.filter(p => (p.type === 'contradiccion' || p.type === 'inconsistencia_menor') && p.textRef);
  return {
    puntos: puntos.filter(x => x.localizable === false).length, deTotalPuntos: puntos.length,
    contradicciones: contradicciones.filter(p => p.localizable === false).length, deTotalContradicciones: contradicciones.length,
  };
}

/** ¿Ofrece salto esta tarjeta? Si se comprobó y no se encontró, no. */
export function ofreceSalto(p: Problem): boolean {
  return !!p.textRef && p.localizable !== false;
}

/**
 * ¿LLEVA ESTA FILA SUS ACCIONES (descartar y resolver)?
 *
 * VIVE AQUÍ, AL LADO DEL TIPO DEL QUE HABLA, y no en el módulo de la pantalla
 * que la usa hoy: decide sobre un `Problem`, así que sobrevive a cualquier
 * reorganización de cómo se pinten los problemas — y ya ha sobrevivido a una.
 *
 * SALIÓ DEL JSX por una mutación que sobrevivió: mientras la condición vivía
 * dentro del pintado, devolverle los botones a una fila tabular NO ROMPÍA
 * NINGÚN CASO, porque el alcance de la suite prohíbe React y ahí dentro no hay
 * nada que vigile.
 *
 * POR QUÉ SE LAS QUITAMOS A LAS TABULARES (F-88 P2): el botón de descarte que
 * pinta la tarjeta actual va respaldado por la maquinaria de huella de PROSA.
 * Pulsarlo sobre una fila de tabla registraría el juicio con una identidad de
 * texto — el desajuste exacto que F-86 mató. Y «resolver» propondría un
 * reemplazo de párrafo sobre una fila de hoja de cálculo.
 *
 * NO SIRVE MIRAR `confirmedBy` NI EL TIPO: R2 emite hallazgos estructurales
 * sobre PROSA y ésos SÍ conservan sus acciones. Lo que decide es la MATERIA,
 * que es lo que `origen` dice.
 *
 * ES TEMPORAL Y ESTÁ FECHADO: la ficha B trae las acciones de verdad, sobre
 * huella TABULAR. Hasta entonces, verdad sin promesa de memoria.
 */
/**
 * ¿ESTA TARJETA LLEVA ACCIONES POR FILA (descartar, resolver)?
 *
 * VIVE FUERA DEL JSX A PROPÓSITO, y no es estilo: dentro no hay nada que la
 * vigile, porque el alcance de Vitest prohíbe React. Salió de ahí por una
 * mutación que sobrevivió, y ya le ha valido la pena una vez — sobrevivió a la
 * reorganización de la ficha A sin que nadie la mirara.
 *
 * ⚠️ CAMBIÓ EL 01/09 (F-94, ficha B) Y CONVIENE LEER LAS DOS ÉPOCAS:
 *
 * ANTES devolvía `origen !== 'diff_tabular'`: NINGÚN hallazgo del diff llevaba
 * acciones. Era correcto y deliberado (F-88 P2) — el botón de descarte estaba
 * respaldado por la maquinaria de huella de PROSA, y pulsarlo sobre una fila
 * habría registrado el juicio con una identidad de texto, el desajuste que F-86
 * mató. La cláusula PAGÓ: durante todo el frente 1 no se registró ni un juicio
 * tabular con la identidad equivocada, porque el botón no existía.
 *
 * AHORA la condición es OTRA y más estrecha: lo que decide no es la materia del
 * hallazgo sino SI TIENE IDENTIDAD CON LA QUE RECORDARSE.
 *   · prosa → sí, siempre: su identidad son las citas, que siempre están.
 *   · tabular CON huella → sí: la huella tabular ya viajó desde el diff.
 *   · tabular SIN huella → NO. Es el camino pre-indexado de F-87 P1: sin id del
 *     documento analizado no hay huella, el hallazgo se emite igual —«justo ahí
 *     es donde más vale»— pero no se puede recordar. Un botón que promete
 *     memoria sin poder cumplirla es peor que no tener botón.
 */
export function mostrarAccionesDeFila(p: Problem): boolean {
  if (p.origen !== 'diff_tabular') return true;
  return typeof p.huella === 'string' && p.huella.length > 0;
}
