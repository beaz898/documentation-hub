import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: el resumen y la recomendación según lo que se enseña.
// node claude/herramientas/mutar-cli.mts claude/mutantes/resumen-de-los-hallazgos.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/resumen-de-los-hallazgos.ts',
  arnes: 'lib/analysis/resumen-de-los-hallazgos',
  proyecto: 'suite',
  tests: 54,
  mutantes: [
    { nombre: 'INDEXAR se queda', ancla: "{ recommendation: 'REVISAR' }", cambio: "{ recommendation: 'INDEXAR' }" },
    { nombre: 'REVISAR y NO_INDEXAR también se tocan', ancla: "a.recommendation === 'INDEXAR' && (", cambio: '(' },
    { nombre: 'el duplicado que no es exacto no cuenta', ancla: ' || a.isDuplicate === true)', cambio: ')' },
    { nombre: 'el duplicado exacto cambia', ancla: 'if (esDuplicadoExacto(a)) return { ...nada, ...cuentas };', cambio: '' },
    { nombre: '«Información nueva» se queda', ancla: ", newInformation: '' }", cambio: ' }' },
    { nombre: 'se pierde el aviso de incompleto', ancla: 'if (lista(a.stageFailures).length > 0) return a.summary;', cambio: '' },
    { nombre: 'se pierde el aviso del límite', ancla: 'return lista(a.limitesDeLongitud).length > 0 ? `${AVISO_DEL_LIMITE} ${frase}` : frase;', cambio: 'return frase;' },
    { nombre: 'los solapamientos no cuentan', ancla: 'const s = lista(a.overlaps).length;', cambio: 'const s = 0;' },
    { nombre: 'cuenta puntos y no problemas', ancla: 'const c = contarProblemas(lista(a.discrepancies) as PuntoQueCuenta[]);', cambio: 'const c = lista(a.discrepancies).length;' },
    { nombre: 'singular: Revísalas', ancla: "c === 1 ? 'Revísala' : 'Revísalas'", cambio: "'Revísalas'" },
    { nombre: 'singular: Revísalos', ancla: "s === 1 ? 'Revísalo' : 'Revísalos'", cambio: "'Revísalos'" },
    { nombre: 'toca lo que recibe', ancla: 'const cuentas = { contradicciones: c, solapamientos: s };', cambio: "const cuentas = { solapamientos: s, contradicciones: c }; if (s > 0) a.newInformation = '';" },
    { nombre: 'sin terminar: no se mira', ancla: 'deLosHallazgos ?? fraseSinTerminar(', cambio: 'deLosHallazgos ?? ((..._x: unknown[]) => null)(' },
    { nombre: 'sin terminar: manda sobre los hallazgos', ancla: "const frase = deLosHallazgos ?? fraseSinTerminar(a.cola, deIndexarARevisar ? 'REVISAR' : a.recommendation);", cambio: "const frase = fraseSinTerminar(a.cola, deIndexarARevisar ? 'REVISAR' : a.recommendation) ?? deLosHallazgos;" },
    { nombre: 'sin terminar: pasa INDEXAR a REVISAR', ancla: "(deLosHallazgos !== null || a.isDuplicate", cambio: "(deLosHallazgos !== null || fraseSinTerminar(a.cola, '') !== null || a.isDuplicate" },
    { nombre: 'sin terminar: el duplicado dice «sin problemas»', ancla: "deIndexarARevisar ? 'REVISAR' : a.recommendation", cambio: 'a.recommendation' },
    { nombre: 'sin terminar: también con la cola terminada', ancla: 'if (!c || !colaPendiente({ cola: c })) return null;', cambio: 'if (!c) return null;' },
    { nombre: 'sin terminar: singular', ancla: "y === 1 ? 'Queda 1 documento sin comparar.' : ", cambio: '' },
    { nombre: 'sin terminar: singular de los que no se han podido', ancla: "x === 1 ? '1 documento no se ha podido comparar.' : ", cambio: '' },
    { nombre: 'sin terminar: cuenta también los que no se pueden', ancla: 'const y = quedanPorComparar(c)', cambio: 'const y = c.conIndicios - c.comparadas' },
    { nombre: 'sin terminar: siempre «sin problemas»', ancla: "recomendacion === 'INDEXAR' ? ", cambio: "recomendacion !== '' ? " },
    { nombre: 'el job: sin forma, se aplica igual', ancla: "return sinTocar('sin_forma');", cambio: ';' },
    { nombre: 'el job: si lanza, tumba', ancla: "return sinTocar('fallo');", cambio: "throw new Error('x');" },
    { nombre: 'el job: si falla, nulo', ancla: '    return resultado;', cambio: '    return null;' },
    { nombre: 'el job: en silencio', ancla: "    console.log(lineaDelResumen('analysis-jobs', job, r));\n", cambio: '' },
  ],
};
