import { contarProblemas, type PuntoQueCuenta } from '@/lib/analysis/cuenta-de-problemas';

/** Lo que se mira para elegir el texto de REVISAR. */
export interface ParaElegirElTexto {
  overlaps?: readonly unknown[];
  discrepancies?: readonly PuntoQueCuenta[];
  minorInconsistencies?: readonly unknown[];
  stageFailures?: readonly unknown[];
}

/**
 * QUÉ TEXTO ACOMPAÑA A «REVISAR» EN LA VENTANA (arquitecto, 29/12/2026, 13:27, punto 2b). El de siempre habla de respuestas
 * contradictorias, y con sólo solapamientos no es verdad. «Sólo solapamientos»: hay alguno y no hay contradicciones que
 * cuenten (como las cuenta la ventana, `contarProblemas`), ni inconsistencias menores, ni etapas caídas: con el análisis
 * incompleto no se sabe si las hay. En cualquier otro caso, el de siempre.
 */
export function claveDeRevisar(a: ParaElegirElTexto): 'recommendationRevisar' | 'recommendationRevisarSolapamientos' {
  const solo = (a.overlaps?.length ?? 0) > 0
    && contarProblemas(a.discrepancies ?? []) === 0
    && (a.minorInconsistencies?.length ?? 0) === 0
    && (a.stageFailures?.length ?? 0) === 0;
  return solo ? 'recommendationRevisarSolapamientos' : 'recommendationRevisar';
}
