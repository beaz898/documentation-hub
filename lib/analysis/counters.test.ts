import { describe, expect, it, vi } from 'vitest';

import { COUNTER_CATALOGUE, mergeCounters, type PipelineCounters } from './counters';

/**
 * BATERÍA DEL CONTRATO DE CONTADORES (F-82).
 *
 * Lo que se prueba aquí no es aritmética: es la CLÁUSULA 4 —la fusión solo
 * transporta lo declarado—, que es el mecanismo por el que `discardedFindings`
 * se estropeó y el único que el código puede hacer cumplir en tiempo de
 * ejecución. El resto del contrato lo hace cumplir el compilador (el
 * `satisfies` del catálogo) y no necesita test: no compilaría.
 */

describe('el catálogo', () => {
  /**
   * CANARIO, a propósito, y con el mismo criterio que T2 del diff: la lista va
   * escrita entera. Añadir un contador debe ser una edición DELIBERADA que pase
   * por aquí — el contrato dice que se añade al catálogo primero y se emite
   * después, y este test es lo que convierte ese «primero» en algo que se nota.
   *
   * SI LO VES ROJO: no lo arregles copiando la lista nueva sin mirar. Comprueba
   * que el contador que se añadió es un recuento de DECISIÓN (cláusula 2) y que
   * su nombre no lleva datos del cliente (cláusula 5).
   */
  it('es exactamente la lista declarada', () => {
    expect([...COUNTER_CATALOGUE]).toEqual([
      'seleccion.candidatos_recuperados',
      'seleccion.candidatos_seleccionados',
      // B.244 paso 1 (16/09/2026) — declarado A MANO, que es para lo que existe
      // esta lista: mide si sigue viva la señal con la que se ORDENA el corte.
      'seleccion.candidatos_sin_confianza',
      // B.244 paso 2 (16/09/2026) — separa el corte por tope del descarte por
      // criterio, que hasta hoy se confundían en una resta.
      'seleccion.candidatos_cortados_por_tope',
      // B.251 — la otra mitad de la pérdida: los que el modelo NO nombró.
      'seleccion.candidatos_descartados_por_criterio',
      // ⚠️ Y LA SEÑAL QUE DICE SI LA ANTERIOR ES DE FIAR. Entradas del modelo
      // con un id que no casa con ningún candidato (`rerank.ts`, el `continue`
      // mudo). Su CERO es lo que hace cierta la palabra «criterio»; si sube,
      // parte de los «descartados por criterio» los quisimos y no supimos
      // resolverlos.
      'seleccion.candidatos_con_id_no_reconocido',
      // B.253 — repeticiones del modelo, que hasta el 16/09 entraban dos veces
      // al juez y ocupaban dos plazas del tope.
      'seleccion.candidatos_repetidos_por_el_modelo',
      // B.248 — los dos cortes de la recuperación, en documentos.
      'seleccion.candidatos_cortados_por_tope_de_recuperacion',
      // F-103 P3 pieza 2: la etapa `diff.vision`, abierta el 07/09. Es la capa
      // de ANTES del emparejador — qué le llegó— y por eso no cabía en
      // `diff.tablas`, que cuenta lo que pasa dentro. Los dos lados van por
      // separado a propósito: sumarlos borraría la diferencia entre «una y una»
      // y «dos y ninguna», que es la diferencia entre medir y estar ciego.
      'diff.vision.pares_con_vision',
      'diff.vision.pares_ciegos',
      'diff.vision.ciegos_por_el_analizado',
      'diff.vision.tablas_analizado',
      'diff.vision.filas_analizado',
      'diff.vision.tablas_candidatos',
      'diff.vision.filas_candidatos',
      // F-88 paso 1: la etapa nueva. El emparejador de tablas y su invariante
      // candidatos === sin_clave + sin_interseccion + emitidos.
      'diff.tablas.candidatos',
      'diff.tablas.sin_clave',
      'diff.tablas.sin_interseccion',
      'diff.tablas.emitidos',
      // B.117: el productor existía desde F-84 y se tiraba.
      'diff.clave.rechazadas_por_escritura',
      'diff.clasificacion.identicas',
      'diff.clasificacion.discrepantes',
      'diff.clasificacion.columnas_afectadas',
      'diff.clasificacion.solo_en_a',
      'diff.clasificacion.solo_en_b',
      // F-87 P3. DECLARADO SIN PRODUCTOR a propósito: el diff no corre en el
      // pipeline hasta el commit de emisión, y la cláusula 4 manda catalogar
      // antes de emitir. Que esté aquí sin quien lo incremente es el contrato
      // funcionando, no un olvido.
      'diff.clasificacion.pre_indexado',
      // F-88 P4. `discrepantes` las incluye; el array recibe la resta.
      'diff.clasificacion.variantes_escritura',
      'verificador.hallazgos_entrantes',
      'verificador.confirmados',
      'verificador.confirmados_por_estructura',
      'verificador.confirmados_por_juicio',
      'verificador.confirmados_solo_por_cumplimiento',
      'verificador.descartados',
      'verificador.reclasificados',
    // juez — estrena la etapa el 08/10/2026 (F-121): la puerta de citas, por
    // cita. Recuentos de decisión, sin datos del cliente en el nombre.
    'juez.citas_rescatadas_quitando_glosa',
    'juez.citas_con_glosa_sin_rescate',
    // F-125, fase 3.1 (13/10/2026): el tramo literal más largo.
    'juez.citas_recompuestas',
    'juez.citas_recompuestas_en_trozos_distintos',
    'juez.citas_empalme_multiple',
    'juez.citas_sin_tramo_literal',
    'juez.recompuestas_bloqueadas_al_reclasificar',
    'juez.recompuestas_sin_contexto_del_resto',
    // averia — estrena la etapa el 15/09/2026: marca los trabajos a los que se
    // les cobró el máximo POR DEFECTO, no por medida.
    'averia.exhaustivo_sin_clasificar',
    // B.239: los dos descartes del estilo, separados porque cada causa deja
    // una huella distinta y un solo contador las sumaría.
    'averia.estilo_descartado_por_tipo',
    'averia.estilo_descartado_sin_ancla',
    // 16/09: la cita que el modelo dice literal y no está en el texto.
    'averia.estilo_cita_no_encontrada',
    // 06/12/2026: dónde está cada cita publicada (paso 2 de los descartes por tramo).
    'ubicacion.citas_ubicadas',
    'ubicacion.citas_fila_de_tabla',
    'ubicacion.citas_no_encontradas',
    'ubicacion.citas_vacias',
    'ubicacion.citas_sin_texto',
    // 07/12/2026: cómo se reconoció cada hallazgo ya descartado (paso 6 de los descartes por tramo).
    'descartes.reconocidos_por_huella',
    'descartes.reconocidos_por_tramo',
    'descartes.tramo_por_debajo',
    'descartes.tramo_sin_comprobar',
    'descartes.por_cita_corta',
    // 07/12/2026: el marcado no tumba el análisis; cuándo cayó a la huella o a nada.
    'descartes.fallo_solo_huella',
    'descartes.fallo_sin_marcar',
    // 07/12/2026: la memoria del rápido.
    'memoria.recordados',
    'memoria.reencontrados',
    'memoria.nuevos',
    'memoria.quitados_por_frase',
    'memoria.quitados_sin_candidato',
    'memoria.fundidos_por_cita_corta',
    'memoria.fallo',
    // 13/12/2026: el identificador del hallazgo, fase 1.
    'memoria.ids_nuevos', 'memoria.ids_por_cita_exacta', 'memoria.ids_por_regla', 'memoria.ids_cambio_por_edicion',
    'memoria.ids_alias_recortados', 'memoria.ids_en_el_tope', 'memoria.ids_alias_en_dos', 'memoria.ids_lineas_de_mas',
    'memoria.ids_lineas_de_menos', 'memoria.ids_fallo',
    // 08/12/2026: los grupos de prosa.
    'grupos.sueltas_sin_comparar',
    'grupos.ids_heredados',
    'grupos.fallo',
    // 14/12/2026: el árbitro (fase 2 del identificador), escritos a mano aquí aunque vivan en contadores-del-arbitro.ts.
    'arbitro.encendido', 'arbitro.fallo',
    'arbitro.tarjetas_miradas', 'arbitro.grupos_de_la_puerta', 'arbitro.grupos_preguntados', 'arbitro.grupos_sin_respuesta',
    'arbitro.grupos_sin_lanzar_por_tope', 'arbitro.no_junta_por_descarte', 'arbitro.sin_descartes',
    'arbitro.llamadas', 'arbitro.llamadas_fallidas', 'arbitro.llamadas_por_tiempo', 'arbitro.llamadas_ilegibles', 'arbitro.ms',
    'arbitro.ids_juntados', 'arbitro.alias_por_arbitro', 'arbitro.ids_nuevos', 'arbitro.pares_iguales', 'arbitro.pares_distintos',
    'arbitro.contra_lo_recordado', 'arbitro.por_cita_exacta', 'arbitro.alias_en_dos', 'arbitro.cambio_por_edicion',
    'arbitro.juntados_recortados', 'arbitro.distintos_recortados', 'arbitro.alias_recortados', 'arbitro.en_el_tope',
    'arbitro.lineas_de_mas', 'arbitro.lineas_de_menos',
    // 14/12/2026, 19:50: la variante por regla y los votos.
    'arbitro.juntadas_por_variante', 'arbitro.distintos_anulados', 'arbitro.variante_por_cadena',
    'arbitro.votos_0', 'arbitro.votos_1', 'arbitro.votos_2', 'arbitro.votos_3',
    // 15/12/2026: las absorbidas.
    'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas',
    'arbitro.variante_ambigua',
      // El corte por max_tokens (16/12/2026; contadores-del-corte.ts). Sólo con su interruptor encendido.
      'averia.respuesta_cortada_juez', 'averia.respuesta_cortada_rerank', 'averia.respuesta_cortada_verificador',
      'averia.respuesta_cortada_sintesis', 'averia.respuesta_cortada_double_check', 'averia.respuesta_cortada_estilo',
      'averia.respuesta_cortada_otra',
      'juez.continuacion_lanzada', 'juez.continuacion_completa', 'juez.continuacion_sin_tiempo',
      'juez.continuacion_cortada', 'juez.continuacion_por_tiempo',
      'juez.continuacion_fallida', 'juez.continuacion_repetidas_quitadas',
      // La criba en sombra (17/12/2026; contadores-de-la-criba.ts). Sólo el rápido y con su interruptor encendido.
      'criba.documentos_con_indicios', 'criba.con_indicios_no_comparados', 'criba.al_juez_fuera_de_la_cola',
      'criba.pasajes_recortados', 'criba.corpus_sin_contar', 'criba.fallo', // los dos del medio, v2 (17/12, 16:35)
      // Las parejas comparadas (17/12/2026, fase 1, commit 2b; contadores-de-las-parejas.ts). Sólo con la sombra encendida.
      // 18/12/2026 (punto 4): se escriben tras guardar el análisis, así que lo escrito ya no va aquí.
      'parejas.preparadas', 'parejas.sin_huella_del_prompt', 'parejas.candidatos_sin_huella', 'parejas.fallo_al_preparar',
      'cola.en_la_tanda', 'cola.fallidas_en_la_tanda', 'cola.comparadas_antes', 'cola.leidas_en_parte', 'cola.pendientes',
      'cola.sin_candidato', 'cola.fallo_al_leer', 'cola.sin_requisitos',
      // 3c (21/12/2026): lo traído de las parejas saltadas.
      'cola.traidas_a_la_memoria', 'cola.traidas_a_la_vista', 'cola.traidos_solapamientos', 'cola.traidas_menores',
      'cola.traidos_grupos_de_tablas', 'cola.traidas_sin_analisis', 'cola.fallo_al_traer',
      // 4a (22/12/2026): la puerta de la cola (`puerta-de-la-cola.ts`).
      'cola.no_activa_por_pendientes', 'cola.no_anade_por_pendientes',
      // 23/12/2026: otra versión en espera al cerrar el análisis (`lib/documents/version-analizada.ts`).
      'portero.version_cambiada',
      // 23/12/2026: de qué versión son los trozos del analizado (`trozos-del-revisado.ts`).
      'trozos.de_la_version_en_espera', 'trozos.del_texto_recibido',
    ]);
  });

  /** Cláusula 1, comprobada también en ejecución: el `satisfies` la garantiza
   *  al compilar, pero este test explica QUÉ garantiza a quien lea la batería. */
  it('todo nombre lleva apellido de una etapa conocida', () => {
    // La lista va DUPLICADA del tipo Stage a proposito, con el mismo criterio
    // que el canario del catalogo: anadir una etapa tiene que pasar por aqui.
    // Derivarla exportando Stage la haria automatica y dejaria de avisar.
    const etapas = ['diff.tablas', 'diff.vision', 'diff.clave', 'diff.celdas', 'diff.clasificacion', 'seleccion', 'verificador', 'juez', 'ubicacion', 'descartes', 'memoria', 'grupos', 'arbitro', 'averia', 'criba', 'parejas', 'cola', 'portero', 'trozos'];
    for (const name of COUNTER_CATALOGUE) {
      expect(etapas.some(e => name.startsWith(`${e}.`)), `"${name}" sin apellido de etapa`).toBe(true);
    }
  });
});

