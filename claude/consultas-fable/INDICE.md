# Archivo de consultas a Fable

*Creado el 28/08/2026 (F-85). Un fichero por consulta, texto íntegro, cabecera
de estado mutable y cuerpo intocable.*

⚠️ **UNA SOLA SERIE (23/10/2026, arquitecto)**: los números F-NNN los comparten las consultas a Fable y nuestras
tandas de medida. Este índice lista TODOS, y cada fila dice si es una consulta con sus dos mitades o una medida
nuestra (como F-128), para que nadie busque un fichero que nunca existió. No se renumera nada hacia atrás.

### ⚠️ DE DÓNDE SALE EL CUERPO — la regla de la fuente (21/09/2026)

**El material para archivar —consultas y respuestas de Fable— llega SIEMPRE como
TEXTO PEGADO en el encargo, no como ficheros.** Ésa es la fuente válida: se copia
literal, sin tocar una palabra, y la cabecera lo declara con la fórmula
`Fuente: texto pegado por el director en el encargo del <fecha>`.

⚠️ **POR QUÉ SE DECLARA Y NO SE DA POR SUPUESTO**: un cuerpo transcrito no es lo
mismo que un fichero entregado, y la diferencia importa el día que alguien
quiera auditar una cita. El 21/09 se intentó tres veces archivar desde
`F-111_cuerpo.md`, `F-113_cuerpo.md` y `F-114_cuerpo.md`: los tres encargos los
daban por adjuntos y **ninguno existió nunca en el repositorio** (comprobado con
`find` y `git status`). La regla nace de ahí — la fuente real era el texto del
mensaje, y ahora se dice.

---

## ⚠️ ANTES DE NADA: ESTO REGISTRA LO QUE FABLE DIJO, NO LO QUE ES VERDAD

**La autoridad final es la medición.** Este archivo es jurisprudencia, no ley: el
caso concreto, la evidencia y la exposición de motivos. Quien quiera saber **QUÉ
es ley** lee `claude/Protocolo_Harness_Tasas.md`; quien quiera saber **POR QUÉ**,
sigue la referencia hasta aquí.

**Contiene errores conservados a propósito, y con su firma**, porque el
razonamiento previo al dato es parte del registro y borrarlo dejaría la
conclusión sin su historia. Dos que ya se conocen:

- **F-73 fue tumbada por una medición.**
- **El corte de commits de F-82 quedó superado por F-84.**

Un documento de este archivo **no se puede pudrir**: afirma «esto se dijo el día
tal», y eso sigue siendo cierto para siempre. Lo que sí puede pudrirse es su
LECTURA, si alguien lo toma por presente — para eso está la cabecera de estado
de cada fichero.

### LO QUE FABLE DA POR EXISTENTE — un patrón, no tres accidentes

**OCHO veces ha dado por construida una pieza que no estaba**, y las siete primeras con la
misma forma: una subordinada de paso —«que ya existe», «que ya viaja»— sobre
algo que el repositorio no tenía. No son errores de criterio: las tres
decisiones eran correctas y se implementaron enteras. Lo que era falso es que
fueran gratis.

| Consulta | Lo que dio por existente | Qué había en realidad |
|---|---|---|
| **F-84 P3** | «el orden canónico **que ya existe** — por id, no por rol» (F-84.md:169) | No existía. Hubo que escribir `ordenCanonico` en `huella-hallazgo.ts` |
| **F-83 P2 / F-84 P1** | «**la** pareja de tablas», en singular — un emparejador entre documentos | No existía. La fase 1 recibía dos tablas ya elegidas y nadie las elegía. Lo destapó F-88 y lo escribió su paso 1 |
| **F-88 P2** | «es un `if` sobre un campo **que ya viaja**» | No viajaba. Ni la discrepancia ni `Problem` decían de qué materia es un hallazgo; hubo que crear `origen` |
| **F-88 P2** (2.º) | «las coordenadas que el payload debe llevar son **exactamente las que la fila ya tiene**» | No las tiene. La clave de fila (`keyValues`) muere dentro de `diff-emision.ts` y nunca llega al cliente; el `tableId` tampoco. **ENCONTRADO APLICANDO LA REGLA**, no tropezando |
| **F-92 P1** | «Universo de `columnas(h)`: las que el hallazgo declara — **el campo `columns` de F-70**» | Ese campo no existe donde corre la supresión. Hay DOS listas, de F-55 (`newColumns`/`existingColumns`), una por lado y con TRES estados. **ENCONTRADO TRADUCIENDO**, antes de escribir una línea — la regla de F-92 P4 cazando algo por primera vez |
| **F-93 P1** ⚠️ **la más cara** | «EST-02 contra EST-03 tiene claves distintas → `descartado.emparejamiento_invalido`, fuera, **sin que la supresión intervenga**» | No era cierto en nuestro código: la guarda de identidad **solo miraba los pares de la 3ª puerta**, y sobre pares emitidos no se verificaba identidad ninguna — la supresión conflaba `pareja` y `no_pareja` y se llevaba las dos. Su contador llevaba a cero desde que se creó |
| **F-106 P3** ⚠️ **la que se cazó AL ARCHIVARLA** | «el negativo de la guarda de estructura **ya existe como caso ejercido** — F-103 instaló el centinela `diff.ceguera_estructural` y la guarda “chunks tabulares + cero tablas vistas = incompleto visible”, **con sus tests**» | No existe. F-103 lo **PROPUSO** (`F-103.md:194`); lo implementado fue la pieza 2, las siete claves `diff.vision.*` (`counters.ts:112-118`). `ceguera_estructural` no existe en ninguna línea EJECUTABLE: no es clave del catálogo (`counters.ts` lleva las siete `diff.vision.*`), y sus apariciones en `.ts` son comentarios que declaran su inexistencia |
| **F-108 P4** ⚠️ **la PRIMERA COMPARTIDA: la frase la puso la consulta** | «el registro guarda **contra qué se comparó** cada análisis» — y sobre esa premisa colgaba su predicción del paso cero | No lo guarda. `analysis_results.involved_documents` se construye de los HALLAZGOS (`persist-analysis.ts:87-93`): un documento comparado que no produjo nada **no aparece**. Es una cota inferior de los seleccionados. ⚠️ **Y LA FRASE LA EMITIÓ LA CONSULTA PRIMERO**: no es Fable inventando una pieza, es Fable **no cuestionando un indicativo sobre el repositorio que le llegó en el encargo**. La cadena funcionó como `CLAUDE.md` la describe — arquitecto sin repo emite indicativo, modelo sin repo lo devuelve con más autoridad, la medición lo tumba. **Mitad suya, mitad nuestra** |

**LA SEXTA MERECE PÁRRAFO PROPIO, porque no era una pieza que faltara: era un
ARGUMENTO apoyado en una pieza que no existía.** Nuestro aviso decía que la
lectura C reabría B.124; Fable lo desmontó explicando que una fila mal
emparejada muere antes, en identidad. **El argumento es correcto en su diseño y
falso en nuestra implementación.**

Y el precio de no haberlo comprobado estaba escrito: al reordenar, EST-02/EST-03
deja de suprimirse —no son pareja—, cae a R2, sale `confirm` con su ancla, y el
punto 4 lo degrada a la llamada corta. **B.124 vivo otra vez, por la puerta que
abría la corrección que veníamos a hacer.** Se cazó traduciendo el predicado
antes de escribir el commit; de no haberlo hecho, habría entrado con la suite
en verde, porque el caso que lo vigilaba asertaba el contador VIEJO.

**La lección que separa esta de las cinco anteriores**: en aquéllas faltaba una
pieza y el coste era trabajo imprevisto. Aquí lo que fallaba era **la premisa de
un razonamiento que ya habíamos aceptado**, y el coste habría sido una
regresión silenciosa del fallo más grave del proyecto. **Cuando una respuesta
desmonte un aviso nuestro, la pieza en la que se apoya para desmontarlo es
justo la que hay que verificar.**

**Por qué pasa, y por qué importa poco y mucho a la vez.** Fable razona sobre la
descripción que le damos, y una descripción correcta a nivel de diseño puede
omitir que la pieza está a medio construir — el caso de la pareja de tablas es
el más claro: era CIERTO en el corpus, donde cada documento tiene una sola
tabla. Importa poco porque las decisiones se sostienen. Importa mucho porque el
COSTE estimado en la respuesta se apoya en esa subordinada, y quien planifique
un commit leyendo «es un if» presupuestará mal.

**Y LA SÉPTIMA AÑADE LO QUE FALTABA AL PATRÓN: la pieza no era ajena, era
NUESTRA — y la subordinada la dio por hecha porque una consulta anterior la había
PROPUESTO.** F-103 escribió el centinela `ceguera_estructural` como propuesta;
del plan se implantó la pieza 2 y no aquélla; y tres días después F-106 la citó
en indicativo, con «con sus tests» incluido. **Una propuesta archivada se lee
como un hecho consumado en cuanto pasan unos días**, y el archivo —que existe
para conservar lo que se dijo— es justo lo que le presta la autoridad.

⚠️ **Y era la premisa de la que colgaba una recomendación de coste**: la vía de
0 créditos de P3 («fixture roto, aserción de que la guarda dispara») no se puede
escribir contra una guarda que no existe. **No era una subordinada de paso: era
la carga.** Se cazó el 09/09/2026 al archivar la propia respuesta, comprobando
sus citas una a una — que es el único motivo por el que se cazó.

**Qué hacer al leer una respuesta**: cuando diga «que ya existe» o «que ya
viaja», **comprobarlo en el repositorio antes de estimar**. Es la regla de
verificación al usar (F-85 P3) aplicada a un caso concreto que se repite.
Y desde F-106, con una precisión: **la sospecha vale igual cuando lo que se da
por existente lo propuso una consulta anterior de esta misma casa.**

**Y LA REGLA YA SIRVIÓ, que es lo que la valida.** El cuarto caso es distinto de
los tres primeros en algo que importa: **se encontró aplicándola**. El 30/08, al
arrancar la ficha, la exploración previa comprobó una por una las coordenadas
que F-88 P2 daba por disponibles — y faltaban dos de cuatro, una de ellas
inexistente fuera de una función. Los tres primeros se descubrieron a mitad de
un commit, con el coste ya comprometido; éste se descubrió ANTES de escribir una
línea, y su consecuencia fue partir el trabajo en dos (ficha A y ficha B) en vez
de encallar. Una regla que solo describe fallos pasados no vale nada; ésta
previno el cuarto.

---

## LAS REGLAS DE LA CASA

**Se archivan los PARES consulta + respuesta.** Una respuesta sin su consulta
delante es ilegible: no se sabe qué se preguntó ni con qué evidencia.

**Se archiva TODO, sin juicio previo sobre si sigue vigente.** La vigencia se
gestiona con la cabecera, nunca con la selección. Decidir qué merece archivarse
es donde se pierde justo lo que hará falta.

**Íntegro, nunca resumido.** El resumen es donde muere el matiz.

**El estado lo cambia un HECHO** —una medición, un commit, una consulta
posterior— y se actualiza **al cerrar ese hecho, en el mismo commit**. Sin
hecho, sin cambio. **NO se repasa el archivo periódicamente**: un repaso sin
hecho es una opinión nueva disfrazada de mantenimiento.

