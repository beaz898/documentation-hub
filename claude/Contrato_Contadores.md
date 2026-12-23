# Contrato de contadores de pipeline (F-82)

*Escrito el 28/08/2026, **antes** del `ALTER TABLE` que crea el campo y antes de
que ningún contador se persista.*

---

## 0. Por qué este fichero existe, y por qué existe ANTES que la columna

La condición 3 de la regla de entrada (`Protocolo_Harness_Tasas.md`, §regla de
entrada) exige que **todo cambio deje contador en producción**. B.110 dice que
esos contadores **no tienen hoy dónde volcarse**. Este fichero es el contrato
del sitio donde van a volcarse, y se escribe antes de crearlo por un motivo que
no es ceremonia:

> Lo que hizo nacer mal a `discardedFindings` **no fue construir poco: fue
> construir SIN CONTRATO.** Un cajón que aceptaba cualquier cosa bajo un nombre
> que prometía otra. El contrato es barato; el sistema grande es caro. Se
> escribe el contrato, se construye lo mínimo. *(Fable, F-82.)*

Y el orden importa por algo concreto: la **cláusula 5** cambia lo que el diff de
tablas puede emitir. Escrita después del código, ya habría en `main` una fase 2
que la incumple — que es exactamente cómo empezó `discardedFindings`:
construyendo primero y nombrando después.

Este fichero es del mismo tipo que `Descarte_Filas_Ajenas.md`: una
especificación de código, escrita antes de tocarlo. No va dentro del protocolo
porque aquel es el método de las **tandas** —cómo se mide con modelos— y esto es
un contrato para el **código de producción**, con otro público y otra vida. El
protocolo remite aquí desde la condición 3, que es quien lo exige.

---

## 1. EL DIAGNÓSTICO, porque es el que explica las cláusulas

`DiscardedFindings` es `Record<string, number>` y se llama «descartados». Dentro
tiene hoy `confirmado.por_estructura`, `confirmado.por_juicio`,
`verificado.por_localizacion` y `verificado.por_celdas` — cuatro cosas que **no
se descartaron**. El pendiente del renombrado lleva abierto desde la sesión 47
(24/08) por esto.

**La pregunta que importa no es cómo se llaman, sino cómo llegaron ahí.** Y la
respuesta está en dos líneas:

```ts
// pipeline.ts:419
for (const [key, n] of Object.entries(counts)) mergedDiscarded[key] = (mergedDiscarded[key] ?? 0) + n;
// synthesize.ts:231
for (const [reason, count] of Object.entries(j.discarded)) discardedFindings[reason] = ... + count;
```

Dos fusiones **ciegas**. `verificado.por_celdas` no llegó a `discardedFindings`
porque alguien decidiera persistirlo ahí: llegó porque lo metieron en la misma
bolsa y **la bolsa se vuelca entera**. El destino de un contador lo decide el
CONTENEDOR, no su autor. Y el punto de entrada no pide nada:

```ts
// pipeline.ts:154
function bumpCount(counts: DiscardedFindings, key: string): void
```

`key: string`. Cualquier cadena. No hay un solo punto del recorrido donde
alguien tenga que declarar qué es lo que está contando.

**Consecuencia para el contrato**: tres de las cinco cláusulas regulan el
NOMBRE, el SIGNIFICADO y la LECTURA de un contador. Ninguna de las tres habría
impedido nada de lo anterior. Por eso hacen falta la 4 y la 5.

---

## 2. LAS CINCO CLÁUSULAS

### 1 — Prefijo de etapa y namespace en todo contador. Nada sin apellido.

Todo nombre lleva la etapa que lo emite: `diff.tablas.*`, `diff.clave.*`,
`diff.celdas.*`, `diff.clasificacion.*`, `seleccion.*`, `verificador.*`. Un
contador sin apellido no se sabe de quién es, y lo que no se sabe de quién es no
se puede retirar: para comprobar que `discardedFindings` no lo lee nadie hubo
que recorrer el repositorio entero.

**Abrir una etapa es una decisión, no el efecto de escribir una cadena.** La
lista de etapas vive en el tipo `Stage` de `lib/analysis/counters.ts` y está
CERRADA; ampliarla se hace ahí y se justifica aquí. Registro de las que se han
abierto después del contrato:

- **`diff.tablas` — abierta el 30/08/2026 (F-88 paso 1), con el emparejador de
  tablas.** Ninguna de las que había podía alojar sus contadores, y el motivo
  es de fronteras, no de gusto: `diff.clave` cuenta lo que decide el
  descubrimiento de clave DENTRO de un par de tablas ya elegido, `diff.celdas`
  compara celdas y `diff.clasificacion` reparte filas ya emparejadas. El par de
  TABLAS no tenía etapa porque hasta F-88 nadie elegía pares: la fase 1 recibía
  dos tablas ya escogidas y el repositorio no tenía quién las escogiera.
  La etapa nace con la pieza que la necesita.
  Sus cuatro contadores sostienen una invariante que su batería vigila:
  `candidatos === sin_clave + sin_interseccion + emitidos`. Es lo que hace
  cierta la regla de F-88 «todo lo demás se cuenta» — un par evaluado no puede
  desaparecer sin dejar rastro en exactamente uno de los tres destinos.

- **`diff.vision` — abierta el 07/09/2026 (F-103 P3, pieza 2), con los
  denominadores de los ceros del diff.** Y por la misma razón de fronteras que
  abrió `diff.tablas`: aquella etapa cuenta lo que pasa **dentro** del
  emparejador —cuántos pares se cayeron y por cuál de las tres puertas— y
  ninguno de sus contadores puede decir **qué le llegó**. Son preguntas
  distintas, y un cero de cada una significa lo contrario: «miré y no había
  clave» frente a «no me llegó ni una tabla».
  El caso que la funda no es hipotético: esas dos frases están en el registro de
  tandas con una semana de diferencia —«0 parejas» (correcto) y «0 sobre 0
  parejas» (B.175, ceguera)— y **desde fuera eran indistinguibles**.
  Sus siete contadores cuentan **los dos lados por separado**, y eso también es
  de fronteras: un total de «2 tablas» no distingue «una y una» —comparables— de
  «dos y ninguna», que es ceguera con buena pinta. Ninguno lleva nombre ni id de
  tabla (cláusula 5).