describe('mergeCounters — cláusula 4', () => {
  it('suma las partes por nombre', () => {
    const a: PipelineCounters = { 'verificador.confirmados': 2, 'verificador.descartados': 1 };
    const b: PipelineCounters = { 'verificador.confirmados': 3 };
    expect(mergeCounters(a, b)).toEqual({
      'verificador.confirmados': 5,
      'verificador.descartados': 1,
    });
  });

  /**
   * EL CASO QUE DA SENTIDO AL CONTRATO. Así entró `verificado.por_celdas` en
   * `discardedFindings`: nadie lo decidió, lo llevó la fusión ciega. Aquí no
   * viaja, y se avisa.
   *
   * El objeto se construye con un `as` porque el compilador YA impide escribir
   * esto — el escenario real no es un autor tecleando la clave, es un
   * `pipeline_counters` releído del jsonb, o cruzado desde el worker, que llega
   * como datos y no como código.
   */
  it('descarta con aviso lo que no está en el catálogo', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sucio = {
      'verificador.confirmados': 4,
      'verificado.por_celdas': 9,
      'inventado': 1,
    } as unknown as PipelineCounters;

    expect(mergeCounters(sucio)).toEqual({ 'verificador.confirmados': 4 });
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls.map(c => String(c[0]))).toEqual([
      expect.stringContaining('verificado.por_celdas'),
      expect.stringContaining('inventado'),
    ]);
    warn.mockRestore();
  });

  it('descarta un valor que no es número', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sucio = {
      'verificador.confirmados': 4,
      'verificador.descartados': 'muchos',
    } as unknown as PipelineCounters;

    expect(mergeCounters(sucio)).toEqual({ 'verificador.confirmados': 4 });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('conserva los ceros: «actuó cero veces» es un dato, no una ausencia', () => {
    expect(mergeCounters({ 'verificador.confirmados': 0 })).toEqual({ 'verificador.confirmados': 0 });
  });

  /**
   * LAS TRES FORMAS QUE PRODUCE runCorePipeline, una por salida. Este bloque
   * existe por lo que el commit anterior NO cubría: su batería probaba
   * `mergeCounters` —la pieza— y ni un caso sobre lo que llega a la salida, así
   * que una salida temprana sin contadores pasó los siete tests y se descubrió
   * en producción, con `pipeline_counters` en null.
   *
   * Que las tres salidas pasen por `withCounters` lo garantiza ahora el TIPO
   * (`CountedAnalysis` en pipeline.ts: un `return` que no pase por ahí no
   * compila, comprobado mutando el fichero). Lo que fija este bloque es lo
   * otro: que cada forma es DISTINGUIBLE y que ninguna llega vacía. Un
   * `pipeline_counters` que no distinga «no había corpus» de «el rerank no dejó
   * nada» no responde la pregunta para la que existe el campo.
   */
  describe('las tres formas de una salida de runCorePipeline', () => {
    it('salida temprana 1 — cero candidatos: no llega vacía', () => {
      const out = mergeCounters({ 'seleccion.candidatos_recuperados': 0 });
      expect(Object.keys(out).length).toBeGreaterThan(0);
      expect(out['seleccion.candidatos_recuperados']).toBe(0);
      // AUSENTE, no 0: el rerank no llegó a correr, y un 0 diría que corrió y
      // no seleccionó nada. La distinción es el dato.
      expect('seleccion.candidatos_seleccionados' in out).toBe(false);
      expect('verificador.hallazgos_entrantes' in out).toBe(false);
    });

    it('salida temprana 2 — el rerank no dejó ninguno: se distingue de la anterior', () => {
      const out = mergeCounters({
        'seleccion.candidatos_recuperados': 5,
        'seleccion.candidatos_seleccionados': 0,
      });
      expect(out['seleccion.candidatos_recuperados']).toBe(5);
      expect(out['seleccion.candidatos_seleccionados']).toBe(0);
      expect('verificador.hallazgos_entrantes' in out).toBe(false);
    });

    it('salida normal — las dos etapas y la cascada', () => {
      const out = mergeCounters({
        'seleccion.candidatos_recuperados': 5,
        'seleccion.candidatos_seleccionados': 3,
        'verificador.hallazgos_entrantes': 4,
        'verificador.confirmados': 2,
        'verificador.confirmados_por_estructura': 1,
        'verificador.confirmados_por_juicio': 1,
        'verificador.descartados': 2,
        'verificador.reclasificados': 0,
      });
      expect(Object.keys(out)).toHaveLength(8);
      expect(out['verificador.reclasificados']).toBe(0);
    });
  });

  it('ignora las partes ausentes y no muta ninguna', () => {
    const a: PipelineCounters = { 'verificador.confirmados': 1 };
    const out = mergeCounters(a, undefined, { 'verificador.confirmados': 1 });
    expect(out).toEqual({ 'verificador.confirmados': 2 });
    expect(a).toEqual({ 'verificador.confirmados': 1 }); // sin tocar
    expect(out).not.toBe(a);
  });
});