**La cabecera la escribe quien cierra el hecho.** Fable puede PROPONER que algo
queda superado, pero **no administra su propio estado**.

---

## ⚠️ LAS CONSULTAS SIN NÚMERO — y por qué van en su propia sección

*Abierta el 25/09/2026, con la primera.*

**No toda consulta a Fable es una F.** Algunas se piden sin informe y sin
dictamen por puntos —«un OK o un "esto lo haría distinto", lo más corto que
puedas»—, y **numerarlas las metería en una serie que significa otra cosa**: la
serie F es jurisprudencia con su exposición de motivos, y una respuesta de diez
líneas no lo es.

⚠️ **Pero se archivan igual, y con la misma regla**: la de custodia del protocolo
(`claude/Protocolo_Harness_Tasas.md:179`) dice «toda consulta a Fable se archiva
íntegra» y **no distingue por formato**. Lo que decide si algo se archiva no es
su longitud: es si cambió algo. Fichero con prefijo y fecha, que ordena solo y no
se puede confundir con `F-###.md`.

| Fichero | Fecha | Asunto | Estado | Qué cambió |
|---|---|---|---|---|
| **[CONSULTA-RAPIDA · el montaje del arnés](CONSULTA-RAPIDA_2026-09-25_el-montaje-del-arnes.md)** | 25/09/2026 | ¿Estamos montando bien el arnés? Juicio sobre las seis decisiones de diseño del examen, pedido **antes** de escribir el endpoint | **vigente** · PAR COMPLETO · ✅ **OK a las seis**, y la 3 (emparejamiento por cita discriminante) y la 6 (restringir corpus y fondo a la vez) «mejor que lo que hacen muchos equipos» | ⚠️ **UNA CARENCIA GRAVE: el examen sólo medía «debe encontrar».** «Con sólo trampas sembradas, un sistema que emite todo lo que se le ocurre saca verde … el arnés mide COBERTURA y no PRECISIÓN, y vuestro fallo de la semana pasada fue de precisión.» Nacen los casos de **esperado cero** · ⚠️ **UN FALLO CONCRETO, del arquitecto al aprobar el formato**: el grep de los discriminantes se hizo **sobre el documento y no sobre los fragmentos** — un discriminante partido por una costura hace el caso **no medible**, y hay que comprobarlo **en cada pasada** · **EL MARCADOR CAMBIA DE UNIDAD**: no son 4 casos, son **22 contradicciones**, con tres estados de estabilidad y **el número de inestables como métrica propia** · **SEIS MODOS DE DEGRADACIÓN** de un examen, con su cura cada uno · ⚠️ **RETIRA UN PLAZO SUYO**: los 90 s de F-117 P7 **no valen en serverless**, donde el tope son **40 s** · y **«la verdad es el corpus, no el registro»** |

---

## EL ÍNDICE