- **`juez` — abierta el 08/10/2026 (F-121), con el repliegue de la glosa en la
  puerta de citas.** Ninguna de las que había era la puerta: `verificador` cuenta
  la cascada que viene DESPUÉS del juez, y `seleccion` lo que pasa ANTES. Sus dos
  contadores cuentan por CITA cuántas llevaban glosa entre corchetes, fallaban la
  comprobación de siempre y se verificaron al quitarla, y cuántas siguieron
  fallando. Ninguno lleva texto del cliente (cláusula 5). La puerta tenía ya
  recuentos (`verificado.por_localizacion`, `frontera.cita_solo_por_cabeza_y_cola`)
  en `discardedFindings`, que es lo que este contrato manda no repetir; éstos son
  los primeros de la puerta que pasan por el catálogo.
  **Ampliada el 13/10/2026 (F-125, fase 3.1) con los SEIS del TRAMO LITERAL MÁS
  LARGO**, que sólo se aplica a las citas de las CONTRADICCIONES y sólo cuando la
  comprobación de siempre y la glosa ya fallaron (`repliegue-de-tramo.ts`). Se
  emiten SIEMPRE que el juez corrió, también a cero, sumados sobre todas las
  parejas de la pasada (`contadoresDelTramo`, llamada en `pipeline.ts` DESPUÉS de
  la cascada). Ninguno lleva texto del cliente.
  | Contador | Qué cuenta, y cuándo sube | Granularidad | Qué NO cuenta |
  |---|---|---|---|
  | `juez.citas_recompuestas` | Citas cuyo tramo dio `recompuesta` **y** de las que `frase-real.ts` sacó las dos frases reales: la cita pasó la puerta por (B) | por CITA (un lado de una contradicción), sumado en la pasada | Lo que pasa después con el hallazgo: si el otro lado falla, si el verificador lo tira o si la guarda lo bloquea, la cita ya contó. Tampoco las `recompuesta` sin las dos frases (`sin_frases`) |
  | `juez.citas_recompuestas_en_trozos_distintos` | De las de arriba, las que tienen la frase del ancla y la del resto en TROZOS DISTINTOS del texto entregado. Es la medida de distancia de 3.1: en trozos, no en caracteres (la distancia en caracteres queda en el registro) | por CITA; es un SUBCONJUNTO del anterior | Las de un mismo trozo, por lejos que estén. LUGAR (las dos piezas en el trozo 8) no cuenta |
  | `juez.citas_empalme_multiple` | Citas cuyo tramo dio `empalme_multiple`: el ancla en medio y restos a los dos lados. El hallazgo muere como hoy | por CITA | — |
  | `juez.citas_sin_tramo_literal` | Citas sin ningún tramo literal que llegue al ancla mínima (40 caracteres normalizados o el 50 % de la cita). El hallazgo muere como hoy | por CITA | Las que no llegaron al tramo (pasaron antes, o por piezas: `no_aplica`) |
  | `juez.recompuestas_bloqueadas_al_reclasificar` | Contradicciones con la marca `recompuesta` que caían en la rama de reclasificar a solapamiento y la guarda de D4 mató: un solapamiento no pasa por verificador | por HALLAZGO, en la cascada (`discarded` de la pareja, `descartado.recompuesta_al_reclasificar`) | Las reclasificaciones sin marca, que siguen como hoy en `verificador.reclasificados` |
  | `juez.recompuestas_sin_contexto_del_resto` | Contradicciones con la marca `recompuesta` cuya frase del resto dejó VACÍO el contexto del verificador (`contextoDeLaCita` no la encontró, o tocaba más de tres trozos): mueren, porque se verificarían con media evidencia (arquitecto, 13/10/2026, commit 8) | por HALLAZGO, en la cascada (`descartado.recompuesta_sin_contexto_del_resto`) | ⚠️ Las que tienen las dos frases en el MISMO trozo: ahí la unión no añade nada y es el caso BUENO —LUGAR—, que sigue. La condición es «vacío», no «no añadió» |

  ⚠️ **LA TRAMPA DE `estado: 'cruza'`, desde el 13/10/2026.** El sello del contexto
  del verificador (`lineaDelContexto`, «… (cruza)») y `contarSinContexto` leen el
  `estado` de cada lado. Hasta ese día `cruza` sólo significaba «la cita cruza
  trozos de verdad». Desde el commit 8 de la fase 3.1 significa TAMBIÉN «hallazgo
  recompuesto con las dos frases en trozos distintos, unidos para el verificador»
  (`conLaFraseDelResto`, `pipeline.ts`), y entonces los vecinos van vacíos a
  propósito. **Nadie mida `estado='cruza'` creyendo lo primero**: lo que separa los
  dos casos es `juez.citas_recompuestas_en_trozos_distintos`.

  ⚠️ **LAS DOS TRAMPAS DE `paso`, desde el 13/10/2026 (commit 10 de la fase 3.1).**
  `paso` —la vía de una cita que pasó, o el paso en que se rindió la que falló— puede
  valer desde ese día **`'recompuesta'`**: la cita pasó por el tramo literal más
  largo. **Ningún SQL escrito antes de esa fecha lo contempla** (`SQL_B313`, `B332`,
  `B333`, `F123_08`, `F124_01`, `A2A4` leen `paso` como texto).
  - **En el log** («Contradicción verificada … nuevo: longitud=…, paso=…»), un lado
    que pasó por el tramo dice `paso=recompuesta`. Antes de ese commit habría dicho
    `paso=literal`, porque lo que se comprueba al registrarlo es la frase real del
    ancla, que sí es literal. **Quien cuente `paso=literal` en logs anteriores al
    commit 10 se traga los empalmes.**
  - **En `descartesPorCita`** (el lado verificado de un hallazgo descartado porque
    falló el otro), un lado que pasó por el tramo se guarda como `'recompuesta'`.
    Antes de ese commit se habría guardado como **`'segmentos_de_fila'`**, el valor
    por defecto de `datosDelAcierto` cuando la cita no casa en ningún pajar, que es
    FALSO: señala el camino de tablas. Ninguna fila con ese error llegó a la base: el
    commit 10 va en el mismo push que el tramo.
  - `'recompuesta'` está en `ViaDeLaCita`, no en `PasoDeLaCita`: no es un paso de la
    búsqueda y `AVANCE_DEL_FALLO` no la ordena. Un lado que salió `cita_entera` (D7)
    se registra como `'normalizada'`.

  `resto_insuficiente`, `resto_no_literal`, `cita_entera`, `no_aplica` y
  `sin_frases` NO llevan contador: quedan en el registro por pareja,
  `citasAlTramo`, con la salida, las posiciones, la distancia, los trozos y las
  frases reales si las hay. **Quién lo decidió y cuándo**: `resto_insuficiente` y
  `resto_no_literal` (y las muertes de `empalme_multiple` y `sin_tramo_literal`)
  son D6, del arquitecto, el 12/10/2026; que `cita_entera` pase como `normalizada` y quede anotada es D7, el mismo día, pero que no lleve contador lo decidió Code;
  **`sin_frases` NO lo cubría D6** —hablaba de las otras cuatro salidas—: que no
  lleve contador lo decidió el arquitecto el 13/10/2026, al revisar el commit 4;
  lo de `cita_entera` y lo de `no_aplica` lo decidió Code al escribir el commit 4, y queda declarado aquí.
- **`ubicacion` — abierta el 06/12/2026 (paso 2 de los descartes por tramo, opción C del director).** Ninguna de
  las que había es la publicación: `juez` cuenta la puerta, que comprueba contra lo ENTREGADO al juez; ésta busca
  cada cita ya publicada en el texto que se analiza (el analizado) y en el `full_text` (el candidato), para guardar
  su posición (`posicion-de-las-citas.ts`, llamada en `pipeline.ts` sobre el análisis ya montado, en el rápido y en
  el exhaustivo). Por CITA —un lado de una contradicción, de una inconsistencia menor o de un punto de
  solapamiento—, cada una en UNO de los cinco, y los cinco se emiten siempre, también a cero. Ausentes = no corrió:
  el duplicado exacto del rápido sale antes, o la lectura lanzó y el análisis siguió sin posiciones.
  | Contador | Qué cuenta |
  |---|---|
  | `ubicacion.citas_ubicadas` | Está en el texto; se guardan todas sus apariciones |
  | `ubicacion.citas_fila_de_tabla` | No está en el texto y la puerta (`verifyQuote`) la reconoce como fila de tabla de ese documento: el texto guarda «Columna: valor» y el juez lee sólo los valores (`SQL_CHG_09`) |
  | `ubicacion.citas_no_encontradas` | Ni en el texto ni como fila. En el modal, lo esperable es que el usuario editara la frase |
  | `ubicacion.citas_vacias` | No queda nada al normalizarla; no se buscó |
  | `ubicacion.citas_sin_texto` | No había texto: candidato sin `full_text` o sin id, o no volvió de la lectura; no se buscó |

  Ninguno lleva texto del cliente. ⚠️ Un lado analizado de un Excel cuyos trozos no viajan (el modal con el texto
  editado) no puede salir «fila»: sale «no encontrada».
