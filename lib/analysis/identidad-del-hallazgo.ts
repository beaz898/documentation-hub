import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * EL IDENTIFICADOR DE UN HALLAZGO, EL TIPO (13/12/2026, fase 1; marcas del árbitro desde la fase 2, 14/12/2026). Sale de
 * `tipos-del-analisis-publicado.ts`, que lo reexporta, para que aquél no pase de 400 líneas. Viaja en el jsonb de cada
 * pasada (`analysis_results.analysis->discrepancies[i].hallazgo`), sólo en la prosa del rápido con documento.
 *
 * `id`, qué ERROR es, opaco (`randomUUID`). `alias`, las huellas de sus citas exactas (sha-256 de `claveDeLaCita`, 16
 * hexadecimales): no es texto del cliente. `por`, quién lo decidió: las reglas (fase 1) o el árbitro (fase 2).
 * LAS MARCAS DEL ÁRBITRO (fase 2, sólo con `por: 'arbitro'`; ausentes en lo guardado antes):
 *   · `enunciado`: la huella de la pregunta que lo decidió (`HUELLA_DE_LA_PREGUNTA`);
 *   · `distintos`: los ids que el árbitro declaró distintos de éste. Ids opacos, sin texto. Un par decidido no cambia;
 *   · `juntados`: los ids que absorbió, cada uno con sus alias, su fecha y SU TARJETA ENTERA (decisión del arquitecto,
 *     14/12, D1 (a)). Es texto del cliente que ya estaba en este mismo jsonb, en pasadas anteriores; su lector es
 *     DESHACER: con el interruptor apagado, cada absorbido vuelve con su tarjeta (`deshacer-lo-juntado.ts`);
 *   · `absorbidas` (15/12/2026, e): las tarjetas SIN ID que se juntaron con éste (por la variante o por el árbitro), cada
 *     una con su huella y SU TARJETA ENTERA. Sus lectores: la regla de la variante entre dos ids, que compara TODAS las
 *     tarjetas de cada uno (`repartir-en-la-puerta.ts`), y la auditoría (SQL_CHG_18). Apagar quita sus alias, salvo los
 *     de la variante, y no las devuelve como líneas: nunca lo fueron.
 */
export interface IdentidadDelHallazgo {
  id: string;
  alias: string[];
  por: 'reglas' | 'arbitro';
  enunciado?: string;
  distintos?: string[];
  juntados?: JuntadoAlHallazgo[];
  absorbidas?: AbsorbidaPorElHallazgo[];
}

type Discrepancia = FinalAnalysis['discrepancies'][number];
/** La tarjeta de un absorbido, como se enseñaba: sin su identidad, su marca de memoria ni su posición (se recalculan). */
export type TarjetaJuntada = Omit<Discrepancia, 'hallazgo' | 'memoria' | 'posicion'>;

/** Un id absorbido por otro. `desde`: desde cuándo se conocía; `cuando`: cuándo se juntó. `regla: 'variante'`: lo juntó la
 *  regla de la variante (`variante-por-regla.ts`), no el árbitro, y apagar no lo deshace (14/12/2026, 19:45). */
export interface JuntadoAlHallazgo { id: string; alias: string[]; desde: string; cuando: string; tarjeta: TarjetaJuntada; regla?: 'variante' }

/** Una tarjeta sin id que se juntó con un id (15/12/2026, e). `huella`: la de su cita, que está en los alias; `cuando`:
 *  cuándo se juntó. `regla: 'variante'`: la juntó la regla de la variante, y apagar no la deshace. */
export interface AbsorbidaPorElHallazgo { huella: string; cuando: string; tarjeta: TarjetaJuntada; regla?: 'variante' }