| # | Fecha | Asunto | Estado | Reglas promovidas |
|---|---|---|---|---|
| F-70 | 25/08/2026 | La ficha legible del modal de mejora: valores enfrentados por columna | **pendiente de archivar** (falta la consulta) | `comparedValues` / fila plegada — hoy en `types.ts` (F-70) |
| F-71 | sin fecha registrada | Etapas caídas y análisis incompleto | **pendiente de archivar** | `stageFailures`, la devolución íntegra de créditos |
| F-72 | sin fecha registrada | *(sin rastro en el repositorio)* | **pendiente de archivar** | — |
| F-73 | sin fecha registrada | El colapso de filas idénticas | **pendiente de archivar** · *tumbada por una medición* | — |
| F-74 | sin fecha registrada | Alcance del MVP y la lista de cierre | **pendiente de archivar** | La lista de cierre — protocolo §4-bis; el alcance declarado (`selectionLimits`) |
| F-75 | 27/08/2026 | Las baterías viven en el repositorio | **pendiente de archivar** | La regla de admisión — protocolo |
| F-76 | sin fecha registrada | Falsos negativos de prosa | **pendiente de archivar** | — |
| F-77 | sin fecha registrada | El bloque del verificador | **pendiente de archivar** | — |
| F-78 | sin fecha registrada | El criterio de clave del diff de tablas | **pendiente de archivar** · *enmendada por F-81 P1* | — |
| F-79 | sin fecha registrada | Circularidad del bloque del verificador | **pendiente de archivar** | — |
| F-80 | sin fecha registrada | El orden del frente del diff | **pendiente de archivar** | — |
| F-81 | 27/08/2026 | El criterio de clave se rinde; no hay dónde medir la fase 1 | **pendiente de archivar** (falta la respuesta) | La regla de entrada (P3) — protocolo; el consenso sin elegir clave (P1) |
| F-82 | 28/08/2026 | Los contadores de pipeline y su contrato | **pendiente de archivar** · *su corte de commits, superado por F-84* | Las tres primeras cláusulas — `Contrato_Contadores.md` |
| **[F-83](F-83.md)** | 28/08/2026 | La huella frente a la cláusula 5, la emisión de las filas sin pareja, y el corte en tres commits | **parcialmente superada** · *su corte de tres commits, por F-84* · consulta NO CONSERVADA | La distinción huella/contador y el saneo de `porColumna` — `Contrato_Contadores.md`, cláusula 5 (`2c998111`) |
| **[F-84](F-84.md)** | 28/08/2026 | La columna de contradicciones y el número de la bandeja, la asimetría del criterio de igualdad, y la huella frente a la dirección | **vigente** · PAR COMPLETO | El criterio de igualdad unificado (`e4c1f8a7`); la huella bidireccional (`e6a27a58`); la reutilización de la columna de contradicciones — **pendiente de consumar en la emisión** |
| **[F-85](F-85.md)** | 28/08/2026 | Dónde viven las respuestas de Fable: custodia, qué sigue vinculante, cómo se marca lo superado, y qué no debe decidir Fable | **vigente** · PAR COMPLETO | La custodia y la verificación al usar — protocolo (`cd00738c`) |
| **[F-86](F-86.md)** | 28/08/2026 | La segunda huella del sistema (la del «No es error»), el orden del arreglo, la persistencia de los descartes y el id del documento | **parcialmente superada** · *su rama del «si falta», por F-87* · PAR COMPLETO | Ninguna todavía: son el plan del frente que queda |
| **[F-87](F-87.md)** | 28/08/2026 | El camino sin id existe y es el más usado: el diff corre igual, lo que no puede es recordar | **vigente** · PAR COMPLETO | Ninguna todavía: son el plan del frente que queda |
| **[F-88](F-88.md)** | 29/08/2026 | Nadie empareja tablas entre documentos: N×M con tres puertas, el groupId opaco, y las variantes de escritura como cuarta clase | **vigente** · PAR COMPLETO | Ninguna todavía: son el plan de los dos commits que quedan |
| **[F-89](F-89.md)** | 30/08/2026 | El sello «confirmado por estructura» sobre un emparejamiento que el juez inventó — y EL MAPA DEL MVP: cuatro frentes, cuáles bloquean | **parcialmente superada** · *el margen del ancla y qué hace el ancla, por F-90; su P4 DESAMBIGUADO por F-92* · PAR COMPLETO | La REGLA DE CIERRE (bloqueante/declarable) — protocolo. La jerarquía simétrica, pendiente del frente 1 |
| **[F-90](F-90.md)** | 30/08/2026 | Qué pasa donde el diff no pudo comparar: el margen del ancla MEDIDO, y sin clave la estructura no firma | **vigente** · *su P3 DESAMBIGUADO por F-91; su P4 SUPERADO EN LA PREMISA por F-92 — la cifra no se podía medir* · PAR COMPLETO | Ninguna todavía: son el plan de lo que queda del frente 1 |
| **[F-91](F-91.md)** | 30/08/2026 | «Todas las columnas comunes» admitía dos lecturas, y la mala descartaba hallazgos VERDADEROS: la geometría no se contamina con testimonio. Y la clase de contadores CENTINELA | **vigente** · PAR COMPLETO | La clase CENTINELA — `Contrato_Contadores.md`; la hermana de F-79 (una regla con dos lecturas se ejerce contra un caso medido) — protocolo |
| **[F-92](F-92.md)** | 31/08/2026 | La supresión suprime por FILA y el diff compara por COLUMNA: el hueco es el territorio de las omisiones —y del mismo dato bajo otro nombre—. Y por qué la cifra de coste no se podía medir | **vigente** · *su P1 CORREGIDO por F-93 en universo y predicado* · PAR COMPLETO | MOTIVO LITERAL — `Contrato_Contadores.md`. TRES PIEZAS POR REGLA DICTADA, «CERO EN N» con la tasa que excluye, y la AMBIGÜEDAD DE ALCANCE DEL CUANTIFICADOR — protocolo |
| **[F-93](F-93.md)** | 31/08/2026 | `columnas(h)` no tenía universo y las dos lecturas naturales fallan cada una uno de los tres casos: el dato es LA OPOSICIÓN, no la cita. Y la trampa de `'equivalentes'` | **vigente** · PAR COMPLETO | LA CUARTA PIEZA (vacío y ausente; forma existencial) — protocolo. Un comentario que justifica un orden CITA SU INVARIANTE — `CLAUDE.md` |
| **[F-130](F-130_2026-10-28_que-decide-lo-que-un-juez-escribe.md)** | 28/10/2026 | **Qué decide lo que un juez escribe**: A, B y C 15 de 15 y D 2 de 7 con las dos mitades delante, sin truncamiento ni tope ni pérdida en la tubería; varianza de 4 a 6 con entrada idéntica | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas, y un ANEXO con los tres textos que pidió Fable ([F-130_anexo_textos_para_fable_2026-10-29.md](F-130_anexo_textos_para_fable_2026-10-29.md)) (cotejo: consulta `24317c18a3aaa68f`, dictamen `6fb8f9bee7d97ddf`) · adenda (f), 31/10: la respuesta de Fable con la línea base medida, huella `1834bd56ddea1667`; lo enviado, sin archivar · las preguntas D1 a D6 son DEL DIRECTOR, hechas a Fable sin pasar por el arquitecto · adenda (g), 02/11: el quinto conflicto, los tres niveles y la prelación; lo enviado y la respuesta definitiva de las 15:05 (huella 56a18f52599e9b79), literales; la versión anterior de ese día y las preguntas D1 a D9 del director, sin archivar · P-F130-12 a P-F130-19 en el mismo fichero de predicciones · · P-F130-1 a P-F130-11 en `claude/Predicciones_34_Conflicto_Normativo.md` | **No hay cola de prioridad: hay un umbral móvil**; hipótesis principal, A suprime a D por cobertura de actores. **Se construye la segunda pasada por parejas** (enumerador en código, pregunta cerrada por lote, unión por posición) si E3 da 6 de 7 o más. Se retira «exhaustivo» del producto. Plan y absorciones en el estado vivo |
| **[F-130, segunda](F-130_2026-11-11_por-que-el-juez-no-escribe-el-caso-sutil.md)** | 11/11/2026 | **Por qué el juez no escribe el caso sutil**: la consulta del arquitecto (D publicada 3 de 21; el «17 de 18», que después se marcó como inferencia), la respuesta de Fable (esquema cerrado y cierre de lista; separar encontrar de clasificar; M1 a M3 y X) y sus dos añadidos (13:40 y 15:40). Literales, por script, con sus cuatro huellas. Lo que se le devuelve, en `Predicciones_34_Conflicto_Normativo.md` | consulta, con sus dos mitades y dos añadidos |
| **[F-130, adenda 3](F-130_2026-11-12_adenda-3-y-respuesta.md)** | 12/11/2026 | **Qué hemos medido desde su respuesta, y su respuesta**: m1 (prosa y luego extracción) 3 de 14 frente a 2 en el control; d4b (14 veces menos texto) 1 de 14; SQL_34_13; y la respuesta de Fable, que retira su diagnóstico como causa y, con dos objeciones del director, pone primero medir si D es CLARA (pasos 0 y 1) antes de seguir buscando por qué el juez no la ve. Literales, por script. ⚠️ La adenda lleva errores nuestros, rectificados en `Predicciones_34_Conflicto_Normativo.md` | consulta, con sus dos mitades |
| **[F-130, consulta rápida](F-130_2026-11-12_consulta-rapida-y-respuesta.md)** | 12/11/2026 | **Seis cosas que cambiaron antes de pulsar la tanda de claridad, y la respuesta**: Fable acepta el 68 de 84 y la cuenta laxa (con la regla congelada con huella), congela cómo se puntúan P-A3-4 y P-A3-5 (día 1, sobre 42, laxa), define «cerrado», pone el diagnóstico de modelo delante del orden de reglas, prerregistra d4c y da la ficha del hueco de la regla 3. Literales, por script; la nota final del director va aparte | consulta, con sus dos mitades |
| **[F-130, consulta corta](F-130_2026-12-02_consulta-corta-consistencia-del-juez.md)** | 02/12/2026 | **La consistencia del juez: nueve pasadas con la entrada idéntica, A, B y C en 9 de 9**. Fable: ni `high` ni votación todavía; antes, tres cuentas gratis (colapsar por sitio con precedencia, simular «≥2 de 3» en las 84 ternas, curva de acumulación de solapamientos) y P-C1 a P-C3. Literales, por script. En (c), las seis fichas que cita buscadas en el archivo (F-123 no dice lo que le atribuye; «desduplicar por posición» no está en F-125 ni F-127; la adenda del 02/11 era la pasada 2, con dos niveles), la predicción del arquitecto contra P-C3 y la caché de prompt consultada en vivo | consulta, con sus dos mitades |
| **[F-129](F-129_2026-10-23_una-permision-contra-un-principio.md)** | 23/10/2026 | **D, una permisión contra un principio**: con NOR-10 ↔ CLI-12 entera (ventana de 150.000), A, B y C salen 5 de 5 y D, con sus dos mitades delante, no se emite; NOR-10 2.4 dice quién PUEDE SER el Coordinador y CLI-12 3.5 quién LO SUSTITUYE, «para mantener la separación de funciones descrita en el apartado 3.1», y el 3.1 es la mitad de A | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `cff26ae3dccf3408`, consulta `148f9d57f6c0c9cd`), llegadas a través de la conversación del arquitecto: el original manda · cuatro predicciones (P-F129-a a d) · la lectura del arquitecto NO está archivada aquí: va al estado vivo, y donde se aparta, manda el dictamen | ✅ **EL CRITERIO PASA DE VERDAD A CUMPLIMIENTO**: dos pasajes se contradicen si dan valores distintos al mismo dato, o si enuncian normas que no pueden cumplirse a la vez por el mismo sujeto en el mismo ámbito. El 3.4 de F-125 se generaliza a `conflicto_normativo` (norma_contra_practica, norma_contra_norma), con dos citas obligatorias (la permisión, y el principio CON palabra de incompatibilidad) y la referencia interna, que se exige cuando existe. Después de la 3.1.2 y tras cuatro siembras. **Nada construido**: van al estado vivo, no al protocolo, hasta que se construya |
| **F-128** | 19-20/10/2026 | ⚠️ **NO ES UNA CONSULTA: ES UNA MEDIDA NUESTRA.** La tanda del juez con Haiku 5.5 (19/10, cerrada el 20/10 con las tres salidas reales: commit `d4cd1288`), con sus predicciones en `claude/Predicciones_F128_El_Modelo_Del_Juez.md` y su lectura en el estado vivo (3.1.8). No hubo consulta a Fable (decisión del arquitecto, 23/10, con las pruebas de Code): no hay fichero que buscar | **medida nuestra, sin documento en este archivo** | — |
| **[F-127](F-127_2026-10-16_el-presupuesto-de-lectura.md)** | 16/10/2026 | **El presupuesto de lectura y cómo se reparte**: la cascada del corte honesto sirve primero al candidato y tiene un barranco en 30 de 30 parejas; subir a 80.000 con la regla de hoy deja fuera la frase B de NOR-10 ↔ CLI-12; cuatro reglas simuladas (R0 a R3), el corte por posición que parte frases y la regla de la cita de F-126 | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `6fb259ea66cc3057`, consulta `f25fce83924153e4`), llegadas a través de la conversación del arquitecto: el original manda · con la sección de las preguntas del director (D1, D2, D3) y el criterio de reversión del escalón 2, dentro del dictamen · diez predicciones (P-F127-1 a 10) · ⚠️ cinco anotaciones posteriores del arquitecto en (f), comprobadas por Code el 16/10: el «65.296 + 9.817» es 65.296 + 14.704; el estado de F-126 que da el dictamen es el del 13/10, no el del 14/10; el bloque de 3.206 del punto 2.4 es de otra pareja (en la medida, 2.857 en 8 de 8); las «seis parejas» son ocho y la línea es :1337; y P-F127-3 queda REFUTADA (cuatro parejas empeoran a 80.000) · **ADENDA en (g), 18/10**: el añadido del arquitecto del 16/10 (`284c5adfe893f1dd`) con la medida de NOR-10 y cinco correcciones, y la respuesta de Fable (`7ad16e698ebdebb0`), con sus preguntas del director D1-D3 dentro; diez predicciones nuevas (P-F127-11 a 20); P-F127-4 ACIERTA, P-F127-5 FALLA | ✅ **ORDEN DEL FRENTE DE LECTURA**: (1) tokens por llamada; (2) corte en límite de trozo con declaración al juez; (3) ventana de 80.000 con reparto monótono (R2 con suelo) en un solo cambio lógico, con prueba de monotonía; (4) caché con los documentos como bloques; (5) **escalón 2 por ventanas, que cierra el frente** (fase 4). La constante pasa a llamarse **tamaño de ventana**. **La adenda del 18/10 cambia**: el paso 2 AVANZA al fin del trozo (con tope de 3.000) y declara lo omitido; el paso 3 calcula el resto antes de seleccionar; los documentos como bloques y la caché van ANTES de las ventanas; la selección es por trozo del analizado; una llamada por ventana con varios candidatos; las fichas por afirmación no son del MVP y complementan al juez lector, nunca lo sustituyen. Nada construido |
| **[F-126](F-126_2026-10-13_la-regla-de-la-cita.md)** | 13/10/2026 | **El juez no copia, y la regla ya está escrita**: tras la fase 3.1, LUGAR 1 de 7 (PLAZO y NEGACIÓN 7 de 7, cero falsos); (B) acertó las siete veces —rescató una, se negó seis porque la cita de 111 no tenía nada que rescatar—; el prompt prohibía ya en mayúsculas lo que el juez hace, y la puerta acepta lo que el prompt prohíbe | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `b151efa57df1d2b2`, consulta `2633fefae14ea028`), llegadas a través de la conversación del arquitecto: el original manda · cuatro predicciones (P-F126-1 a 4) y una contrafáctica, **calificadas el 16/10 con la medida del 14/10: 3 de 3 en las siete pasadas, LUGAR 7 de 7; aciertan la 1, la 2 y la 4, falla la 3 (la mediana, 167,0)** · ⚠️ siete precisiones en (f), entre ellas los 33 caracteres confirmados y la cláusula de B.313 que se fue con la regla vieja y volvió al revisar | ✅ **LA CITA ES EL TRAMO CONTIGUO MÁS CORTO QUE CONTENGA EL DATO**, aunque empiece y acabe a mitad de frase, normalmente 40-200 caracteres, con ejemplo y molde del JSON realistas (`f918f5b5`). **Prompt estricto, puerta tolerante** (ley de Postel), la tolerancia sólo con contador: tres líneas en `CLAUDE.md` (`139aa19e`). **Regla de cierre: si LUGAR no llega a 5 de 7, no hay tercer ajuste; se activa la fase 3.4** |
| **[F-125](F-125_2026-10-12_el-empalme.md)** | 12/10/2026 | **El empalme**: LUGAR muere en la puerta 6 de 6 porque la cita del juez junta dos trozos literales de NOR-11 en orden inverso y la puerta ancla por los 20 primeros caracteres; tres remedios (punteros, reparación, segunda llamada) | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `37b79b69d53fee1d`, consulta `08485a4343466853`) · decide el punto abierto de F-124 · cuatro predicciones (P-F125-1 a 4) y un criterio de cierre · ⚠️ cinco precisiones en (f): los dos treces de B.358, los 89 descartes ya no enteros en la base, 19 de los 21 `cabeza_sin_cola` son LUGAR, la cola mide 130 y la distancia 721, y dos cuarenta y nueves | ✅ **(B) PRIMERO, (A) COMO DESTINO.** La puerta se ancla por el TRAMO LITERAL MÁS LARGO (40 caracteres normalizados o el 50 % de la cita, lo mayor); si el resto también es literal en el mismo documento, «cita recompuesta», con contador `cita_recompuesta`. **Lo que se enseña y se verifica son las frases reales, nunca el empalme**; hallazgo normal, sin etiqueta. Caso sembrado de empalme falso como control. **La fase 3 se encoge**: 3.1 (B), 3.2 verificador ciego, 3.3 segunda vuelta, 3.4 vía 2 con disparador; 3.0 y su remedio, el rescate y la lista de datos examinados, archivados con condición. P-F124-4 fallada en lo que importa, según Fable |
| **[F-124](F-124_2026-10-12_la-caja-sin-definir.md)** | 12/10/2026 | **La caja sin definir del contrato del juez**: el juez emite LUGAR en `uniqueToNewDoc`, que el prompt no define (siete pasadas, las dos direcciones, el conflicto escrito); el rescate por la condición estructural (7 de 7 sobre 1.437 entradas); NEGACIÓN como omisión | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `a29d211d78ca8e02`, consulta `3b32da712beaab45`) · corrige F-123 EN PARTE · cinco predicciones de Fable (P-F124-1 a 5) y una del arquitecto (P-ARQ-F124-1) · ⚠️ escribió F-119 «en curso»: está dictaminada y sin empezar (sección (f)) | ✅ **LA CAJA SE DEFINE, SE ACOTA, SE CONSUME Y SE CUENTA** (1.0, delante de la fase 1), con rescate de red y contador `rescatadas_de_caja`. **Un rescatado no es ausencia de evidencia: es ausencia de cita** → segunda llamada dirigida a pedir las dos citas, y de ahí a la puerta; nunca se publica en prosa del juez. NEGACIÓN: experimento de 5 pasadas sólo-contradicciones (3.0) antes de construir. **La guarda 1.1 se archiva con condición de reapertura; la vía 2 pasa a 3.4, condicionada.** El séptimo ejecutable (F-120 P2) entra en la fase 3 |
| **[F-123](F-123_2026-10-10_orden-de-ejecucion.md)** | 10/10/2026 | **Orden de ejecución, no mecanismo**: la lista cerrada de nueve puntos decididos y sin construir, el desvío del 30/09 y el bucle de reenvío sobre F-119, y la revisión de F-120, F-121 y F-122 | **ARCHIVADA CON DICTAMEN** · PAR COMPLETO, las dos mitades íntegras y cotejadas (dictamen `a33ce45e925bb049`, consulta `b3b98944a70740a4`) · reconstruye el dictamen de F-120 que el archivo no conservaba (P6 a) · diez predicciones (P-F123-1 a 10) sin veredicto, una sin cifra y con premisa que no cuadra (`tijera_vieja`, no `sin_fuente_comun`) | ✅ **SEIS EJECUTABLES EN CUATRO FASES**: 0 limpieza de los 14 restos, contadores, línea base y la medición de NEGACIÓN; 1 guarda del rerank y presupuesto de lectura; 2 F-119 recortada a cuatro movimientos con sombra; 3 segunda vuelta, verificador ciego y vía 2. **Bajas**: F-108 entera y F-117 salvo el tope del agente. **La vía 2 debe esperar.** **La regla de congelación de F-122 se retira.** Tres reglas de método contra el bucle (P5), en `Estado_Del_MVP.md` |
| **[F-122](F-122_2026-10-09_contrato-del-juez-o-segmentador.md)** | 09/10/2026 | La función de citas **funciona, pero nuestro contrato la apaga**: dos sondas (solo JSON con la cita copiada → 0 citas; prosa → citas con `document_index`). ¿Cambiar el contrato del juez o construir el segmentador propio? | **ARCHIVADA CON DECISIÓN DEL DIRECTOR Y EJECUCIÓN EN MARCHA — VÍA 2** · PAR COMPLETO, las dos mitades íntegras y cotejadas · marcadas la sección del director en conversación (D1 y D2, 00:45–01:00) y la procedencia de la función de citas (documentación leída el 07/10) · nueve predicciones (P-F122-1 a 9) sin veredicto, y **P-F121-6 y P-F121-7, falladas y contadas por Fable mismo** · ⚠️ **discrepancia abierta**: «los 44 documentos del corpus» no cuadra con lo medido (50 en la organización, 20 en el corpus, 6 con trozos) · la consulta atribuye a Code una estimación de tokens que no hizo así | ✅ **VÍA 2 AHORA, VÍA 1 COMO DESTINO, VÍA 3 SOLO COMO REPARACIÓN**: la etiqueta es un campo JSON y no toca el lector ni los ocho consumidores. Las 13 «cruzadas» **no son errores de atribución: son el juez afirmando con un solo lado** (la enfermedad de F-116, el 27 % de la prosa descartada). **El lector se unifica, no se acota.** **REGLA DE CONGELACIÓN** —solo tres cosas entran hasta que el arnés dé el cerrado— y **dos criterios de reversión escritos antes**, en el protocolo y en **B.362** |
| **[F-121](F-121_2026-10-07_prueba-literal-de-las-citas.md)** | 07/10/2026 | La prueba literal: **el juez no sabe copiar y la puerta castiga con la pérdida del hallazgo**. LUGAR, sembrada y verdadera, se emite 4 de 8 y **pasa la puerta 0 de 4**, con la misma reescritura (huella `ebe45632`) el 05 y el 07/10. ¿Qué hace el sector? | **ARCHIVADA CON DECISIÓN DEL DIRECTOR Y EJECUCIÓN EN MARCHA** · PAR COMPLETO, **las dos mitades íntegras** y cotejadas · marcadas la sección del director en conversación (D1–D3, 15:55–16:15) y la procedencia de lo que dice de la función de citas de Anthropic (leída el 07/10: dato externo con fecha) · ⚠️ **P-F121-7 FALSA sin instrumentar** (la suma de un análisis no llega a 4.096) · ⚠️ el «DOS de las cuatro literales» de la consulta era un error de Code: son TRES · la duda del «15» de D2, prácticamente cerrada: **Fable citó la etiqueta (`:163`), no la fórmula (`:155-156`)** · diez predicciones (P-F121-1 a 10), una ya decidida | ✅ **EL PATRÓN DEL SECTOR ES UNO**: el modelo señala un pasaje por identificador, el sistema extrae el texto, y un clasificador aparte decide si lo sostiene (FEVER, attributed QA, ALCE). **Nadie pide copia literal a un generador.** La función de citas del proveedor ES el plan de F-120: **se prueba en sombra antes de construir el segmentador**, que queda como plan B. Las dos enfermedades **no son independientes**: «si no puedes copiar, no emitas» ata la emisión a la copia. El plan aceptado está en **B.362** de `Puntos_Pendientes_Doclity.txt` |
| **[F-120](F-120_2026-10-06_frente-4-reclasificado.md)** | 06/10/2026 | Frente 4 fue declarado post-MVP, y el dato lo reclasifica: los 42 lados de cita descartados de prosa son reescritura (23), documento equivocado (11), glosa (7) y un pasaje cosido o con una «y» cambiada (1) | **contestada el 06/10** · su **P1** (el puntero: segmentador, etiquetas, ancla) **convertido en el plan B de F-121**; su **P2 todavía sin medir** · ⚠️ **ARCHIVADA INCOMPLETA el 07/10, desde el historial**: el **dictamen NO consta** (no se pegó nunca; sólo hay referencias), y la consulta enviada no consta como un solo texto —van, sin fundir, la versión de las 08:12 UTC y el párrafo de sustitución de las 08:58— · sus encargos: P1 contestado por Code (las 4 citas medibles del grupo `sin_cabeza` están al 100 % en el OTRO documento), **P2 y P3 EJECUTADAS por el director el 06/10, y las dos predicciones de Fable resultaron FALSAS**: fue pérdida real y no reclasificación, y 0 de 78 análisis con el rerank a cero teniendo candidatos | — |
| **[F-119](F-119_2026-09-30_moneda-antigua-del-retrieval.md)** | 30/09/2026 | El retrieval y el rerank eligen **PÁRRAFOS**; el juez ahora lee **DOCUMENTOS ENTEROS**. ¿Qué forma deberían tener? El encuadre, del director: el trozo dejó de ser el material y pasó a ser un puntero | **ARCHIVADA · sin decisión del director · nada iniciado** · respuesta íntegra; ⚠️ **la consulta enviada NO consta**: los siete enunciados están reconstruidos desde la respuesta | ✅ **El encuadre, confirmado en lo esencial, con dos correcciones**: (a) las 25 plazas compartidas **no son moneda antigua**, eran un fallo también en el diseño viejo, y el escalón 1 sólo las hizo visibles; (b) el máximo por documento **no es una agregación equivocada, es incompleta**: le falta la **amplitud** (cuántas consultas del analizado dieron con el candidato). **Lo primero: cuatro topes sin contador (2, 4, 7 y 9).** El rerank debe recibir **parejas** de fragmentos, sin ventana por posición. El bloque de ~3.000 **cambia de oficio**: pasa a ser el registro de por qué se eligió el documento. **Tres predicciones sin medir** (P-F119-1 a 3) y **la de F-118, contada como FALLADA**: la precisión subió |
| **[F-118](F-118_2026-09-28_simetria-de-lectura.md)** | 28/09/2026 | Simetría de lectura: el juez recibe el candidato **por relevancia (3.000 caracteres)** y el analizado **por posición (los primeros 6.000)**. La simetría por relevancia cambia una tijera por otra; lo que resuelve es **leer los dos documentos ENTEROS mientras quepan en un presupuesto de tokens medido**, y por tramos —todos— por encima | **vigente** · PAR COMPLETO **+ CUATRO ERRATAS en la cabecera** (la ventana «que no da», los «cinco» fragmentos, los 614 de otra tabla, y F-65 «sin constancia» — ésta, de esta casa) y una hipótesis descartada: la recuperación **no** estaba ciega, sólo el juez | ⚠️ **ENTRA UNA PIEZA NUEVA** —el lado analizado entero o por tramos— y **la segunda vuelta baja a respaldo**. El hueco era de la consulta de F-116, que sólo describió el candidato (B.272). **REGLA NUEVA**, promovida al protocolo: toda consulta sobre el juez lista qué recibe cada lado, con tamaño y criterio de corte |
| **[F-117](F-117.md)** | 24/09/2026 | ⚠️ **CÓMO SE DEJA DE PARCHEAR — Y EL VEREDICTO ES DE MÉTODO, NO DE CÓDIGO.** La originó el director tras comprobar que «las pruebas anteriores no han servido casi de nada»: el falso positivo de F-22 volvió un mes después, **pasó el verificador**, y **nadie había medido si los siete habían muerto**. **LA REGLA QUE CIERRA EL CICLO: ningún fallo se declara arreglado sin un caso de prueba que lo reproduzca, que estuviera ROJO antes del arreglo y VERDE después** (*regression test per bug*), ejecutado solo antes de cada cambio. **EL PLAN DE CUATRO SEMANAS**: (1) arnés de evaluación + conjunto de referencia + **banda de ruido medida con cinco pasadas sin cambiar nada** y topes de gasto → (2) corte honesto y verificador ciego, **tras bandera y en sombra** → (3) cola con concurrencia 1 y estado visible, más reintentos por clase → (4) prohibición de afirmar sin evidencia **junto con** la segunda vuelta, en UNA SOLA BANDERA. ⚠️ **SU CONDICIÓN INQUEBRANTABLE: «NUNCA SE DESPLIEGA LA PROHIBICIÓN SIN LA BÚSQUEDA»** — sola baja la cobertura, y separarlas es desplegar una regresión a propósito | **vigente** · PAR COMPLETO **+ ERRATAS** · ⚠️ **ERRATA DE LA CONSULTA, DE ESTA CASA Y POR LOS DOS LADOS**: se le dio **300 s** como tope de plataforma del análisis y son **120** (`app/api/analyze-v2/route.ts:43`) — lo escribió el arquitecto y Claude lo repitió sin abrir el fichero. ⚠️ **Y REFUERZA SU DICTAMEN EN VEZ DE DEBILITARLO**: los 52 s de espera del 429 son el **43 %** de 120, no el 17 % de 300, así que dos oleadas del juez **no caben** y un 429 persistente puede agotar la función **antes del `catch`** — crédito cobrado sin entrega, que es lo que F-71 existe para impedir · ⚠️ **NO CORRIGE NINGUNA REGLA DE LA CASA: SEÑALA UN HUECO QUE NINGUNA CUBRÍA.** En agosto no falló un indicativo sin verificar, ni un cero sin control, ni una enumeración de memoria — **falló que un diagnóstico correcto no dejó nada ejecutable detrás** · ✅ **SU ÚNICA PREMISA SOBRE EL REPOSITORIO, VERIFICADA Y VERDADERA**: `claude/Tandas_Harness.md` **existe** (comprobado con `ls` el 24/09; sólo su existencia), con dos vecinos —`Casos_Harness.md` y `Protocolo_Harness_Tasas.md`—, **así que su condición se cumple y la batería se monta sobre lo que haya, no de cero** · ⚠️ **CUATRO ENCARGOS A CODE SIN HACER** por orden del director: qué ejecuta `Tandas_Harness.md` y desde cuándo no corre · si hay GitHub Actions · si se usan las suscripciones en tiempo real de Supabase · qué ejecuta el worker de Railway y si podría recibir el análisis rápido —con su consecuencia escrita: **si sirve, no se construye una cola nueva** · ⚠️ **CINCO PREDICCIONES PARA CONTAR**: banda de ruido estrecha (<1 caso en 10) · **>80 % de los tokens del agente son resultados de herramientas repetidos** · con tres controles el turno baja de 0,10 $ · **el censo de trozado encontrará que NO hay solapamiento** y que los cinco fragmentos de consulta se eligen por posición o al azar · el examen de chat dará 8-10 de 10 **y los fallos serán todos de cifras o unidades** | ⚠️ **EL DATO QUE REORDENA TODO: DEL PROVEEDOR SE USA EL 1 %.** Chat y análisis **no compiten por el modelo** — compiten por el saldo prepago de 23,80 $ sin recarga, por el límite mensual de 35 $ y por la cuota de vectores (B.264). **Los topes económicos van antes que las colas**, y construir colas de alta capacidad hoy sería «construir para un problema que no tenéis». ⚠️ Y **EL AGENTE ES EL AGUJERO**: 300.513 tokens y 0,97 $ por turno —**doscientas veces un análisis**, y 10 turnos son el 67 % del gasto de la cuenta—; **35 turnos agotan el mes**. **PIEZAS NUEVAS DE LA SECCIÓN D**: censo de trozado en sólo lectura · **recall@k, que separa «falló la búsqueda» de «falló el juez»** y sobre agosto habría dado *«recuperado sí, mostrado no»* · diez preguntas de chat con respuesta conocida · y **la búsqueda híbrida como ficha con caso decisivo después de la semana 4** —la mejora de recuperación con más efecto para este producto, que no entra antes porque **sin examen no se puede medir** |
| **[F-116](F-116.md)** | 24/09/2026 | Un juez que afirma sin la evidencia delante. **El presupuesto de 3.000 caracteres dejó fuera los DOS únicos fragmentos que hablaban del autoclave** —el primero por **17 caracteres**— y el juez emitió el conflicto citando la frase más próxima de lo que sí tenía: «caducidad del envasado estéril, 30 días». ⚠️ Es **palabra por palabra el falso positivo de F-22, patrón 3** («empareja dos 30 sin relación»), y esta vez **pasó el verificador y salió como CONFIRMADO** — con **falso negativo** sobre la trampa real (134 °C/18 min contra 121 °C/30 min). **AUTORIZA el plan de cuatro pasos**: corte honesto (sin relleno por detrás del descarte, recorte con marca, **lista de omitidos entregada al juez**) → verificador ciego (sin el `Tema` del juez, **extracción antes de comparación**, regla determinista de unidades, defecto `sin_relacion`) → segunda vuelta dirigida y la especie nueva **«sospecha sin contrastar»** | **vigente** · PAR COMPLETO · ⚠️ **EL ARQUITECTO CAMBIA EL ORDEN**: persistir los ids de los fragmentos mostrados va **ANTES** del corte honesto — sin ese rastro ni la pertenencia ni el cuadre son posibles, y es lo que deja sin respuesta a sus propios puntos 7 y 8 · ⚠️ **PREDICCIÓN DEL ARQUITECTO FALLADA**: «el arreglo prioritario es la pertenencia de la cita» — Fable demuestra que **en este caso no habría cambiado nada**, porque la cita sí estaba entre lo mostrado · ✅ su «no se emite sin las dos citas» **ACERTADA A MEDIAS**: se confirma pero se afina —la sospecha no se tira, **cambia de especie**— · ✅ **PREDICCIÓN DE FABLE ACERTADA** (P6.6): la lista de falsos de agosto **no está en ningún test**, medido · ⚠️ y sus **puntos 7 y 8 NO CONTABLES**: no por caros, sino porque **el rastro no existe** · ⚠️ **INVALIDA UNA PREMISA DEL TRASPASO**: «cero falsos publicados desde F-89» **ya no es cierto** · ✅ **CIERRE DE LA EVIDENCIA, 25/09/2026**: con los cinco ficheros de los falsos de agosto en `corpus-pruebas/` (`31c141d6`), el troceado de CLI-01 desde el fichero reproduce **las ocho longitudes exactas** de la reconstrucción, en orden, con «Temperatura: 134 °C» en el **fragmento 4** —el que no cupo por 17— y «30 días en condiciones normales» en el **6**, que sí entró. **Deja de ser una inferencia sobre registros y pasa a CONTROL POSITIVO REPRODUCIBLE, sin base de datos y sin créditos** (`claude/Estado_Del_MVP.md` §5.91; su caso del examen es `examen/casos/N6_autoclave.mjs`). ⚠️ Cierra la EVIDENCIA, **no la consulta**: el plan de cuatro pasos sigue entero y sin hacer, y el falso negativo tiene ficha aparte en **B.265** | **El 3.000 no tiene NINGUNA medición detrás** (`268883e5`, 20/08) **y sí existe una de agosto que dice que subirlo a 5.200 costó CERO segundos** (`77dbc646`/`8f382e68`, 4 tandas). Y **el exhaustivo no amplía el presupuesto del candidato**: `resolveExhaustiveBudget()` devuelve los mismos 3.000 sin su variable de entorno |
| **[F-115](F-115.md)** | 22/09/2026 | Un documento borrado que las búsquedas siguen devolviendo. CLI-05 (`c701c9dd`), **sin fila y sin vectores en el listado exhaustivo**, servido de forma INTERMITENTE por las consultas el 21/09: ausente (12:18, 14:10) → **presente** (15:18, 16:28, hasta 0,866) → ausente (17:09). Un retraso de borrado sería presente→ausente; **esto es una reaparición**. Tres hipótesis con su prueba: H1 proveedor (la apostada), H2 escritura nuestra, H3 ids de otro esquema. **AUTORIZA LA DEFENSA**: un único conjunto `Vivos(org)` en la **PRIMERA** posición de la recuperación —antes del umbral, antes de excluir el propio, antes de la generación muerta— con denominador `sin_fila_viva` en el cuadre del termómetro. Orden: **defensa → constantes → erratas** | **vigente** · PAR COMPLETO · ⚠️ **CORRIGE LA FORMA DE NUESTRA PROPUESTA**: no se añade una tercera comprobación de «existe» — ya hay dos (mapa de generaciones y `documentosConFilaViva`) y se UNIFICAN · ⚠️ **PREDICCIÓN DEL ARQUITECTO FALLADA**: «6 vectores de generación 2, namespace 686» → salió **0 y 680** · ⚠️ **ESTA INSTANCIA CREYÓ F-113 SIN ARCHIVAR Y LA RAMA ATÓMICA SIN RETIRAR**: las dos cosas estaban hechas el 21/09 (`669942d7` y `839d093b`), y ningún veredicto cambia — es el patrón del archivo, un modelo sin repositorio hereda el estado del día de su consulta · pendiente: los ids de los 6 fantasmas, los logs de la ventana, el canario del borrado con sonda de 7 días | **El primer hallazgo del termómetro, en su primera medición real** — y cambió un resultado del usuario (el rerank eligió CLI-04 en vez de OPE-11). Contamina la matriz de F-114 en 3 de 41, sin mover el 0,696 |
| **[F-114](F-114.md)** | 21/09/2026 | El suelo medido, y dónde vive el termómetro. **AUTORIZA la retirada de los dos umbrales y del alias**: suelo **0,696** (n=2.031, topK=1000 sobre fondo 680) y cero fragmentos bajo 0,50 y 0,45 en los tres extremos. El termómetro va al jsonb `analysis` con cuatro condiciones; canario de DOS parejas nunca indexadas, medido en cada censo; sello del modelo desde `embeddings.ts`. Orden revisado: rama atómica → termómetro → constantes → erratas | **vigente** · **TOCADA EN PARTE por F-115** *(su orden de commits —la defensa se pone delante— y su matriz completa, contaminada en 3 de 41 documentos sin mover el 0,696)* · PAR COMPLETO · ⚠️ **PREDICCIÓN DE FABLE FALLADA Y CONTADA POR SU AUTOR**: predijo «mínimo ≥ 0,70» y salió 0,696 — falla por 0,004; su explicación literal: «me anclé en la cifra redonda de la ficha del fabricante, que describía un rango y no medía nada». ⚠️ Y **RETIRA su propia condición de F-113** de meter el termómetro en `COUNTER_CATALOGUE` · pendiente: la MATRIZ COMPLETA (680 consultas) con su predicción 0,62-0,696 y su condición de parada | El suelo baja cuando el fondo es más variado (hallazgo del arquitecto, no de Fable) |
| **[F-113](F-113.md)** | 21/09/2026 | Revisión de F-111: **el operando era otro** — el corte es fragmento a fragmento (`retrieval.ts:498`), no el mejor trozo por documento, y el suelo de 0,79 medía el máximo por documento. Qué se midió sobre el operando real, dónde vive el termómetro, y la rama apagada | **vigente** · **SUPERADA EN PARTE por F-114** (el suelo, la predicción fallada, la condición del catálogo y el orden) · ⚠️ **SE ENVIÓ CON EL ANEXO B VACÍO** y Fable lo declaró de entrada: «No supongo su contenido» · ⚠️ la firma **una instancia nueva** que lo dice y hereda las retractaciones en primera persona | El registro de avisos abiertos con id; «la casilla 1 la rellena Code» |
| **F-112** | — | ⚠️ **NO LOCALIZADO a 21/09/2026: el director lo busca.** Ni fichero, ni fila previa, ni una sola mención en el repositorio. No se declara hueco todavía porque **puede existir fuera del archivo** | **sin documento** | — |
| **[F-111](F-111.md)** | ⚠️ **NO DETERMINADA** (19-20/09/2026) | Un umbral que casi no puede filtrar. Los dos usos del 0,50, el suelo de 0,79, las tres salidas y la pregunta de método | ⚠️ **SUPERADA por F-113**: su premisa central —«los dos comparan EL MEJOR TROZO de cada documento»— **era falsa**, y el dictamen razonó sobre ella. Se conserva entera: es el caso más limpio del archivo de una consulta bien construida sobre una premisa falsa · ⚠️ **cuatro citas que no se sostienen** (F-48 y F-51 sin documento, la frase atribuida a F-104 no existe, y **F-110 no se emitió nunca**) | LA REGLA DE LAS TRES CASILLAS —operando y agregación, rango alcanzable medido, posición de la constante— y el **caso decisivo CONSTRUIBLE**, que amplía F-108 |
| **F-110** | — | ⚠️ **NO EMITIDO — hueco de numeración.** Cero menciones en todo el repositorio (`grep -rn "F-110"` → vacío). F-111 citaba un «F-110 P4, el ensayo de la segunda organización» que no existe, y la única mención a una segunda organización (`F-106.md:85-87`) dice lo contrario | **hueco declarado** | — |
| **[F-109](F-109.md)** | 17/09/2026 | La etapa que decide qué se compara. EL DISEÑO DE DOS ETAPAS ES EL CANÓNICO y la regla exportable: **cada etapa del embudo puede ver menos que la siguiente, pero nunca peor**. El umbral absoluto se jubila por uno relativo (diseñar con las 42×41, consagrar con corpus de escala). Medir la pérdida en la selección: acotación gratis y una pasada con bypass. Y lo que no se toca: el dial «sé estricto» | **vigente** · PAR COMPLETO · ⚠️ **CONDICIÓN DE VALIDEZ del director en la cabecera**: la medición vale mientras los recuperados no lleguen a 25 (hoy, 10) · Citas verificadas: **ninguna nueva en «lo que Fable da por existente» (siguen OCHO)**; cinco precisiones —atribución F-42/F-46 cruzada, el 4/4 sin su tercera fila, F-62 sin archivo, un 0,95 fabricado, y **la inversa**: da por tirado un dato que el rerank ya recibe— · y dos de la casa: su orden trae como pendientes tres piezas hechas porque **la consulta no se lo dijo**, y la consulta citó mal una cifra nuestra | LA REGLA DEL EMBUDO —ver menos, nunca peor—. Y la acotación gratis que propone, **no se puede**: los descartes de la selección no se guardan (§5.75) |
| **[F-108](F-108.md)** | 16/09/2026 | Tres fallos en la selección de candidatos que un corpus pequeño mantenía inertes. LA CLASE TIENE NOMBRE: **defecto latente por corpus que no arma la condición** — «no es que la vigilancia fallara; vigilaba una máquina apagada»— y la disciplina es el CASO DECISIVO, ejecutado por mutación de constantes. El método para enumerar lo inalcanzable (censo de puntos que reducen, filtran, ordenan o truncan, con la columna «¿puede el corpus producir la población que lo activa?»). El comentario que afirma «calibrado» sin medición. Y el orden: historial → corte que no ordena → corte mudo → umbral en dos tiempos | **vigente** · PAR COMPLETO · ⚠️ **su P4 contiene el OCTAVO «lo que Fable da por existente», y es el PRIMERO COMPARTIDO** — la frase la puso la consulta (ver arriba). Las otras tres citas, verificadas y fieles · ⚠️ **su P5 registra TRES DECISIONES DEL DIRECTOR, no suyas** | EL CASO DECISIVO — `CLAUDE.md`. Y su saldo medido: **19 de 24 constantes sobreviven a la mutación** (§5.54) |
| **[F-107](F-107.md)** | 14/09/2026 | Tres días de arreglos y si el método aguanta. LA CLASE QUE SE ESCAPA TIENE NOMBRE: enumeraciones por convención en vez de por construcción — se enumera por CAPACIDAD, con comando de censo en la ficha y re-ejecución a cero para cerrar. LA TERCERA CLÁUSULA DEL INDICATIVO: «benigno», «da igual», «nadie lo consume» son UNIVERSALES sobre consumidores y sólo se emiten como encargo de censo. El orden b-a-c-d y el criterio de corte contra la madriguera | **vigente** · PAR COMPLETO · ✅ **sus CINCO citas verificadas una a una** (F-89 P6, F-102, F-103, F-104, F-106 P2): ninguna entra en la lista de «lo que Fable da por existente» — sólo una precisión de adjetivo en F-103, anotada en su cabecera | ⚠️ **PRIMER CASO EN QUE LA REGLA DEL INDICATIVO AHORRÓ CÓDIGO Y NO SÓLO VERGÜENZA.** ENUMERAR POR CAPACIDAD y LA TERCERA CLÁUSULA — `CLAUDE.md` |
| **[F-106](F-106.md)** | 09/09/2026 | Una regla cuya verificación vive FUERA del repositorio, y el método que no la vio venir. LA REGLA DEL INDICATIVO: un arquitecto sin repo emite condicionales, invariantes y encargos — nunca indicativos sobre el objeto. Arreglar antes de medir; la gemela no sustituye al negativo; y la prosa se disciplina con estructura, no con mutaciones | **vigente** · PAR COMPLETO · ⚠️ **su P3 contiene el SÉPTIMO «lo que Fable da por existente»** (ver arriba) | LA REGLA DEL INDICATIVO y su contraparte de recepción — `CLAUDE.md` |
| **[F-105](F-105.md)** | 06/09/2026 | La reparacion tenia un SOTANO: los segmentos. Reparar lee de casa, sincronizar habla con el proveedor. Dos fases para el borrado automatico y lapida para la papelera. | **vigente** · PAR COMPLETO + ADENDA | DERIVA DE CONTRATO · secuencia de 6 pasos · coste medido 1,27x |
| **[F-104](F-104.md)** | 06/09/2026 | El cortador ensucia lo GUARDADO, no un análisis. Una tabla en PDF debe llegar a ser tabla. El plan no cambia de contenido: cambia de contrato — no eran dos semanas de medir, eran dos de descubrir. | **vigente** · PAR COMPLETO | REPARACIÓN ANTES DEL CAMBIO, EL ALMACÉN PRIMERO, FIRMA ≠ VERSIÓN y LA PRIMERA PRUEBA DESCUBRE — `CLAUDE.md` |
| **[F-103](F-103.md)** | 04/09/2026 | La curva no es descendente: es descendente en los caminos MEDIDOS y desconocida en los no medidos. Un cero solo confirma con control positivo o visión declarada. El modo Mejora, en cuarentena. | **vigente** · PAR COMPLETO | UN CERO SE GANA, EL CIERRE ES COBERTURA y LA CURVA DESCRIBE DÓNDE SE MIRÓ — `CLAUDE.md` |
| **[F-102](F-102.md)** | 03/09/2026 | Un documento se comparaba con su propia versión reemplazada. El fallo no está en el portero, está en el PADRÓN. Y el sello de estructura no mentía sobre la verificación: mentía sobre la CUSTODIA. | **vigente** · PAR COMPLETO | LO QUE NO DEBE SER CANDIDATO NO SE EXCLUYE, UN CONTADOR CUENTA LO QUE SE DECLARA y LA CIFRA ES LA QUE SE GUARDA — `CLAUDE.md` |
| **[F-101](F-101.md)** | 03/09/2026 | El propietario existía desde el principio y era EL FICHERO. La (c): se persiste desde que el análisis ocurre, y el documento adopta al nacer. El payload firmado se jubila antes de nacer. | **vigente** · PAR COMPLETO | UNA FILA AFIRMA LO QUE ES, NO A LO QUE APUNTA; LO QUE CUESTA DINERO DEJA REGISTRO AL COBRARSE; y «HOY NO HAY CLIENTE» — `CLAUDE.md` |
| **[F-100](F-100.md)** | 03/09/2026 | El análisis nace atado o no nace: una sola escritura, en la indexación, con el id en el INSERT. El parámetro se parte en dos, la exclusión pasa a identidad, y el worker resulta ser la condición de reapertura de F-98 cumplida antes de tiempo. | **vigente** · PAR COMPLETO | LA FILA NACE ATADA O NO NACE, UN PARÁMETRO QUE RESPONDE A DOS PREGUNTAS SE SEPARA y EL CRITERIO DE CIERRE — `CLAUDE.md` |
| **[F-99](F-99.md)** | 03/09/2026 | El análisis del chat persistía una fila antes de la decisión: F-98 no se revoca, estaba a medio aplicar. Régimen efímero completo y payload firmado, que despierta la especificación dormida de F-95 P1. | **vigente** · PAR COMPLETO | SEGUIR LAS ESCRITURAS, NO LOS USOS y LAS PREMISAS DE INACCIÓN PAGAN LA MISMA EVIDENCIA — `CLAUDE.md` |
| **[F-98](F-98.md)** | 02/09/2026 | La fila nace AL INDEXAR, no antes: el paso 2 del frente 3 queda retirado por su propio autor. El «puente interino» de F-87 era el edificio. El «no» del usuario debe ser gratis. | **vigente** · PAR COMPLETO | UNA FILA ES UNA AFIRMACIÓN DE EXISTENCIA, COMPROBAR SI LA IDENTIDAD YA ESTÁ RESUELTA POR OTRA VÍA y ¿QUIÉN LIMPIA ESTO? — `CLAUDE.md` |
| **[F-97](F-97.md)** | 02/09/2026 | La partición del corpus NO es binaria: la vía de ids convive con el filtro. Falsa el enunciado de F-96 y sustituye la metáfora espacial por una de PARTICIPACIÓN. Y abre la pregunta previa: ¿es `en_revision` el nombre verdadero de `pendiente`? | **vigente** · PAR COMPLETO | UN CAMPO CON DOS PREGUNTAS, ENUNCIAR LA PREGUNTA ANTES DE AÑADIR UN VALOR y LA AUTORIZACIÓN EXPLÍCITA VENCE AL DEFECTO — `CLAUDE.md` |
| **[F-96](F-96.md)** | 02/09/2026 | El estado del documento vive en dos sistemas y QUIEN FILTRA ES QUIEN DECIDE. `analysisStatus` no es un estado duplicado: es una PARTICIÓN. La duplicación se degrada de dos-fuentes a fuente-más-espejo | **vigente** · PAR COMPLETO | EL CANDIDATO NO ES MIEMBRO, LA PERTENENCIA SE ESCRIBE EN UN SITIO y DOS SISTEMAS QUE COINCIDEN NECESITAN QUIEN LO COMPRUEBE — `CLAUDE.md` |
| **[F-95](F-95.md)** | 02/09/2026 | Cierra el FRENTE 2 y abre el 3. Fable RETIRA una receta suya por insostenible, acepta las dos desviaciones, y ante B.147 contesta «ni una ni otra»: cambiar la forma de la operación para que la propiedad sobre | **vigente** · PAR COMPLETO | DESTRUCTIVO SOBRE RESPUESTA AJENA, CADA DECLARADO SU CONTADOR, NINGÚN ENDPOINT ACEPTA OBJETOS DE NEGOCIO y CUOTA NO ES ANALÍTICA — `CLAUDE.md` |
| **[F-94](F-94.md)** | 01/09/2026 | Abre el FRENTE 2: la identidad accidental de los descartes tabulares (⚠️ premisa nuestra FALSA — no había ninguna: nunca hubo botón), el volcado de filas, las averías silenciosas, y el prefijo de fila que resulta ser la cita por referencia de F-80 | **vigente** · PAR COMPLETO | UNA IDENTIDAD POR ESPECIE y DATOS DEL CLIENTE — `CLAUDE.md`. LECTURA DUAL CON CADUCIDAD, retirada del frente 2 por inexistente. LO QUE SE AFIRMA DEL REPO VIAJA CON SU EVIDENCIA — protocolo |