- **`descartes` — abierta el 07/12/2026 (paso 6 de los descartes por tramo, director: sólo en el rápido).** Ninguna
  de las que había mira el estado del USUARIO: ésta cuenta cómo se reconoció, al responder, cada hallazgo que el
  usuario ya había descartado (`marcar-descartes-del-rapido.ts`, llamada en `/api/analyze-v2` antes de guardar; el
  marcado sigue fuera del jsonb, sólo viajan las cuentas). Por HALLAZGO —contradicción o inconsistencia menor—, cada
  uno en UNO o en ninguno, y los cuatro se emiten siempre, también a cero. Al reabrir desde la bandeja no hay dónde
  guardarlos: van al registro, con una línea por reconocimiento por tramo (qué descarte y los dos porcentajes).
  | Contador | Qué cuenta |
  |---|---|
  | `descartes.reconocidos_por_huella` | La huella de hoy lo reconoce |
  | `descartes.reconocidos_por_tramo` | La huella no, y un descarte con citas de sus dos documentos sí, por la regla del 40 % (`descarte-por-tramo.ts`) |
  | `descartes.tramo_por_debajo` | Tiene descartes con citas de sus dos documentos, se pudo comparar con alguno y ninguno llega |
  | `descartes.tramo_sin_comprobar` | Tiene descartes con citas de sus dos documentos y con ninguno se pudo comparar (sin posición, cita no ubicada, otro texto, o la cita del descarte no está): se enseña |
  | `descartes.por_cita_corta` | (11/12/2026, opción C) NO es una casilla más: DE LOS `reconocidos_por_tramo`, los que todos los descartes que los reconocen reconocen SÓLO porque una cita de 20 a 39 está entera dentro de la otra (`esElMismoPorLaCorta`, `regla-del-tramo.ts`). Mide cuánto decide el 20 |

  | `descartes.fallo_solo_huella` | Por ANÁLISIS, 0 o 1 (arquitecto, 07/12/2026): el marcado entero lanzó y se marcó sólo por la huella (`marcarSinTumbar`). Los cuatro de arriba son los de ese segundo intento |
  | `descartes.fallo_sin_marcar` | Por ANÁLISIS, 0 o 1: no se pudieron leer los descartes, o falló también el marcado por la huella, y el análisis se guarda y se enseña sin marcar. Entonces los cuatro de arriba no van |

  Ninguno lleva texto del cliente. Un hallazgo sin descartes de su par no cae en ninguno. Una lectura de los
  descartes que devuelve error de la base (no que lanza) sigue como hoy: se registra su código y se marca con cero
  descartes, sin contarse en `fallo_*`.
- **`memoria` — abierta el 07/12/2026 (la memoria del rápido, director: fases 1 y 2, sólo backend).** Qué pasó con
  las contradicciones de las pasadas anteriores del documento (`memoria-de-hallazgos.ts`, llamada en `/api/analyze-v2`
  después del pipeline y antes de marcar los descartes y de guardar). Sólo con documento (la bandeja y el modal de la
  bandeja): en la subida del chat, o con un duplicado, no corre y no van. Los cinco primeros se emiten siempre,
  también a cero.
  | Contador | Qué cuenta |
  |---|---|
  | `memoria.recordados` | Hallazgo de una pasada anterior que el juez no ha vuelto a encontrar y sigue: sus dos citas están en los dos textos de ahora |
  | `memoria.reencontrados` | Hallazgo recordado que el juez ha vuelto a encontrar (`esElMismo`, `regla-del-tramo.ts`: en los dos lados, el 40 % o, desde el 11/12, una cita de 20 a 39 entera dentro de la otra): se enseña el recordado tal cual |
  | `memoria.nuevos` | Contradicción de esta pasada que no es ninguna recordada |
  | `memoria.quitados_por_frase` | Recordado que se quita porque alguna de sus dos citas ya no está en su texto (la frase cambió). El contador que pidió el director (decisión 4) |
  | `memoria.quitados_sin_candidato` | Recordado que se quita porque su candidato no tiene texto hoy: borrado, sin `full_text` o fuera del corpus |
  | `memoria.fundidos_por_cita_corta` | (11/12/2026, opción C) Tarjetas DISTINTAS —citas exactas distintas, no apariciones en las 50 pasadas; recordadas o traídas por el juez en esta pasada— fundidas con otra que se queda, siendo la misma SÓLO porque una cita de 20 a 39 está entera dentro de la otra. NO es una casilla más: lo que cuenta no está en ninguno de los de arriba. Se emite siempre, también a cero |
  | `memoria.fallo` | Por ANÁLISIS, 0 o 1: la lectura o la decisión fallaron y el análisis salió sin memoria. Con 1 no van los seis de arriba |

  Ninguno lleva texto del cliente. ⚠️ Los dos `quitados_*` cuentan citas exactas distintas, no hallazgos: antes de la
  memoria, un mismo hallazgo guardado con varias citas puede contar más de una vez.

  **El identificador del hallazgo (13/12/2026, fase 1; `identidad-de-hallazgos.ts`).** Cada tarjeta de prosa que se
  enseña lleva `hallazgo: { id, alias, por: 'reglas' }`; `alias` son huellas (sha-256 de la cita exacta, 16
  hexadecimales). Los diez se emiten siempre que corre la memoria, también a cero; con `ids_fallo` = 1 sólo va ése.
  ⚠️ Desde el 14/12/2026, CON EL ÁRBITRO ENCENDIDO Y SIN FALLO NO VA NINGUNO: describirían la decisión de apagado, que
  no es la que se publica. Lo que se publica lo cuentan los `arbitro.*` (abajo).
  | Contador | Qué cuenta |
  |---|---|
  | `memoria.ids_nuevos` | Tarjeta que se enseña con un id que nace en esta pasada (la primera vez, todas) |
  | `memoria.ids_por_cita_exacta` | Tarjeta del juez cuya cita exacta ya es alias de un id: hereda sin comparar |
  | `memoria.ids_por_regla` | Tarjeta (recordada sin id, o del juez) colocada en un id que ya existía porque casa, por las reglas de la memoria (el 40 % o la cita corta), con LA TARJETA QUE ESE ID ENSEÑA (nunca sólo con una variante); si casa con dos, el de citas más largas, y los dos ids no se funden |
  | `memoria.ids_cambio_por_edicion` | Id cuya tarjeta enseñada ya no está en el texto y pasa a enseñar otra de sus variantes, con el mismo id |
  | `memoria.ids_alias_recortados` | Huellas quitadas por pasar de 64 (`TOPE_DE_ALIAS`, provisional): las que entraron antes, nunca la de la tarjeta enseñada |
  | `memoria.ids_en_el_tope` | Ids que llegaron al tope en esta pasada. No se pierde nada de lo que se enseña |
  | `memoria.ids_alias_en_dos` | Huellas que aparecen en dos ids (dos rápidos a la vez); manda el de la pasada más reciente |
  | `memoria.ids_lineas_de_mas` | Tarjetas de prosa que se enseñan CON identificador por encima de las que se enseñarían SIN él (dos ids conocidos que casan no se funden). La vigilancia de «no pueden salir más líneas que hoy» |
  | `memoria.ids_lineas_de_menos` | Lo contrario. Desde el 13/12 (11:30) nada se coloca por casar sólo con una variante, pero sigue pudiendo contar: dos tarjetas sin id que hoy saldrían cada una por su lado y casan las dos con la tarjeta ancha que enseña un id van a ese id. Vigilancia. ⚠️ Los dos `lineas_*` son la diferencia neta de la pasada: una de más y una de menos en la misma pasada dan 0 y 0 |
  | `memoria.ids_fallo` | Por ANÁLISIS, 0 o 1: el identificador lanzó y salió la decisión de antes, sin ids |