---

## EL AGUJERO, MEDIDO EL 28/08/2026 (rango ampliado a F-94 el 01/09)

**Once pares completos de F-70 a F-94: F-84 a F-94, todas menos las que no llegaron.** El resto, o a medias o nada:

- **F-105 — PAR COMPLETO + ADENDA**, en  (06/09/2026). **LA REPARACION
  TENIA UN PISO MAS ABAJO**: sin segmentos persistidos era una via solo-prosa, y
  el cortador que se iba a arreglar es justo el que rompe tablas.
  ⚠️ **EL NOMBRE QUE FABLE PONE Y QUE VA A VOLVER: DERIVA DE CONTRATO** — «una
  pieza correcta para la pregunta con la que se escribio, respondiendo otra
  cuando el contexto cambio». Y su lectura: **«no es una tasa de bugs: es la
  arqueologia de un sistema que crecio mas rapido que sus contratos.»**
  ⚠️ **P3, firmado**: P1(a) separa reparar de sincronizar POR CONSTRUCCION —
  «la operacion que sincroniza en silencio deja de poder escribirse, no porque
  un  lo impida, sino porque reparar ya no tiene de donde sacar contenido
  nuevo».
  ⚠️ **P4**: dos fases para el borrado automatico —«todo lo irreversible exige
  dos miradas separadas en el tiempo»— y LAPIDA para la papelera: no el analisis
  entero, **el certificado**.
  ✅ **ENCARGO 1 MEDIDO**: ratio global **1,27x**, peor caso **2,68x**. Bimodal —
  todo el coste esta en los tabulares, que son para los que sirve.