- **`arbitro` — abierta el 14/12/2026 (fase 2 del identificador, director; `contadores-del-arbitro.ts`).** El árbitro
  decide qué tarjetas de la puerta son el mismo error (`identidad-con-arbitro.ts`), sólo con `ANALYSIS_ARBITRO=1`. Sólo
  el rápido con documento, dentro de la memoria. `arbitro.encendido` (0 o 1) va siempre que corre la memoria. Apagado,
  sólo ése. Encendido, `arbitro.fallo` (0 o 1): con 1 salió lo de apagado, con sus contadores, y no va ninguno más; con 0
  van todos los de la tabla, también a cero, y los seis `memoria.*` de arriba describen la decisión del árbitro.
  | Contador | Qué cuenta |
  |---|---|
  | `arbitro.tarjetas_miradas` | Tarjetas que van a la puerta: la que enseña cada id conocido, las recordadas sin id y las del juez sin id (las de cita idéntica, una) |
  | `arbitro.grupos_de_la_puerta` | Grupos de la puerta de dos o más, por candidato |
  | `arbitro.grupos_preguntados` | Los que se preguntaron (tres llamadas cada uno): con algún par sin decidir, como mucho 4 |
  | `arbitro.grupos_sin_respuesta` | Preguntados en que alguna de las tres falló, se cortó o no se pudo leer: no se juntó nada nuevo y sus pares siguen sin decidir |
  | `arbitro.grupos_sin_lanzar_por_tope` | Con pares sin decidir y sin preguntar por el tope de 4: van a la pasada siguiente |
  | `arbitro.no_junta_por_descarte` | Pares con una tarjeta descartada y otra no (D2): ni se preguntan ni se juntan |
  | `arbitro.sin_descartes` | 0 o 1: no se pudieron saber los descartes y en esta pasada no se preguntó nada |
  | `arbitro.llamadas` | Llamadas al modelo hechas (tres por grupo preguntado) |
  | `arbitro.llamadas_fallidas` / `_por_tiempo` / `_ilegibles` | De ellas: las que lanzaron, las cortadas a los 8 s y las que no se pudieron leer |
  | `arbitro.ms` | Lo que tardó la etapa de las llamadas, en milisegundos |
  | `arbitro.ids_juntados` | Ids que dejan de enseñarse porque el árbitro (ahora o antes) los juntó con otro; pasan a `juntados` |
  | `arbitro.alias_por_arbitro` | Tarjetas sin id que el árbitro junta con un id conocido: pasan a ser alias suyos. Desde el 14/12, 19:50, sin las que juntó la variante (van en `juntadas_por_variante`) |
  | `arbitro.ids_nuevos` | Ids que nacen en esta pasada |
  | `arbitro.pares_iguales` / `_distintos` | Pares sin decidir de los grupos con respuesta, que quedan decididos así. Un par decidido no se vuelve a preguntar |
  | `arbitro.contra_lo_recordado` | Pares que el árbitro juntaba y no se juntaron porque estaba decidido distintos o es de D2 |
  | `arbitro.por_cita_exacta` / `alias_en_dos` / `cambio_por_edicion` | Lo mismo que los `memoria.ids_*` del mismo nombre, en la decisión del árbitro |
  | `arbitro.juntados_recortados` / `distintos_recortados` | Quitados por pasar de 16 juntados o de 64 distintos por id (los más antiguos) |
  | `arbitro.alias_recortados` / `en_el_tope` | Como los `memoria.ids_*` del mismo nombre (tope 64) |
  | `arbitro.lineas_de_mas` / `_de_menos` | Tarjetas de prosa que se enseñan encendido por encima o por debajo de las que se enseñarían apagado, en la misma pasada. Diferencia neta |
  | `arbitro.juntadas_por_variante` | **14/12, 19:50.** Uniones que hizo la regla de la variante (`variante-por-regla.ts`), por regla y sin preguntar: tarjetas con id y sin él. El juntado lleva `regla: 'variante'`, y apagar no lo deshace |
  | `arbitro.distintos_anulados` | Pares de dos ids con un «distintos» guardado que la variante deja en la misma línea (desde el 15/12, sólo si cada tarjeta de uno es variante de cada tarjeta del otro). Una vez juntados, ese «distintos» ya no cuenta, y la pasada siguiente da 0 |
  | `arbitro.variante_por_cadena` | Tarjetas que la variante pone en una línea sin ser variante directa de la que se enseña: entran por la cadena. **Desde el 15/12/2026 (a) es 0 por construcción** (no hay cadena: cada pieza es de variantes todas de todas); se queda como vigilante de esa propiedad, y un valor distinto de 0 es un defecto |
  | `arbitro.variante_ambigua` | **15/12/2026, a.** Tarjetas (con id o sin él) que son variante de dos que entre sí no se juntarían por la regla: no se juntan por la regla con ninguna y van a la puerta con el grupo, como antes de a′. Entre dos ids, «se juntarían» es por TODAS sus tarjetas (la que enseñan, sus juntados y sus absorbidas de la ventana) y sin D2. Es el caso del comité (director, 15/12, tarde) |
  | `arbitro.votos_0` … `_3` | De los pares preguntados en un grupo con las tres respuestas, cuántos salieron juntos en 0, 1, 2 y 3 de ellas. Se junta sólo con 3 |
  | `arbitro.absorbidas_recortadas` | **15/12/2026, e.** Absorbidas quitadas por pasar de 16 en una línea (las que entraron antes). Las absorbidas son las tarjetas sin id que se juntaron con un id, por la variante o por el árbitro, guardadas enteras en `hallazgo.absorbidas` (`absorbidas.ts`) |
  | `arbitro.absorbidas_mas_anchas` | **15/12/2026.** Absorbidas, de las que lleva cada línea al salir (las arrastradas y las de esta pasada), que CONTIENEN a la tarjeta que se enseña: en los dos lados, la cita de la que se enseña está dentro de la suya, y no son la misma en los dos. Es cuántas veces actuaría el paso 2 (la línea pasa a enseñar la larga, director, 15/12, tarde), que no está construido. Una absorbida cuyas citas ya no están en el texto no cuenta |

  Ninguno lleva texto del cliente ni ids. Se leen con `SQL_CHG_17`, que comprueba que lista los mismos que el código; las
  absorbidas, con su texto, con `SQL_CHG_18`.
- **`grupos` — abierta el 08/12/2026 (los grupos de prosa, fase 1, director: sólo el servidor, sin cambio visible).**
  Cómo se agruparon las contradicciones de prosa que se van a devolver (`grupos-de-hallazgos.ts`, llamada en
  `/api/analyze-v2` después de la memoria y antes del portero, del marcado y del guardado). Sólo el rápido, con o sin
  documento. Las filas de tabla no cuentan. Los dos primeros se emiten siempre, también a cero.
  | Contador | Qué cuenta |
  |---|---|
  | `grupos.sueltas_sin_comparar` | Tarjeta que va sola porque no se puede comparar: alguna de sus dos citas no está en el texto de ahora, mide menos de la cita mínima normalizada, o su candidato no tiene texto hoy |
  | `grupos.ids_heredados` | Grupo que conserva el id que su tarjeta más antigua traía de una pasada anterior |
  | `grupos.fallo` | Por ANÁLISIS, 0 o 1: la lectura de los candidatos o la decisión fallaron y cada tarjeta fue sola. Con 1 no van los dos de arriba |

  Ninguno lleva texto del cliente. Cuántas tarjetas, cuántos grupos y el mayor van sólo al registro (`[grupos]`): se
  deducen de lo guardado (el campo `grupo` de cada contradicción), así que no se duplican aquí.
- **El corte por `max_tokens` — 16/12/2026 (director, 10:25; arquitecto, 19:45 y 19:55; `contadores-del-corte.ts`).**
  Sólo con `ANALYSIS_CORTE_CON_CONTINUACION=1` (falla cerrado); entonces van todos, también a cero, en el rápido y en
  el exhaustivo. Apagado no va ninguno: el análisis sale como el de la etiqueta `rapido-estable-2026-12-16`.
  Los `averia.*` son averías (cláusula 2): la API terminó una respuesta por longitud. Los `juez.continuacion_*` son
  decisiones: qué se hizo tras un corte del juez (`continuacion-del-juez.ts`).
  **Un corte es un LÍMITE, no un fallo: SE COBRA** (director, 16/12, 22:29; arquitecto, 22:40). No entra en
  `stageFailures` (que devuelve los créditos) sino en `limitesDeLongitud` (`limite-de-longitud.ts`), que avisa y no
  devuelve. Sólo un fallo de verdad (la red, el modelo) va a `stageFailures`, como siempre.
  | Contador | Qué cuenta |
  |---|---|
  | `averia.respuesta_cortada_juez` / `_rerank` / `_verificador` / `_sintesis` / `_double_check` / `_estilo` | Respuestas de esa etapa terminadas por `max_tokens`, incluida la continuación del juez si también se corta. Fuera del juez, cada una usa su salida de reserva y va a `limitesDeLongitud` (se cobra) |
  | `averia.respuesta_cortada_otra` | Las de una etapa fuera de esas seis dentro del análisis. Debería ser 0. El árbitro corre fuera de esta cuenta: sus cortadas van en `arbitro.llamadas_ilegibles` |
  | `juez.continuacion_lanzada` | Continuaciones pedidas tras un corte del juez. Es `_completa` + `_cortada` + `_por_tiempo` + `_fallida` |
  | `juez.continuacion_completa` | Las que terminaron: lo de antes y lo de después, unidos |
  | `juez.continuacion_cortada` | Las que también se cortaron por `max_tokens`: límite, se cobra, con lo encontrado antes |
  | `juez.continuacion_por_tiempo` | Las que no terminaron antes de la hora límite: límite, se cobra, con lo encontrado antes |
  | `juez.continuacion_fallida` | Las que fallaron de verdad (la red, el modelo): incompleto y reembolso, con lo encontrado antes |
  | `juez.continuacion_sin_tiempo` | Cortes del juez en que quedaban menos de 20 s hasta la hora límite: no se lanzó; límite, se cobra, con lo encontrado |
  | `juez.continuacion_repetidas_quitadas` | Entradas de la continuación que ya estaban recogidas: contradicciones por `hashCitationPair`, solapamientos y exclusivos idénticos |

  Ninguno lleva texto del cliente ni ids.
- **La criba en sombra — 17/12/2026 (arquitecto, 11:20; `contadores-de-la-criba.ts`, `criba-en-sombra.ts`).**
  Sólo el rápido y sólo con `ANALYSIS_CRIBA_SOMBRA=1` (falla cerrado). Apagado no va ninguno ni el campo
  `analysis.criba`. Encendido van los cinco primeros, también a cero; si la criba no se pudo calcular o cerrar, va
  sólo `criba.fallo` y no hay campo. No deciden nada: nadie los lee en el análisis. Desde la v2 (arquitecto, 17/12,
  16:35; el campo con `version` 2) se añaden `criba.pasajes_recortados` y `criba.corpus_sin_contar`.
  | Contador | Qué cuenta |
  |---|---|
  | `criba.documentos_con_indicios` | Documentos con al menos un pasaje en alguna de las consultas de la pasada (la cola entera, no sólo los 100 guardados) |
  | `criba.con_indicios_no_comparados` | De ésos, los que no llegaron al juez en esta pasada |
  | `criba.al_juez_fuera_de_la_cola` | Documentos que llegaron al juez y no están en la cola. ESPERADO CERO: el juez sólo ve candidatos de la recuperación, y la cola sale de las mismas consultas |
  | `criba.pasajes_recortados` | v2. Documentos de la cola guardada que se quedan sin `pasajes` por el tope de pasajes de la pasada (`TOPE_DE_PASAJES_GUARDADOS`, 2.000): un documento entra entero o no entra, y lo guardado es siempre un principio de la cola |
  | `criba.corpus_sin_contar` | v2. Por ANÁLISIS, 1 si no se pudo contar el corpus de la organización; entonces `analysis.criba.documentosEnElCorpus` va null |
  | `criba.fallo` | Por ANÁLISIS, 1: la criba falló y el análisis salió sin ella. Con 1 no van los otros cinco |

  El tiempo de las consultas a Pinecone es una magnitud, no un recuento (cláusula 2): va en
  `analysis.criba.msBusqueda`. Ninguno lleva texto del cliente ni ids.

- **Las parejas comparadas — 17/12/2026 (arquitecto, 16:35, fase 1, commit 2b; `contadores-de-las-parejas.ts`,
  `comparaciones-de-parejas.ts`).** Sólo el rápido, sólo con la criba en sombra encendida y sólo si el juez corrió
  (las salidas tempranas no los llevan). Entonces van los cuatro, también a cero. Cuentan la PREPARACIÓN de las filas
  de `comparaciones_de_parejas` (supabase-comparaciones-de-parejas.sql), que hasta el 21/12 nadie leía; no deciden nada.
  **Desde el 18/12/2026 (arquitecto, 10:15, punto 4) la fila se escribe DESPUÉS de guardar el análisis**, atada a su id
  (una pareja sólo cuenta como comparada si su resultado quedó guardado). Lo escrito ya no cabe en `pipeline_counters`:
  salieron `parejas.escritas` y `parejas.fallo_al_escribir`. Un fallo de escritura deja un código en el registro
  (`PAREJAS_SIN_ANALISIS_GUARDADO`, `PAREJAS_FALLO_AL_ESCRIBIR`) y se ve con SQL: un análisis cuyo
  `parejas.preparadas` es mayor que sus filas en la tabla.
  | Contador | Qué cuenta |
  |---|---|
  | `parejas.preparadas` | Filas preparadas para `comparaciones_de_parejas` en esta pasada, una por pareja juzgada. Se escriben tras guardar el análisis; las filas de la tabla con su `analysis_result_id` tienen que ser éstas |
  | `parejas.sin_huella_del_prompt` | Parejas que no se preparan porque su lectura no trae modelo o huella del prompt. ESPERADO CERO: el juez los pone antes de llamar al modelo |
  | `parejas.candidatos_sin_huella` | Filas con `candidato_hash` null: el candidato es anterior a `content_hash`, o la lectura de las huellas falló |
  | `parejas.fallo_al_preparar` | Por ANÁLISIS, 1 si la preparación lanzó: ninguna fila, y el análisis salió igual |
  Desde el 21/12/2026 (commit 3b) la tabla tiene lector: la cola, sólo con su interruptor (abajo).