- **F-104 — PAR COMPLETO**, en `F-104.md` (06/09/2026). **NACE DE LA PIEZA 1 DEL
  PLAN DE F-103 Y LA PONE A PRUEBA A LAS DOS HORAS**: el primer test de una pieza
  no medida se escribió para congelar el comportamiento y **documentó un fallo**.
  ⚠️ **EL DAÑO NO ES A UN ANÁLISIS, ES AL ALMACÉN**: el mismo cortador lo usa el
  camino que escribe el índice. Medido con control positivo previo —NOR-10 58/75,
  CLI-12 40/59, los dos tenían que salir y salieron—, **diez documentos con prosa
  cortada y TODAS las filas de tabla a cero**. Ese cero salva lo medido: 15/15 y
  2/2 siguen válidas.
  ⚠️ **LA DECISIÓN DE PRODUCTO**: una tabla en un PDF **debe llegar a ser tabla**
  — «una clínica exporta PDF, no Excel: recibe la promesa entera aplicada a nada.
  No es un límite declarado, es la promesa con un asterisco que nadie lee».
  Ejecución tras el censo; el aviso visible, hoy.
  ⚠️ **LA FRONTERA NO ES UNA FECHA: ES LA FIRMA DEL PRIMER CLIENTE.** Y la frase
  que Fable pide conservar sobre el plan: **«"nunca mirado" más "cinco hallazgos
  en cinco días, ninguno buscado" es una TASA, no una racha.»**
  Las dos semanas pasan a ser **la primera AUDITORÍA DE COBERTURA**, con tres
  estados por camino: medido-limpio, medido-y-arreglado, declarado-fuera.