- **La cola — 21/12/2026 (arquitecto, 09:20, punto 4; commit 3b; `contadores-de-la-cola.ts`, `cola-de-parejas.ts`).**
  Sólo el rápido y sólo con `ANALYSIS_COLA=1`. Con la criba calculada y `ANALYSIS_PAREJA_ENTERA=1`, la cola
  SUSTITUYE al rerank (cuyos contadores quedan ausentes: no corrió) y van los ocho, también a cero, en la salida con
  juez y en la salida sin tanda (todo comparado); con 3c, también los siete de lo traído. Sin esos dos requisitos corre el rerank de siempre y sólo va
  `cola.sin_requisitos`. Apagada, ninguno. El N de M que verá el usuario va en `analysis.cola`.
  | Contador | Qué cuenta |
  |---|---|
  | `cola.en_la_tanda` | Documentos que la cola mandó al juez en esta pasada: como mucho `TAMANO_DE_LA_TANDA` (5) |
  | `cola.fallidas_en_la_tanda` | De ésos, los que el juez no llegó a leer (fallidos o sin lectura): siguen pendientes |
  | `cola.comparadas_antes` | Documentos de la cola ya comparados con este mismo texto y este mismo juez (modelo y plantilla), en el régimen de la pareja entera, en su versión de hoy |
  | `cola.leidas_en_parte` | De las comparadas (antes y ahora), las de estado `cortada`: cuentan como comparadas |
  | `cola.pendientes` | Con indicios y sin comparar al cerrar la pasada (M − N) |
  | `cola.sin_candidato` | Con indicios, sin comparar y sin candidato de la recuperación: no se pueden comparar. ESPERADO CERO (la cola sale de los mismos matches que los candidatos); si no lo es, además la línea `COLA_SIN_CANDIDATO` del registro, con X y M |
  | `cola.fallo_al_leer` | Por ANÁLISIS, 1 si falló la lectura de lo comparado o de las versiones: nada contó como comparado y se comparó la primera tanda otra vez |
  | `cola.sin_requisitos` | Por ANÁLISIS, 1 si la cola estaba encendida sin la criba calculada o sin la pareja entera: corrió el rerank |

  **Lo traído — 21/12/2026 (commit 3c; `lo-ya-comparado.ts`).** Con la cola decidida van los siete, también a cero.
  De cada pareja ya comparada se lee el análisis guardado de su fila de `comparaciones_de_parejas`, y de él lo que lleva
  el id de ese candidato. Lo que la memoria sabe recordar va a la memoria (una identidad: la memoria decide si es la
  misma tarjeta que una suya); lo demás se añade detrás de lo de esta pasada.
  | Contador | Qué cuenta |
  |---|---|
  | `cola.traidas_a_la_memoria` | Contradicciones recordables (`esRecordable`) traídas y entregadas a la memoria como pasadas de más. Las que salen son las que decide la memoria (`memoria.*`) |
  | `cola.traidas_a_la_vista` | Contradicciones traídas que la memoria no guarda (filas de tabla, «posibles»), añadidas tal cual |
  | `cola.traidos_solapamientos` | Solapamientos traídos |
  | `cola.traidas_menores` | Inconsistencias menores traídas. En el rápido de hoy, ESPERADO CERO (sólo las produce el exhaustivo) |
  | `cola.traidos_grupos_de_tablas` | Grupos de tablas (`tableDiffs`) traídos |
  | `cola.traidas_sin_analisis` | Parejas comparadas cuyo análisis guardado no volvió en la lectura: no se trae nada de ellas. ESPERADO CERO (la fila se borra con el análisis) |
  | `cola.fallo_al_traer` | Por ANÁLISIS, 1 si falló la lectura de los análisis guardados: lo ya comparado no sale en esta pasada |

  **La puerta — 22/12/2026 (commit 4a; `puerta-de-la-cola.ts`).** Con documentos con indicios sin comparar (N < M), nada
  se activa ni se añade solo. Los emite la ruta del rápido, no el pipeline: con `analysis.cola` van los dos, también a
  cero; sin ella, ninguno. Por ANÁLISIS, 0 o 1, y cuentan sólo cuando lo frenó la cola Y NADA MÁS: con hallazgos, la
  puerta de siempre ya frenaba, y no se cuenta.
  | Contador | Qué cuenta |
  |---|---|
  | `cola.no_activa_por_pendientes` | Versión en espera (bandeja, `document_staged`) sin problemas de corpus que el portero no activa porque quedan pendientes |
  | `cola.no_anade_por_pendientes` | Análisis sin documento (la subida del chat) sin ningún problema que sale con `limpio: false` porque quedan pendientes. Cuenta lo que decide el servidor, no lo que hace la pantalla: también una pasada nueva desde la ventana de mejora, que no añade sola |

  **La versión en espera cambió durante el análisis — 23/12/2026 (arquitecto, 09:20, punto 3; `lib/documents/version-analizada.ts`).**
  Con cola o sin ella. Lo emite la ruta del rápido, por ANÁLISIS, 0 o 1, siempre que hay versión en espera; sin ella, no va.
  | Contador | Qué cuenta |
  |---|---|
  | `portero.version_cambiada` | Análisis de una versión en espera que, al cerrar, ya no es la que espera (Drive trajo otra): no se activa, y el análisis no se ata a la nueva. Entonces `cola.no_activa_por_pendientes` va a 0 |

  Si llega entre guardar el análisis y activar, el contador ya está guardado a 0: no se activa igual, y queda la línea
  `VERSION_CAMBIADA_AL_ACTIVAR` del registro, con la organización y el id del documento.

  **De qué versión son los trozos — 23/12/2026 (arquitecto, 19:26, punto 3; `lib/analysis/trozos-del-revisado.ts`).** Con
  cola o sin ella. Los emite la ruta del rápido, por ANÁLISIS, siempre que hay versión en espera: uno a 1 y el otro a 0.
  Sin ella, ninguno. Un análisis con `portero.version_cambiada` y sin éstos es ANTERIOR al arreglo: leyó el texto viejo.
  | Contador | Qué cuenta |
  |---|---|
  | `trozos.de_la_version_en_espera` | La búsqueda y el juez leyeron los trozos rehechos de los segmentos de esa versión, comprobados contra el texto recibido |
  | `trozos.del_texto_recibido` | No había segmentos, no se pudieron leer o no daban ese texto: se troceó el texto recibido, sin celdas de tablas. ESPERADO CERO |

  **«Seguir comparando» con otro texto — 23/12/2026 (commit 4c-1; `seguir-comparando.ts`).** Se rechaza antes de cobrar,
  así que no hay análisis que lleve contadores: NO está en el catálogo ni en `pipeline_counters`. Es una fila de
  `usage_logs` con `success = false` (no gasta cuota), 0 créditos y sin nombre de fichero. Se cuentan las filas.
  | `usage_logs.error_message` | Qué cuenta |
  |---|---|
  | `cola.seguir_texto_cambiado` | Peticiones de «Seguir comparando» con un texto en la petición cuya huella no es la del último análisis, o sin huella: 409, sin cobro |

- **La búsqueda honda — 22/12/2026 (arquitecto, 12:05 y 13:00, punto 2; `busqueda-honda.ts`).** Sólo el rápido, y sólo
  con `ANALYSIS_BUSQUEDA_HONDA` a «50» o «100» (cualquier otro valor, o ninguno, la deja apagada). **No añade contador:**
  no es un camino que se toma o no, es un parámetro, y se lee en `analysis.termometro`, que va siempre:
  | Campo | Qué dice |
  |---|---|
  | `termometro.topK` | Lo que pidió cada consulta: 25 apagada, 50 o 100 encendida. También `criba.topK`, con la criba en sombra |
  | `termometro.ms_busqueda` | Desde el 22/12/2026: lo que tardaron las consultas a Pinecone, todas, en ms. Es una magnitud (cláusula 2). Ausente en los análisis anteriores |
  | `termometro.denominadores.propios_excluidos` | **CAMBIA DE SENTIDO con la búsqueda honda.** Apagada, los trozos del propio documento que la criba tira después de la consulta. Encendida y con documento excluido, el propio va fuera EN LA CONSULTA (`$ne`) y este número es ESPERADO CERO: si sale mayor que 0, el filtro no se aplicó. En la subida del chat (sin documento excluido) no cambia nada |

### 2 — Solo recuentos de decisión.

Un contador dice **cuántas veces se tomó un camino**. No dice qué se encontró
(eso es el resultado, y va en el hallazgo) ni que algo se rompió (eso es una
avería). **Las averías llevan su propio namespace** y no se mezclan con las
decisiones: un fallo de etapa contado junto a un descarte legítimo hace que la
suma no signifique nada, y esa suma es justo lo que alguien mirará dentro de
tres meses.

### 3 — Se leen por nombre, nunca por posición ni orden.

El orden de las claves de un jsonb no está garantizado —lo mismo que ya obligó a
`getOrderedColumns` (F-51)— y el conjunto de contadores crece. Ningún consumidor
puede depender de que un contador esté, de que esté en un sitio, ni de cuántos
hay.

### 4 — LA FUSIÓN SOLO TRANSPORTA LO DECLARADO.

Ésta es la que responde al diagnóstico de §1, y es la que faltaba.

> **Hoy lo predeterminado es «todo viaja». El contrato lo invierte: nada viaja
> si no se declaró.**

Existe **un catálogo único de nombres declarados**. La fusión entre etapas
transporta lo que está en el catálogo y **descarta —con aviso en el log— lo que
no**. Un contador nuevo se añade al catálogo primero y se emite después; al
revés no llega arriba, y esa es la garantía.

Y el prefijo de la cláusula 1 deja de ser convención: con **tipos de plantilla**
(`` `diff.clave.${string}` | `verificador.${string}` | … ``) un nombre sin
apellido **no compila**. Refuerza la cláusula 1 gratis, en tiempo de
compilación, que es donde una convención deja de depender de que alguien se
acuerde.

### 5 — LA CLAVE NUNCA LLEVA DATOS DEL CLIENTE.

El vocabulario de nombres es **cerrado y conocido, fijado en el código**. Lo
variable va en el VALOR, o se agrupa en cubos. Dos motivos, los dos concretos:

1. Un espacio de claves ilimitado hace el campo **inagregable entre
   organizaciones** — que es exactamente para lo que existe. «¿Cuántas veces
   actuó esta pieza en cincuenta clientes?» no se puede responder si cada
   cliente inventa sus propias claves.
2. Mete **contenido del cliente en telemetría**, algo que este proyecto ya
   vigila: `lib/agent/tools/usage-stats.ts:14` dice literalmente «Campos de
   analysis_results — sin texto de usuario».

**LA REGLA, EN UNA FRASE, para que no vuelva a dudarse:**

> **Las CLAVES de un contador son vocabulario cerrado del sistema. Los
> IDENTIFICADORES DE DATOS —nombres de columna, de documento, valores de
> celda— derivan del contenido del cliente y viven en el VALOR.**

Cuando dudes de dónde va algo, la pregunta es: *¿puedo sumar esto entre
cincuenta clientes sin conocer sus documentos?* Si la respuesta es no, es un
identificador de datos y su casa es el resultado del análisis, no
`pipeline_counters`.

**SU VÍCTIMA, DECLARADA Y RESUELTA:** `porColumna: Record<string, number>` de
`TableDiffCounts` (`lib/analysis/table-diff.ts`, commit `beaf075f`) incumplía
esta cláusula. Estaba indexado por **nombre de columna**, o sea por contenido
del documento del cliente.

**Resuelto en F-83 (28/08/2026)**, y el arreglo fue de **DOMICILIO, no de
formato**: el dato no se pierde ni cambia de forma, cambia de sitio. `porColumna`
sale de `counts` y pasa al nivel superior de `TableDiffResult` —el resultado de
ESE análisis, que es donde el contrato siempre dijo que va lo variable— y en
`pipeline_counters` queda lo agregable con vocabulario cerrado:
`diff.clasificacion.identicas`, `.discrepantes`, `.columnas_afectadas` (el
NÚMERO, no los nombres), `.solo_en_a` y `.solo_en_b`.

Nótese que `solo_en_a`/`solo_en_b` son **posicionales** —a es el documento
analizado, b el candidato— y no llevan el nombre ni el id de ningún documento:
la identidad de cada lado va en el valor del hallazgo. Es la misma regla
aplicada a un sitio donde apetecía saltársela.

**LA CORRECCIÓN DE UN DATO, para que el registro no mienta**: mientras estuvo
abierta, esta víctima se describió como si `porColumna` ya estuviera dentro de
`pipeline_counters`. No lo estaba: vivía en `TableDiffCounts`, una estructura de
la fase 2 que **no se persiste en ninguna parte** (ver B.110) y que nunca llegó
al catálogo. El incumplimiento era real pero **futuro** — se habría consumado el
día que la fase 3 conectara el diff, y se sanea antes de que eso ocurra, que es
lo que la nota original pedía.

---

## 2-bis. UNA CLASE APARTE: LOS CONTADORES CENTINELA (F-91)

*Añadida el 30/08/2026, cuando F-91 P2 le puso nombre a algo que el proyecto ya
tenía sin nombrar. **Con una corrección nuestra a su lista**, abajo.*

> **Un contador centinela vigila un INVARIANTE DECLARADO. Su valor esperado es
> cero, no porque se haya observado cero, sino porque hay una afirmación escrita
> que su movimiento REFUTARÍA. Leerlo a cero es leerlo funcionando; que se mueva
> es la noticia.**

**El invariante es lo que define la clase, NO el cero observado.** Es la
distinción que hay que tener clara antes de usar la palabra, y se ganó
corrigiendo la lista de F-91 (ver abajo): un contador puede llevar meses a cero
sin ser centinela — está a cero porque todavía no ha pasado, no porque no pueda
pasar. Confundir las dos cosas convierte «no lo hemos visto» en «no ocurre», que
es exactamente el error que este proyecto lleva un mes persiguiendo.

**Por qué la clase necesita estar escrita y no basta un comentario.** El cero de
un contador normal y el cero de un centinela **se escriben igual y significan lo
contrario**: en el primero dice «este camino no se recorre» —candidato a
retirar—; en el segundo dice «el supuesto aguanta», que es justo lo que se quería
saber. Sin la clase declarada, el segundo se lee como el primero y alguien lo
borra por código muerto. **Borrar un centinela es quitar la alarma, no limpiar el
panel.**

Y responde con el signo corregido a una duda que se planteó al revés: se preguntó
si una rama que casi nunca se activa merece contador propio. Sí — **un contador
que casi siempre vale cero no es un contador que falla: es un invariante
vigilado.**

### Los dos fundacionales

| Contador | Tipo | El invariante que vigila | Dónde vive hoy |
|---|---|---|---|
| `verificador.confirmados_por_estructura` | **CENTINELA PURO** — moverse **es** un bug | Desde F-91 P3 el juez no tiene NINGÚN camino al sello `'estructura'`: es exclusivo del diff. Si se mueve, alguien está firmando sin derecho | Catálogo (`lib/analysis/counters.ts`) |
| `r2.sin_ancla` | **CASI-CENTINELA** — puede moverse legítimamente, poco | Dos filas sin un solo valor compartido no exhiben identidad, y se descartan sin gastar modelo. Que ocurra es raro, no imposible | `DiscardedFindings` (`lib/analysis/pipeline.ts`) |

**La distinción puro/casi no es decorativa.** Un centinela puro que se mueve es un
fallo del sistema y se investiga. Un casi-centinela que se mueve es un caso raro
que ocurrió, y se anota. Confundirlos produce las dos averías simétricas:
perseguir un fantasma, o no perseguir nada.

### ⚠️ EL QUE NO ES: `narracionEnCita`, y por eso la clase se entiende

F-91 propuso **tres** fundacionales, y el tercero era `narracionEnCita` — «cero
descartes en 351 filas, en observación desde entonces». **Las dos mitades son
ciertas y la conclusión no.**

- La observación existe: `Bitacora_Sesiones.txt:4646`, verificada. Pero lo que
  dice es **una pregunta abierta**, no un invariante: *«sin dato nuevo todavía
  sobre si el patrón está muerto o llega en una forma que los tres regex no
  reconocen»*. Nadie afirmó nunca que el juez no narrara. **B.107 afirma lo
  contrario**, y es su pendiente.
- Y la pregunta **se contestó el 30/08**: en las dos pasadas rápidas de OPE-11 el
  juez escribió «No aparece EST-03 en el documento nuevo» donde iba una cita, el
  patrón lo cazó y **el contador se movió** — primera aparición de B.107 fuera
  del laboratorio (`claude/Tandas_Harness.md`, 30/08).

F-91 no podía saberlo: esa medición es del día anterior a la consulta y la
consulta no se la llevaba. **Lo que se corrige no es su criterio —la clase es
buena— sino un miembro de su lista.**

Y de paso deja el mejor ejemplo posible de la frontera: `narracionEnCita` estuvo
351 filas a cero **y nunca fue un centinela**, porque su cero era provisional. Un
contador en observación mide una pregunta; un centinela custodia una respuesta.

### La regla

**Un centinela NO se retira por estar a cero, nunca.** Se retira el día que
desaparece el invariante que vigila, y ese día se retiran los dos juntos. Y quien
lea la columna de contadores tiene que poder distinguir un cero de otro: por eso
la lista de arriba vive **aquí** y no solo en un comentario del código.

### ⚠️ EL HUECO: este contrato solo gobierna a UNO de los dos

F-91 dio por hecho que la clase «se resuelve donde se resuelven estas cosas: en el
contrato de contadores». **La cláusula 4 solo obliga a lo que pasa por
`COUNTER_CATALOGUE`**, y de los dos fundacionales solo
`verificador.confirmados_por_estructura` está ahí.

`r2.sin_ancla` vive en `DiscardedFindings`, la bolsa de cadena libre que este
mismo fichero señala en §1 como lo que NO hay que repetir —`bumpCount(counts,
key: string)`, «ahí estuvo el agujero»—. Para él, **esta sección es DESCRIPCIÓN,
no garantía**: nada impide hoy renombrarlo, duplicarlo o perderlo en una fusión
ciega. Un centinela sin garantía de transporte es un centinela que puede
desaparecer sin que nadie se entere — que es precisamente lo que no queremos de
un centinela.