- **F-103 — PAR COMPLETO**, en `F-103.md` (04/09/2026). **FABLE CORRIGE SU PROPIA
  CURVA**: «no es descendente — es descendente en los caminos MEDIDOS y
  desconocida en los no medidos». El hallazgo de hoy no es la curva subiendo: es
  **un camino entrando por primera vez en la población medida** y trayendo su
  deuda de origen.
  ⚠️ **La respuesta al director**: ni sí ni no — «se enseña esto, no se enseña
  esto otro, y la lista existe por escrito». **Mejora con IA queda en
  cuarentena** hasta tener su tanda contra las quince.
  ⚠️ **La regla del cero**: confirma solo con CONTROL POSITIVO (el camino ya
  produjo un no-cero) o con VISIÓN DECLARADA. «Un cero sin control positivo es
  una pantalla apagada, no una medición.»
  Y la frase que Fable pide conservar literal: «el argumento del cero de
  anteanoche era correcto pero no verificable con lo que teníamos — es la
  distinción que separa un equipo que se mide de uno que se convence».
- **F-102 — PAR COMPLETO**, en `F-102.md` (03/09/2026). **EL FALLO NO ESTÁ EN EL
  PORTERO, ESTÁ EN EL PADRÓN.** Una versión reemplazada seguía participando en el
  corpus, y la corrección no es excluirla —eso sería parchear al portero— sino que
  no esté. Con el enunciado de F-97 delante: participó sin ser nombrada, luego
  para el sistema ERA corpus; y un documento reemplazado es HISTORIA, no
  membresía.
  ⚠️ **La frase que cierra la puerta al nombre**: «el linaje entre versiones se
  escribe por id en el momento en que ambas existen; el nombre no es vínculo, es
  coincidencia». El swap tiene los dos ids en la mano — el nombre nunca fue el
  único vínculo, solo el único ESCRITO.
  ⚠️ **Y el nudo que cambia el diagnóstico del sello**: no mentía sobre la
  verificación —las diez discrepancias eran estructuralmente ciertas— sino sobre
  la CUSTODIA: la persistencia lo estampaba por defecto en vez de recibirlo del
  productor. «Cuando el error está en el padrón de candidatos, todo lo de aguas
  abajo procesa correctamente basura correcta.»
  Y la regla del harness que sale del apunte de método: **las tandas se validan
  contra el dato PERSISTIDO, jamás contra el registro de ejecución.**
- **F-101 — PAR COMPLETO**, en `F-101.md` (03/09/2026). **CUATRO CONSULTAS
  BUSCANDO UN PROPIETARIO QUE ESTABA A LA VISTA.** F-98, F-99 y F-100 leyeron
  «propietario» como «documento»; el camino del chat tenía uno desde el primer
  segundo — EL FICHERO SUBIDO, durable, con ruta única y anterior a todo.
  ⚠️ **Los huérfanos no eran malos por estar persistidos: eran malos por estar
  persistidos SIN DUEÑO NI PUERTA.** No persistir curaba la orfandad matando la
  persistencia — «amputar para no vendar».
  **El error de Fable, dicho por él**: «diseñé para un flujo que no existe. Es la
  misma especie que el universo sin escribir: esta vez el universo era EL
  TIEMPO — di por hecho que revisión y decisión eran un momento, y son un
  intervalo.»
  ⚠️ **El payload firmado se jubila ANTES DE NACER**: si el servidor persiste el
  análisis, en la indexación LEE SU PROPIA FILA — la fabricación muere por
  ausencia de viaje. Vuelve al archivo como especificación dormida, por segunda
  vez.
  Y el abandono pasa **de fuga a función**: «tu revisión te espera».
- **F-100 — PAR COMPLETO**, en `F-100.md` (03/09/2026). **LA CONSULTA NÚMERO
  CIEN, y llega corrigiendo a la noventa y nueve.** La (a) de F-99 sobrevive
  porque su principio no dependía de la premisa falsa; lo que la premisa tapaba
  es que **el «sí» del usuario tampoco funcionaba** — nadie daba identidad al
  análisis, jamás. La forma final: UNA escritura, en la indexación, con el id en
  el INSERT.
  ⚠️ **La exclusión resulta MÁS SIMPLE que la red que sustituye**: un documento
  sin indexar no está en el índice, así que no hay nada que excluir — el
  parámetro nulo era correcto por la razón equivocada. Y la red por nombre no
  queda destapada: queda SUSTITUIDA por identidad en el mismo commit, que es la
  única manera legítima de retirarla.
  ⚠️ **El worker es la condición de reapertura de F-98 cumplida antes de D3**: el
  exhaustivo del chat ya ES análisis en background, así que se aplica la
  respuesta pre-escrita — su propietario es EL JOB. «La diferencia entre huérfano
  y esto es la diferencia entre una fila sin puerta y una fila cuya puerta es el
  trabajo que la produjo.»
  **Y la respuesta al director, con curva y no con ánimo**: el ritmo de hallazgos
  no baja todavía; la GRAVEDAD lleva tres semanas bajando — de «el producto
  miente al cliente» (F-89) a «puede perder el corpus» (F-95) a contabilidad
  interna sucia (hoy). Un sistema está listo no cuando deja de tener fallos, sino
  cuando los que le quedan son de la clase que el cliente no puede sufrir.
- **F-99 — PAR COMPLETO**, en `F-99.md` (03/09/2026). **UNA DOCTRINA CORRECTA
  APOYADA EN UNA PREMISA FALSA.** F-98 dijo «el "no" del usuario debe ser gratis»
  y dio por hecho que ya lo era; el camino del chat llevaba meses persistiendo
  una fila antes de la decisión —la del ANÁLISIS—, en la única tabla donde no se
  miró. Las huérfanas de la remedición son el paso 2 existiendo sin permiso.
  **La respuesta**: régimen efímero completo — análisis, descartes y decisión
  viven y mueren juntos. El régimen MIXTO de hoy (descartes en memoria, análisis
  en base) es lo que fabrica huérfanas.
  ⚠️ **Y la pieza que lo hace viable ya estaba escrita**: el payload FIRMADO de
  F-95 P1, archivado «por si algún día», encuentra su día tres consultas después.
  Sin él, aceptar el análisis del cliente sería la vía de fabricación que aquella
  consulta prohibió.
  ⚠️ **CORRECCIÓN POSTERIOR AL PAR**: su premisa de que «si el usuario indexa, la
  fila se actualiza» es FALSA — no hay un solo UPDATE sobre esa columna en el
  repositorio. Segunda premisa fáctica del mismo par que se cae por el mismo
  motivo, lo que refuerza su P3 en vez de contradecirla.
- **F-98 — PAR COMPLETO**, en `F-98.md` (02/09/2026). **UN PASO ENTERO DEL
  FRENTE, RETIRADO POR QUIEN LO DISEÑÓ.** F-95 P7 ordenó que la fila del
  documento naciera al SUBIRLO; F-98 P2 lo retira con su nombre —«el error era
  mío: confundí identidad DURANTE la revisión con identidad DURABLE»— y la fila
  se queda naciendo al INDEXAR, como hoy.
  ⚠️ **EL PUENTE ERA EL EDIFICIO**: F-87 P4 llamó al payload de descartes «puente
  interino con sucesor conocido» y F-95 P7 programó su retirada. El sucesor
  fabricaba basura. El payload es el diseño permanente.
  **La medición que lo decide**: 108 fragmentos generados frente a 6 documentos
  indexados —dieciocho a uno—. La mayoría de las revisiones terminan en «no», y
  un diseño en el que el caso MAYORITARIO fabrica residuo es un diseño al revés.
  **La virtud sin nombre que estuvimos a un commit de matar**: hoy cerrar la
  pestaña sin decidir no deja rastro PORQUE NO HABÍA NADA. Ahora tiene nombre —
  «el "no" del usuario debe ser gratis»—.
  ⚠️ **Y lo que dice del frente entero, que es el resultado y no una nota al
  margen**: de los cinco pasos de F-95, uno era corrección de seguridad (hecho),
  otro resultó ser un estado que YA EXISTÍA con otro nombre (F-97), y otro
  —éste— estaba CUBIERTO desde hacía dos días. **El frente 3 no se está
  haciendo: se está disolviendo**, y eso significa que el sistema tenía MENOS
  DEUDA de la que su propia documentación decía.
- **F-97 — PAR COMPLETO**, en `F-97.md` (02/09/2026). **UN CENSO DESTAPA UN
  MECANISMO ENTERO FUNCIONANDO SIN PARTIDA DE NACIMIENTO**: la vía de inclusión
  por ids amplía el filtro del corpus, y con ella el enunciado de F-96 es falso.
  La opción que traíamos —«separar candidato-de-tanda de miembro-del-corpus con
  dos mecanismos»— proponía construir lo que ya existe.
  **El enunciado que sustituye al espacial:** un documento participa por
  PERTENENCIA (su estado lo incluye en el default) o por NOMINACIÓN (un análisis
  lo nombra). «El corpus es lo que participa sin ser nombrado.» Y describe el
  chat sin excepción: el chat no nombra ids, luego solo ve pertenencia.
  ⚠️ **Y la pregunta previa que puede ahorrar medio frente**: `pendiente` ya es
  fila + vectores + fuera del corpus + esperando en la bandeja — letra por letra
  la descripción de `en_revision`. Si son lo mismo, no se añade un valor: se
  adopta el que hay.