**No se arregla aquí**, y por una razón concreta: el vocabulario entero de la
cascada (`descartado.*`, `a_juicio.*`) vive en esa bolsa, así que mover un solo
nombre al catálogo dejaría la cascada contando en dos sitios distintos — peor que
contar mal en uno. Es exactamente el territorio de **B.110**, y allí queda
anotado.

---

## 2-ter. EL MOTIVO LITERAL: un descarte dice EL PREDICADO QUE SE VERIFICÓ (F-92 P2)

*Añadida el 31/08/2026. Nace de encontrar en producción un motivo de descarte
que era falso — y de que nadie lo hubiera notado en dos días, porque los
motivos de descarte no los lee nadie.*

> **El motivo de un descarte es el predicado que se comprobó, literal. Ninguna
> cadena de log afirma más de lo que el código verificó.**

Es la regla del sello —`'estructura'` significa exactamente lo verificado
(F-89 P1)— aplicada a los logs. Y responde a algo que el proyecto ya tenía como
doctrina hacia fuera y no hacia dentro: **«lo mostrado es real» vale también
para lo que TIRAMOS.** Un motivo de descarte que no es verdad es una mentira
interna, y las internas son peores **porque nadie las revisa**.

### El caso que la funda

`descartado.cubierto_por_diff` escribía:

    el diff ya comparó esas dos tablas celda a celda

Y era falso para toda columna que existiera en un solo documento: **el diff
compara la intersección de nombres menos la clave, y no mira las demás nunca**.
En RRHH-06/OPE-02 eso son **dieciocho columnas de veinte** sobre las que el
mensaje mentía. Ver B.128 y F-92.

**Cómo se arregla, y es la forma general**: no se acota la frase — se hace que
el predicado del código coincida con lo que la frase dice. La supresión pasó a
comprobar la tripleta entera (par emitido ∧ filas emparejadas ∧ columnas ⊆
comparadas), y entonces el motivo **vuelve a ser verdad por construcción**.

Cuando eso no sea posible, la salida es la contraria: **cambiar la frase hasta
que diga solo lo comprobado**, aunque quede fea. Un motivo feo y cierto es
mejor que uno elegante y falso.

### Qué comprobar al escribir un descarte nuevo

Leer la cadena del log **como si fuera una afirmación bajo juramento** y
preguntarse qué condición del código la respalda. Si hay alguna palabra que el
`if` no comprueba —«ya», «todas», «celda a celda»—, sobra o falta código.

---

## 2-quater. LA CLÁUSULA ESPEJO: una pregunta sobre una DECISIÓN no se contesta con una MAGNITUD (B.281, 29/09/2026)

**La cláusula 2 dice que en los contadores sólo van recuentos de decisión. Ésta
dice lo simétrico: una pregunta sobre una decisión —¿se tomó este camino?— no se
contesta con una magnitud.** Una magnitud puede moverse por causas que no son la
decisión, y entonces responde que sí cuando fue que no, o al revés.

**EL CASO.** Para guardar con cada análisis si el presupuesto cortó algo del
candidato (B.281), el arquitecto pidió exactamente eso: una magnitud,
`recuperados`, para contestar «¿cortó la tijera?» con `mostrados < recuperados`.
**Code lo paró antes de escribirlo**, al leer `assembleTable`
(`lib/analysis/retrieval.ts`). Encontró dos casos en los que los caracteres dicen
lo contrario de lo que pasó:

1. **La tabla que cabe entera muestra MÁS de lo recuperado** (`:941-950`, nivel
   1). Entran TODAS sus filas, también las que Pinecone no devolvió:
   `mostrados > recuperados`, y no se cortó nada.
2. **El colapso de filas idénticas muestra MENOS sin perder nada** (`:981-987`,
   nivel 2). Las idénticas se sustituyen por una línea de contexto, y F-74 decidió
   que están «representadas, no perdidas» (`:1008-1011`):
   `mostrados < recuperados`, y tampoco se cortó nada.

Tomar la tabla entera como `recuperados` arregla el primero y rompe el segundo dos
veces: contaría como corte la compresión del colapso, y las filas que F-74 decidió
que «no llegaron a competir».

**LA FORMA QUE QUEDÓ.** Cada pregunta con su tipo de dato (`RepartoDelCandidato`,
`lib/analysis/types.ts`):
- «¿Cuánto NO vio el juez?» es una magnitud: `caracteres − mostrados`.
- «¿Cortó la tijera?» es la decisión: `dejoFuera`. Sale de las mismas cifras que
  ya decidían el aviso de alcance, no de restar caracteres.

### Qué comprobar al escribir un campo nuevo

Enunciar la pregunta que contesta y decir si es sobre una CANTIDAD o sobre un
CAMINO TOMADO. Si es un camino, buscar la cifra que lo cuenta donde se decide. No
se deduce de dos magnitudes, aunque «casi siempre» coincidan: el caso en que no
coinciden es justo el que la pregunta existe para pillar.

---

## 2-quinquies. Una DECISIÓN que no se puede tomar no se contesta con un valor por defecto: se contesta con «no consta» (29/09/2026)

> **Una DECISIÓN que no se puede tomar no se contesta con un valor por defecto, se
> contesta con «no consta». Si una función puede no poder contestar, el no-poder va
> en el tipo, no en el comentario.**

Es la regla de la casa sobre los fallos —si una función puede fallar, el fallo va en
el tipo de retorno— aplicada a las decisiones. Un `false` o un `0` ya significan
algo: que se miró y no había. Usarlos para «no se pudo mirar» hace que las dos cosas
se lean igual aguas abajo.

**LOS DOS CASOS QUE LA PRODUJERON**, los dos por lo mismo: un candidato sin trozos
(indexado antes de F-20, o sin trozos por otra causa, B.190).
1. **B.281, la estación del retrieval.** `RepartoDelCandidato.caracteres` es
   `number | null` (`lib/analysis/types.ts:543`), y `repartoDelCandidato` escribe
   `null` sin trozos (`lib/analysis/retrieval.ts:216`). Un 0 se leería como
   «candidato vacío».
2. **B.295, la estación del juez.** `LecturaDeLaPareja.candidato.dejoFuera` es
   `boolean | null` (`lib/analysis/types.ts:510`), y `ladoCandidatoPorRelevancia`
   escribe `null` sin trozos (`lib/analysis/judge.ts:1189`). Un `false` afirmaría
   que el juez leyó el candidato entero, y eso no consta.

El primero fue un juicio de Code. El segundo lo repitió, y con dos casos deja de ser
juicio y pasa a ser regla (arquitecto, 29/09/2026).

**Y DONDE NO APLICA, dicho para que nadie lo «arregle»:** `analizado.caracteres` de
la misma lectura es `number`, no `number | null`, porque el analizado NUNCA llega al
juez sin un texto conocido. Los tres caminos que llaman al pipeline exigen texto
antes:
- `app/api/analyze-v2/route.ts:381`: rechaza un texto de menos de 50 caracteres;
- `app/api/admin/examen/analizar.ts:67`: falla cerrado sin `full_text` utilizable;
- el worker lee `document_text`, que es `NOT NULL` (`supabase-setup.sql:374`) y lo
  escribe `analyze-v2` después de esa misma guarda (`route.ts:537`).

Sin trozos, el analizado se lee en texto plano (`judge.ts`, `buildAnalyzedDocumentText`
o su respaldo), pero su tamaño sigue siendo conocido. Lo que no hay entonces es una
FUENTE COMÚN con el candidato, y eso lo dice el régimen `sin_fuente_comun`, no un
`null`.

---

## 3. LO QUE SE DESCARTÓ, dicho para que no se vuelva a proponer

**Retención y versionado del esquema de contadores.** Es lo primero que apetece
añadir a un contrato así, y es **humo hasta que haya algo que lea los
contadores**. Versionar un formato que ningún consumidor interpreta es ceremonia:
se añade el día que exista el primer lector y su versión signifique algo para
él. Anotado aquí como descartado, no como olvidado.