- **F-96 — PAR COMPLETO**, en `F-96.md` (02/09/2026). **LA CORRECCIÓN DE PREMISA
  QUE DECIDE EL FRENTE 3**: `analysisStatus` no es un estado duplicado, es una
  PARTICIÓN — `'analizado'` significa elegible y todo lo demás no elegible, y el
  filtro no distingue entre los «demás». Con eso, la pregunta deja de ser «¿qué
  valor escribo?» y pasa a ser «¿hay algo que filtrar?».
  Y mata la opción A sola: **un documento en revisión no necesita estar en el
  índice, porque se compara CONTRA el corpus, no el corpus contra él.**
  La decisión: el estado operativo vive en UN sitio —Pinecone, porque quien
  filtra decide— y la columna pasa a reflejo declarado. «La duplicación no se
  elimina: se degrada de dos-fuentes a fuente-más-espejo, que es la diferencia
  entre un conflicto y una copia.»
  ⚠️ Y LLEVA UNA PREMISA NUESTRA SIN VERIFICAR —el punto (3), «ya están
  desincronizados, verificado»— que al ir a comprobarla resultó no estarlo, y con
  un mecanismo declarado FALSO. Ver la cabecera del fichero.
- **F-95 — PAR COMPLETO**, en `F-95.md` (02/09/2026). **EL PRIMERO EN QUE FABLE
  RETIRA UNA RECETA SUYA** antes de que la implementáramos mal: «búfer durable en
  el propio análisis» era amortiguar un fallo de Supabase dentro de Supabase, y
  queda superada con esta consulta como causa.
  Y **la primera vez que una pregunta binaria nuestra se contesta cambiando la
  forma de la operación**: ante «¿declaro la propiedad o me quedo sin retry?»
  (B.147), partir el borrado por filtro en dos —enumerar los ids, borrar el
  conjunto fijo— hace que la propiedad DEJE DE IMPORTAR. Las dos opciones que
  traíamos eran malas.
  Deja además la escala que ordena «declarado»: **escrito, contado, ejercido**, y
  desmonta la excusa de «no se puede provocar sin romper producción» — desde
  B.126 los simulacros son viables.
- **F-94 — PAR COMPLETO**, en `F-94.md` (01/09/2026). **LA PRIMERA VEZ QUE UNA
  EXPLORACIÓN PREVIA EVITA UNA CONSULTA EQUIVOCADA**, y no solo un commit: cazó
  que los descartes de tablas YA funcionaban por un camino accidental con la
  identidad equivocada —lo que cambia qué es la ficha B— y cazó además **una
  acusación falsa nuestra antes de enviarla**, un `grep` con `head -12` que
  cortaba justo la línea que desmentía la tesis.
  ⚠️ **Y la exploración metió DOS premisas falsas, las dos nuestras.**
  La segunda: su sección 5 daba por no pintadas las variantes de escritura, y
  se pintan desde `17614166` — el mismo commit que, según la consulta, las dejó
  por el camino. Mismo defecto las dos veces: **leer el productor y no el
  consumidor.** Sirve para lo que mira, no para lo que da por sabido.
  La primera: Los descartes
  tabulares NO funcionaban — `mostrarAccionesDeFila` nunca pintó el botón, así
  que la huella de prosa que el endpoint calculaba era una tubería sin grifo.
  **Verificamos la tubería y no el grifo.** La cláusula de F-88 P2 —suprimir las
  acciones hasta tener la identidad correcta— pagó aquí: no hay nada que migrar,
  y por eso la lectura dual se retira del frente.
  Y trae la vuelta más valiosa del frente: **el prefijo `[F3]` no era ruido**.
  Propusimos quitarlo o limpiarlo, y las dos eran malas — es el puntero que
  permite localizar la fila por posición, y cuando el juez lo copia «está
  señalando la fila y citando sus valores en el mismo gesto: es la cita por
  referencia que F-80 P2 pedía, ya ocurriendo sola». **Se parsea, no se borra.**
  Segunda vez en el frente que lo que parecía un fallo del modelo era el modelo
  haciendo lo correcto y nosotros castigándolo.
- **F-93 — PAR COMPLETO**, en `F-93.md` (31/08/2026). **LA PRIMERA VEZ QUE UNA
  AMBIGÜEDAD SE CAZA ANTES DE LA PRIMERA LÍNEA DE CÓDIGO**, y con la técnica que
  F-92 P4 acababa de prescribir: traducir la regla a predicado, encontrar un
  nombre sin universo, preguntar. Las tres anteriores se destaparon a mitad de
  commit o ejecutando.
  Trae además la corrección más incómoda del archivo: **el predicado de F-92 era
  VERDADERO en vacío** —`⊆` cumple sobre el conjunto vacío— y decía suprimir
  justo en el caso que su propia prosa exceptuaba; y **el hallazgo que motivó
  F-92 entero devuelve exactamente ese conjunto vacío**. Es la única entrada
  donde una respuesta cae en el agujero degenerado de sí misma.
  Y la respuesta ve una trampa que la consulta no vio, una etapa más allá:
  `'equivalentes'` afirma sobre las filas enteras cuando la estructura solo miró
  las columnas citadas comunes. Ver B.130.
- **F-92 — PAR COMPLETO**, en `F-92.md` (31/08/2026). LA PRIMERA VEZ QUE FABLE
  ASUME UNA REGLA DE FORMA PARA SÍ MISMO: «toda regla dictada se entrega en tres
  piezas —predicado, universo de cada nombre cuantificado, y un caso a cada lado
  de la frontera—», con su diagnóstico en una frase que vale para cualquiera:
  **«el universo obvio es exactamente el que no se escribe»**. Y la primera en
  que un aviso nuestro NO se desmiente ni se acepta, sino que **se contesta**:
  advertimos que la lectura C reabría B.124 y la respuesta explica por qué no —la
  verificación de identidad corre antes y mata la fila mal emparejada—. La
  respuesta además nos enseña un hueco que no habíamos visto: el juez no solo
  cubre omisiones, es **el emparejador de esquemas de último recurso**, porque el
  diff empareja columnas por igualdad de nombre y no ve «Horas semana» contra
  «Jornada semanal».
- **F-91 — PAR COMPLETO**, en `F-91.md` (30/08/2026). LA PRIMERA VEZ QUE UNA
  AMBIGÜEDAD DE FABLE SE ENCUENTRA EJECUTANDO Y NO LEYENDO: una palabra suya
  —«comunes»— admitía dos lecturas, y la de al lado descartaba el hallazgo
  LEGÍTIMO de la misma pasada que motivó el frente entero. No se vio leyendo la
  regla; saltó cuando un caso de la batería devolvió «1 columna de ancla» donde
  se esperaba cero. Trae además una clase de contador que el proyecto ya tenía
  sin nombre: los CENTINELA, cuyo cero es su forma de funcionar. Y es la
  PRIMERA VEZ QUE CORREGIMOS UNA LISTA SUYA sin discutirle el criterio: de sus
  tres centinelas fundacionales, uno —`narracionEnCita`— se había movido en
  producción EL DÍA ANTERIOR, y su cero de 351 filas era una pregunta abierta,
  no un invariante. Acaba sirviendo mejor como contraejemplo.
- **F-90 — PAR COMPLETO**, en `F-90.md` (30/08/2026). LA PRIMERA VEZ QUE UNA
  MEDICIÓN NUESTRA CORRIGE UNA CIFRA DE FABLE: llamó «mucho más estrecho» a un
  margen que medido resultó ser del 77% en tablas anchas. Lo reconoce sin
  rodeos, y la consecuencia no fue reforzar la guarda sino retirar una
  pretensión.
- **F-89 — PAR COMPLETO**, en `F-89.md` (30/08/2026). LA ENTRADA MÁS CARGADA
  del archivo: trae doctrina nueva (la jerarquía determinista cerrada por los dos
  lados, la regla del ancla, el criterio bloqueante/declarable) Y el mapa entero
  del MVP. Es la primera que contiene un PLAN DE CIERRE y no solo una decisión.
- **F-88 — PAR COMPLETO**, en `F-88.md` (29/08/2026). Es la TERCERA superación
  que marca el archivo, y la primera que supera a DOS consultas a la vez y por
  el MISMO supuesto tácito: F-83 P2 y F-84 P1 hablaban de «la pareja de tablas»
  en singular. El supuesto no se veía porque el corpus de pruebas lo cumple.
- **F-86 y F-87 — PARES COMPLETOS**, en `F-86.md` y `F-87.md` (28/08/2026).
  F-87 es la segunda superación que marca el archivo y la PRIMERA CON LA
  CONSULTA DELANTE: el cambio de especificación se lee sin reconstruirlo.
- **F-85 — PAR COMPLETO**, en `F-85.md` (28/08/2026). Es la consulta que creó
  este archivo, así que queda archivada dentro de sí misma.
- **F-84 — EL PRIMER PAR COMPLETO DEL ARCHIVO**: consulta y respuesta, las dos
  íntegras, en `F-84.md` (28/08/2026). La consulta llegó en un segundo envío,
  después de la respuesta.
- **F-83 — la RESPUESTA, archivada** en `F-83.md` (28/08/2026). Su consulta
  enviada **NO SE CONSERVA**, y eso es un hecho PERMANENTE: no se puede
  reconstruir, así que ese par nunca se completará. No cuenta como deuda de
  B.118.
- **F-70 — la RESPUESTA, íntegra y literal**, en `claude/Cierre_F70.md` §2, con
  la nota de que ese fichero existe *porque esa respuesta se perdió una vez al
  migrar el chat*. **Falta la consulta enviada.**
- **F-81 — la CONSULTA, íntegra**, en `claude/Consulta_Fable_F81.md`. **Falta la
  respuesta.**
- **F-75 — rastro indirecto.** `claude/Descarte_Filas_Ajenas.md` dice ser «lo que
  vino de vuelta» al pedir la batería, pero está reformateado como
  especificación y no se declara literal. No cuenta como archivada.
- **F-82 — una frase literal**, citada en `Contrato_Contadores.md:19` («el
  contrato es barato, el sistema grande es caro»). Una frase no es un archivo.
- **F-72 — cero rastro** de ningún tipo en todo el repositorio.
- **El resto (F-71, F-73, F-74, F-76 a F-80)** existe solo como
  REFERENCIAS y resúmenes en la bitácora, los pendientes y el protocolo. Un
  resumen no cuenta: es exactamente lo que F-85 descarta.

Fuera de rango, con el mismo patrón incompleto: `Consulta_Fable_F22_Juez.md`
(consulta sin respuesta) y `Consulta_Fable_F47_Paso5.md` (veredicto sin
consulta).

**Completar esto es B.118.** El agujero queda medido y visible aquí en vez de
olvidado, y se va cerrando a medida que los textos aparecen — F-83 fue el
primero, el 28/08. Lo que no se puede cerrar nunca queda dicho como tal: la
consulta enviada de F-83 no existe.
