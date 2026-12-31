# ESTADO Y PENDIENTES — 14/10/2026

> **Revisión: creado el 14/10/2026 · actualizado el 16/10/2026.** El 16/10 cambiaron dos cosas: el
> frente de lectura (3.1) pasa de una entrada a cinco, con el orden que dictamina F-127, y se
> corrige el estado de la fase 0, que no era el que creíamos. Se cierra la fase 3.4 (3.8) y entran
> la deuda nueva, la regla 12 y la sección 0, lo que está en vuelo.
> **Actualizado el 18/10/2026**, con la adenda de Fable a F-127 (archivada en su sección (g)): el
> frente de lectura cambia en 3.1.2, 3.1.3, 3.1.4 y 3.1.5, gana 3.1.6 y 3.1.7, y la horquilla de la
> cita pasa a guía blanda. La sección 0 recoge que la medición de NOR-10 ya está hecha y calificada.
> **Actualizado el 19/10/2026**: la tabla de precios tenía Haiku 4.5 a la cuarta parte (corregida,
> commit `d1505999`), y el coste por análisis deja de depender del registro de tokens por llamada
> (`SQL_F127_02`); el interino (3.1.3) NO cierra NOR-10 ↔ CLI-12, medido; entra el 3.1.8, el modelo
> del juez; y la deuda de las cabeceras del selector.
> **Actualizado otra vez el 19/10/2026, por la tarde**: **el 3.1.8 queda CERRADO, Haiku 5.5 se queda**
> (resolución del arquitecto, al final del 3.1.8); entra en la deuda la latencia del juez con 5.5. ⚠️ Las
> correcciones de esta misma tarde salieron fechadas «20/10»: **era un error de Code**, que dedujo la
> fecha en vez de leerla del reloj; son del 19/10 y así quedan escritas.
> **Actualizado el 22/10/2026**: **el 3.1.3 queda HECHO Y MEDIDO** (tanda de once pasadas de NOR-11 y cinco
> de NOR-10); lo siguiente es el **3.1.2**. Entran el tercer y el cuarto hallazgo real no sembrados del corpus
> (el comité de calidad de la red, en `corpus-pruebas/SIEMBRA_corpus_ampliado.md` §7 y §8), la caché a cero
> en dieciséis análisis como justificación del 3.1.4, y el coste de las tres etapas en Haiku 4.5 (3.15 A).
> **Actualizado otra vez el 22/10/2026, por la tarde**: **el 3.1.3 y la ventana de 150.000 quedan CERRADOS**
> (tanda de cinco pasadas de NOR-10 y dos de NOR-11: A, B y C publicadas en NOR-10 ↔ CLI-12 por primera vez);
> **el caso D queda ABIERTO con nombre** (ver el 3.1.3); lo siguiente es la **3.1.2**. Se corrige la regla de
> conversión del prompt del juez (3.1.4): no es constante.

> **Sustituye a `Puntos_Pendientes_Doclity.txt`**, que tiene cosas desfasadas. Escrito por el
> arquitecto el 14/10/2026, después de cerrar la medida de F-126. Cada pendiente dice **de qué
> consulta de Fable sale**, para que una entrada suelta se pueda rastrear dentro de un mes.
> Las consultas están archivadas con sus dos mitades en `claude/consultas-fable/`.

---

## ⚠️ LA PURGA DEL 25/10/2026: QUÉ SE PERDIÓ Y QUÉ QUEDA

**El hecho**, del inventario (`SQL_INV_01`, ejecutado por el director el 26/10 y transcrito por el arquitecto): la
organización del piloto se canceló el 27/07 a las 14:12, la gracia terminó el 25/10 a las 13:12 y **el worker la purgó
el 25/10 a las 18:11**. Cero documentos, cero filas de análisis, cero trozos, ninguna conexión de Drive. El seguro
(`SQL_SEG_01`) llegó cinco horas y media tarde.

⚠️ **LA CAUSA, PARA NO CONFUNDIR DOS SUCESOS** (arquitecto, 26/10): los documentos **NO se borraron al bajar el plan a 50
créditos. Los borró LA PURGA**, que saltó a los 90 días de la cancelación del 27/07. El cambio de plan no borra nada
(leído en el código: el webhook sólo cambia plan, usuarios y créditos). Y la organización de 50 créditos ni siquiera es
el piloto bajado de plan: es una organización NUEVA, que `/api/org/setup` creó al volver a entrar el director, porque la
purga había borrado su membresía.
**Lo que borra `purgeOrganization`** (`lib/purge-org.ts`): documentos (y con ellos, en cascada, los trozos y las
versiones en espera), análisis, trabajos del exhaustivo, conversaciones del chat, registro de uso, opiniones,
compras de créditos, invitaciones, la conexión de Drive, **las membresías**, los ficheros del almacenamiento, el
espacio entero de Pinecone y, si puede, el usuario de Auth. La fila de la organización no se borra: se marca.
**EL SEGUNDO USUARIO, CERRADO (director, 26/10)**: `3c628122…` —una llamada al modelo en el piloto el 08/07 y el botón
de «Estado del despliegue» el 11/09— es un usuario de prueba que creó el director para comprobar que funcionaban las
invitaciones a la organización. `SQL_USR_01` queda cancelada sin ejecutar.
**Y EL USUARIO DE AUTH SOBREVIVIÓ: la purga lo intenta y el 25/10 NO PUDO.** `SQL_ORG_01` (26/10) devuelve el usuario
del director, `a9625e93…`, con alta del 03/04/2026 y una sola pertenencia. Es un dato sobre lo que la purga consigue de
verdad, no sólo sobre lo que intenta (el borrado de Auth falla si otra tabla, como `llm_usage`, sigue apuntando al
usuario; eso es lectura del código, no lo dice ningún log).
**Lo que el código NO borra**: `llm_usage` (tokens y coste por llamada) y `finding_dismissals` (los descartes), entre
otras. Si sus filas siguen, las sacan las consultas 6 y 5 de `SQL_SEG_02`. **Sin comprobar contra la base.**
- ✅ **`llm_usage` SOBREVIVIÓ** (consulta 6 de `SQL_SEG_02`, ejecutada y descargada por el director el 26/10): **543
  filas** desde el 02/07, con el id del piloto. **Recuperamos la ECONOMÍA del 3.1.1** —tokens, caché, coste en dólares
  y créditos cobrados, por llamada y por operación—, **NO LA CALIDAD**: ni hallazgos, ni citas, ni trozos, ni régimen
  (nada del F-128 ni del F-312). **Y no hay latencias**: esa tabla no tiene la columna. No volvió todo.
- **`finding_dismissals` está VACÍA** (consulta 5, el mismo día). **No la borró la purga**, leído en el código: no está
  en `lib/purge-org.ts` y no cuelga en cascada de ninguna tabla borrada. Quedan dos lecturas que el código no separa:
  que nunca se escribió un descarte de esta organización, o que se escribió y se deshizo con el botón de
  «no descartar» (`borrarDescarte`, `app/api/findings/dismiss`). **Lo sabe el director**, que es quien pulsa ese
  botón.
  **Lo que recuerda el director (26/10), escrito como SU RECUERDO y no como un hecho**: «es posible que no haya pulsado
  descartar en algún hallazgo al menos desde hace un tiempo importante». La lectura más probable es que nunca se guardó
  un descarte en el piloto. Ninguna medición dependía de eso.
**SE PERDIÓ EL HISTORIAL, NO LA CAPACIDAD DE MEDIR** (director, 26/10). Todas nuestras consultas llevaban la ventana
de la tanda del momento y ninguna miraba hacia atrás; las líneas base con las que comparábamos están escritas en los
archivos de medida, que es de donde las leíamos. Esta cabecera no describe una catástrofe operativa.

**Y LA LECTURA DE PRODUCTO DEL DIRECTOR, que no es consuelo: QUE AL CANCELAR SE BORRE TODO ES UN ARGUMENTO DE
PRIVACIDAD**, no sólo un riesgo: un cliente que cancela no deja sus documentos en nuestros servidores. Eso se vende.
Escrito en `Modelo_De_Negocio.txt` (sección «Grace period»), con su atribución (26/10).

**El camino, CAMBIADO el mismo día (director, 26/10): SE QUEDA EN LA ORGANIZACIÓN NUEVA.** Volvió a contratar, con el
plan más caro, y tiene 10.000 créditos; la suscripción quedó en la organización nueva. `SQL_ESC_01` queda **archivada
sin ejecutar**. **`SQL_ORG_01` (ejecutada por el director el 26/10)**: una sola pertenencia, a la organización
`68bf28c3-8352-4052-8eb4-3a7e31b74b53`, «Mi workspace», alta 25/10/2026 23:46, business_plus, 10.000 créditos, suscripción
de Stripe guardada, sin cancelar ni purgar. **El cambio del id (26/10)**: las consultas que miran hacia delante ya no
llevan el id de ninguna organización; la resuelven por el USUARIO del director (`SQL_INV_01`, `SQL_SEG_01`,
`SQL_311_02`, `SQL_312_01`, `SQL_313_01`, `SQL_313_02`, `SQL_F128_01`, `SQL_F128_02`). `SQL_SEG_02` se queda con el
id del PILOTO a propósito, porque lee lo rescatado. ⚠️ **`a9625e93…` es a la vez el USUARIO del director y la
ORGANIZACIÓN DEL PILOTO** (código de antes del 27/04): no se unifican nunca.
**Con el plan de pago se caen las dos trabas** del plan gratuito: ya no hay tope de 5 documentos nuevos
(`app/api/ingest/route.ts:173-191`) ni prohibición del exhaustivo (`app/api/analyze-v2/route.ts:246-258`); las dos
miran sólo `plan === 'free'`.
**LO QUE SE SALVA, y desde hoy es el registro** (arquitecto, 26/10):
- el repositorio entero: los 75 SQL, los arneses, el protocolo, el archivo de consultas a Fable y `corpus-pruebas/`
  con los diez documentos de origen;
- los logs de Vercel que tiene el director;
- los archivos de medida del proyecto de Claude, que **PASAN DE SER COMENTARIO A SER REGISTRO PRIMARIO**: son la única
  copia de los marcadores, las medianas por especie y por tanda, los costes por etapa, los tokens, las latencias y las
  frases literales de los cinco hallazgos reales. El arquitecto lo ha escrito en
  `claude/Purga_Del_25-10-2026_Que_Se_Perdio_Y_Que_Queda.md`, que **no está en el repositorio**.

**LA CADENA VERIFICADA, en este orden** (arquitecto, 26/10): (1) el cambio del id, hecho; (2) el director ejecuta el
inventario SOBRE LA ORGANIZACIÓN VACÍA, y su primera fila tiene que decir «Mi workspace» y 0 documentos: PRUEBA que la
resolución funciona antes de depender de ella; (3) los cuatro casos de Fable, escritos; (4) la subida, de una sola
vez; (5) el inventario otra vez, que tiene que decir diez.
**✅ EL INCIDENTE, CERRADO (26/10/2026)** (arquitecto, del inventario y de los logs del director):
- **El inventario**: la organización `68bf28c3` «Mi workspace» tiene **45 documentos, TODOS de origen onedrive** y
  dados de alta a las 00:02-00:03 del 26/10, menos OPE-15 (13:02). **La purga no tocó los ficheros del cliente**: al
  volver la suscripción, OneDrive volvió a sincronizar la carpeta entera, y el único que faltaba de verdad era OPE-15,
  que no estaba en OneDrive.
- **Ocho indexados (estado «analizado»)**: CLI-12, CLI-13, CLI-20, OPE-10, OPE-11, OPE-13, OPE-15 y RRHH-08.
  **NOR-10 y NOR-11 están en la bandeja**, analizados y SIN INDEXAR, con 6 análisis cada uno, y ahí se quedan:
  indexarlos los convertiría en corpus y competirían entre sí. **Los 35 documentos de ruido también están sin indexar**,
  y por eso no aparecen como candidatos: no los descarta el rerank, no están en el índice.
- **OPE-15**: 8 de 8 contra OPE-11, y 7 contra OPE-10, como predecía su registro (§3).
- **Un duplicado real, sólo anotado (NO se borra)**: `CLI-01_protocolo-esterilizacion-instrumental.txt` tiene DOS filas
  (`c4aef699` y `afade06c`), las dos de onedrive, a las 00:02 y 00:03, sin ningún análisis. No es de nuestra lista y no
  estorba.
- **Los controles que cuadran**: 20 filas de análisis, las 20 de documentos que siguen en el corpus, cero huérfanas;
  cero documentos con análisis y sin trozos; cero lápidas; y **9.900 créditos de 10.000, exactamente 20 análisis
  rápidos a 5**.

**Lo que viene después, sin empezar** (arquitecto): cambiar el id en las consultas, subir los diez documentos y una
tanda para tener línea base nueva. La reconstrucción es la ocasión de montar el corpus bien de una vez, porque ya no
queda línea base que proteger: los diez documentos MÁS los cuatro casos de Fable, **escritos ANTES de subir** y con el
registro al día, **y se sube una sola vez**. Las siembras y el 3.4 siguen esperando, ahora con más razón.
## ⚠️ PENDIENTE CON DISPARADOR: LO QUE LA PURGA NO BORRA (arquitecto, 26/10/2026)

**AÑADIR A `purgeOrganization` LAS TABLAS QUE HOY NO BORRA** (`documentation_gaps`, `learned_rules`, `document_tombstones`,
`agent_tasks`, `agent_conversations`, `agent_messages`). **DISPARADOR: ANTES DE QUE EXISTA LA FICHA COMERCIAL, NO DESPUÉS.**
Un argumento de privacidad que no se cumple no es un argumento flojo: es un problema, y si un cliente pide el borrado de
sus datos y eso sigue ahí, es un problema serio. Hoy quedan preguntas y respuestas, texto de reglas, nombres de fichero
y mensajes del agente (leído en el código por Code el 26/10; la salvedad, en `Modelo_De_Negocio.txt`). **No se hace
todavía: es código de producto y lo revisa el arquitecto cuando toque.**

## ⚠️ PENDIENTE CON DISPARADOR: UNA PUERTA QUE SE CAE POR TIEMPO BAJO CARGA NO ES UNA PUERTA (arquitecto, 29/10/2026)

**La decisión, sin abrirla ahora.** Van varias caídas por tiempo, bajo carga, entre `lib/pinecone/corpus-del-examen.test.ts`
y `lib/formatos-con-tablas.test.ts`; solas pasan en menos de un segundo (la deuda de las dos pruebas lentas está en la
sección 5). **El riesgo no es el rojo falso: es que, con rojos ambiguos, algún día pase un rojo DE VERDAD porque alguien
lo da por «el de siempre».** **DISPARADOR: el primer commit después de E3.** Entonces Code dice si es un tiempo fijo que
se puede subir o si hace falta separar esas pruebas de la puerta. Ahora no se toca.

**EL DISPARADOR SALTÓ (29/10, el primer commit después de E3), Y LO QUE DICE CODE**: es un **tiempo fijo que se puede
subir**, no hace falta separarlas. El límite es el `testTimeout: 15_000` general (`vitest.config.mts:113`), reloj de
pared. La prueba que cae, el control positivo de `corpus-del-examen.test.ts:236`, recorre y lee del disco `app`, `lib`,
`components` y `worker` enteros, y lo hace otra vez en cada `it` (`ficherosDeCodigo`, `:207`; `importadoresDe`, `:224`),
sin guardar nada. Cae sólo bajo carga: es espera de disco, no un cuelgue. `formatos-con-tablas.test.ts:49` ya lleva su
propio `timeout: 30_000`. La propuesta: leer el árbol una vez por fichero de prueba y darle un tiempo propio, como
`formatos`.
⚠️ *Corrección de Code, el mismo día, al medirlo*: aquí decía «sola pasa en menos de un segundo», y eso es sólo EN
CALIENTE (0,35 s). En frío, el fichero solo, la primera lectura del árbol tardó **11,4 s**. Ya lo decía la fila de las dos
pruebas lentas de la sección 5: la lentitud es de la primera pasada en frío.

**APROBADO Y HECHO (arquitecto, 29/10): EL DISPARADOR QUEDA CERRADO.**
- **EL ARREGLO ES LEER EL ÁRBOL UNA SOLA VEZ** (`arbolDeCodigo` en `corpus-del-examen.test.ts`): el primer caso que lo pide
  lo lee con su texto y los otros cinco lo reutilizan. Así se quita el trabajo de disco, que es la causa. Medido, el
  fichero solo: los cinco que reutilizan tardan de 4 a 10 ms.
- **EL MARGEN ES EL TIEMPO PROPIO**: `timeout: 30_000` en cada caso del censo, con la convención de `formatos`. Son 30 s, el
  doble del general y 2,6 veces la lectura en frío; con eso un cuelgue de verdad sigue dando rojo en medio minuto.
- ⚠️ **El límite, declarado**: ninguna prueba ve si se quita la caché, porque el censo da lo mismo y sólo tarda más. No
  lleva mutante.
- ⚠️ **PRIMERA RECAÍDA TRAS EL CIERRE (30/10, Code)**: una pasada de la suite dio dos rojos por tiempo a 30 s y tardó 77 s
  en vez de unos 40.
  - Uno fue `formatos-con-tablas` (CLI-12), que ya tenía su tiempo propio de 30 s.
  - El otro, **NUEVO**: `lib/analysis/tramo-de-cita.test.ts`, «LUGAR sobre el texto real de NOR-11 · la de 206». Nunca se
    había caído.
  - El censo de `corpus-del-examen`, el que se arregló ayer, no cayó.
  - Repetida sola, verde, en 38 s.
  No se toca nada; se anota porque el riesgo escrito arriba («algún día pasa un rojo DE VERDAD porque alguien lo da por
  "el de siempre"») es justo éste: **el segundo rojo no era «el de siempre».**
- ⚠️ **SEGUNDA RECAÍDA, el mismo 30/10 (Code)**: un rojo por tiempo a 60 s en un arnés,
  `claude/arneses/pglite-fuera-del-producto.test.ts` («ningún fichero fuera de claude/arneses/ la importa»). Es otro censo
  que lee el repositorio entero del disco, el mismo patrón que tenía `corpus-del-examen`. Ocurrió justo después de
  veintiocho mutantes y de casi una hora de disco ocupado. Repetida sola, verde (2120 y 129). Ya van tres pruebas
  distintas en un día: `formatos`, `tramo-de-cita` y ésta. No se toca nada.
- ⚠️ **PENDIENTE CON DISPARADOR (arquitecto, 30/10; anotado, sin abrir): LAS TRES PRUEBAS QUE SE CAYERON POR TIEMPO HOY.**
  El arreglo que propone el arquitecto ya está inventado en `corpus-del-examen`: leer el árbol una vez. **DISPARADOR: el
  primer commit después de medir la línea base. Ahora no se toca.**
  ⚠️ *Code, leído en las tres*: sólo `pglite-fuera-del-producto` es un censo que lee el repositorio entero, y a ésa el
  arreglo le vale. Las otras dos leen otra cosa:
  - `formatos-con-tablas` extrae con `extractSegments` cada documento real de `corpus-pruebas/`, con PDF y Word;
  - `tramo-de-cita` extrae un documento real de `corpus-pruebas/`.
  Su coste es la extracción de documentos, no el recorrido del árbol, y «leer el árbol una vez» no lo toca. Cuando salte
  el disparador, esas dos necesitan otro arreglo; por ejemplo, extraer una vez por fichero de prueba.
  ⚠️ **Y EL ARREGLO DEL 29/10 RECAYÓ (Code, 01/11)**: el control positivo de `corpus-del-examen`, el censo que ya lee el
  árbol una vez, agotó sus 30 s propios en una pasada lenta de la suite (79 s en vez de unos 40). Repetida sola, verde. El
  margen de 30 s (2,6 veces la lectura en frío medida a solas) lo eligió Code, y esta vez no bastó: la lectura en frío
  bajo la carga de la suite entera no estaba medida. Entra en el mismo disparador. No se toca.
  ⚠️ **TERCERA RECAÍDA (Code, 02/11)**: `pglite-fuera-del-producto` agotó sus 60 s en la suite entera (67 s), después de
  una tarde de mutantes. Sola, verde en menos de un segundo; la suite repetida entera, verde (2127 y 160). Y **EL DISPARADOR
  YA SE CUMPLIÓ**: la línea base se midió el 31/10 y desde entonces ha habido muchos commits sin abrir esto. Lo decide el
  arquitecto; Code no lo toca.
  ⚠️⚠️ **DECISIÓN DEL ARQUITECTO (02/11): SE ABRE, PERO NO AHORA, Y CON UN DISPARADOR QUE NO PUEDE ESCURRIRSE**: el primer
  commit después de puntuar la tanda del verificador nuevo, **y si eso no ha ocurrido el 05/11, entonces el 05/11, pase lo
  que pase**. Su disparador ya venció dos veces, y diferirlo una tercera es como la deuda se vuelve permanente.
  - **Se abre SÓLO la que recae, `pglite-fuera-del-producto`.** `formatos-con-tablas` y `tramo-de-cita` quedan aparte:
    tratar las tres como una clase, cuando sólo una es un censo del repositorio, ya fue un error.
  - **El objetivo NO es «que vaya más rápido»: es QUE UN FALLO DE TIEMPO NO PRODUZCA UN ROJO QUE APRENDAMOS A IGNORAR.** Ése
    es el daño real, no los 67 segundos.
  ⚠️ **CUARTA RECAÍDA (Code, 02/11, 22:39)**: la misma prueba, 73 s, en la suite de un commit sólo de documentos. Repetida la
  suite entera, verde (2127 y 167). No se toca: tiene su disparador con fecha (el primer commit después de puntuar la tanda,
  o el 05/11).
  ✅ **RESUELTO EL 03/11 (`075f8083`): `pglite-fuera-del-producto` VA A SU PROPIO PASO, `censos`, ENTRE LA SUITE Y LOS
  ARNESES.** No se le subió el tope: se le quitó la competencia. Las cifras, el diagnóstico y las comprobaciones, en el mensaje
  del commit y en el comentario de `vitest.config.mts`.
  - **Lo que protege**: que ningún fichero fuera de `claude/arneses/` importe PGlite (`pglite-fuera-del-producto.test.ts:31`).
    Es lo único que lo vigila, y PGlite es `devDependency`, que Vercel instala para compilar.
  - **El diagnóstico, corregido por el arquitecto con su nombre**: había escrito «la prueba no está rota, está en el filo del
    tiempo». **Es más grave: con 46,302 s en una ejecución VERDE sobre un tope de 60, no visita el filo, VIVE en él, al 77,2 %
    del tope. Un verde al 77 % del tope no es información, es suerte.**
  - **El denominador**: 4 rojas por tiempo de 37 ejecuciones guardadas (10,8 %, Wilson del 4,3 al 24,7 %), y no repartidas:
    0 de las 19 primeras frente a 4 de las 18 últimas, Fisher exacto bilateral p = 0,046 (aritmética del arquitecto,
    comprobada por Code). ⚠️ **No es el número entero**: las 37 son las salidas guardadas del 01/11 a las 16:56 al 03/11 a las
    09:47; la recaída del 30/10 es de otra sesión y su denominador no consta; y las ejecuciones de una sola prueba no cuentan.
  - **La predicción que sale de ahí (arquitecto)**: el deterioro no es ruido y tiene su mecanismo medido, los arneses
    crecieron. **ESTO SE AGRAVA SOLO CADA VEZ QUE SE AÑADE UN ARNÉS.** Es lo que descarta subir el tope: 180 s compran tiempo
    hasta el siguiente arnés, no lo arreglan.
  - ~~**Commit 2: `corpus-del-examen` al mismo proyecto.**~~ **RETIRADO POR EL ARQUITECTO, POR LA MEDICIÓN DE CODE.** Sola, en
    frío y sin competencia, su primera prueba de censo tarda **19,5 s contra su tope propio de 30** (el fichero entero, 34,1 s;
    en caliente, 2,3 s). Las tres razones, de más a menos fuerte: (1) moverla haría que un problema real PARECIERA arreglado,
    porque el paso de censos llega caliente y ahí sale impecable; (2) no es la misma enfermedad: 19,5 s en frío y a solas
    frente a los 5,6 del censo de PGlite, y quitar la competencia es la cura de aquél, no de éste; (3) metería competencia en
    el paso creado para quitarla, y `--maxWorkers=1` no lo salva, porque el tope de vitest es por prueba y no por paso.

**REGISTRO, 29/10/2026 (sólo registro; no se reescribe ningún commit)**: el mensaje del commit `142a6930` («F-130: el
segundo mensaje de Fable tras los prompts…») dice «Gates: npm test (suite 2115, arneses 117)», y **en ese momento no lo
había pasado**. La suite y el commit iban en la misma orden, contra la regla («Un rojo no puede pasar en silencio», en el
protocolo), y el commit se hizo con un rojo: el fallo por tiempo de `corpus-del-examen` («⚠️ CONTROL POSITIVO — el censo
SÍ ve imports cuando los hay», 15 s) bajo carga. **Repetida sola, la suite salió verde: 2115 tests y 117 de arneses.** El
commit sólo toca dos ficheros `.md`. Es el mismo trato que `d46990eb` dio a la fecha mal puesta: se deja escrito en un
commit aparte, no se reescribe.

## PENDIENTE PARA DESPUÉS DEL MVP: LA SINCRONIZACIÓN DE DRIVE DURANTE LA ACTIVACIÓN (arquitecto, 23/12/2026, 09:45)

**El hueco** (leído en el código, no medido). `swapDocumentVectors` (`lib/document-swap.ts`) comprueba que la versión en
espera es la analizada y después la activa en varios pasos. Si la sincronización (`app/api/drive/sync/route.ts`) guarda otra
versión del mismo documento en esos segundos, reutiliza la generación de la que se está activando, y pueden quedar mezcladas.

**La idea del arquitecto, a valorar:** que la activación tome el bloqueo que ya mira la sincronización (`checkUploadLock`).
**Lo que ve Code:** tal cual no basta, por dos razones.
1. `checkUploadLock` no frena al propio usuario que tiene el bloqueo, y quien analiza y quien sincroniza pueden ser el mismo.
2. La sincronización lo mira una vez, al empezar: una que ya está en marcha no se entera.

Haría falta un bloqueo que frene también al mismo usuario, y que la sincronización lo mire antes de escribir cada documento.

**Estimación de Code:** menos de una hora suya, casi toda de comprobaciones, más un SQL del director si el bloqueo
necesita columna propia.

## ⚠️⚠️ EL PENDIENTE PRINCIPAL, POR ENCIMA DE TODO LO DEL 3.4 (arquitecto, 30/10/2026): EL TAMAÑO DEL PROBLEMA NUNCA SE HA MEDIDO

**El «2 de 7» de D con la lista abierta, el número que define el problema entero de F-130, es de SIETE tiradas.** Al 95 %
es compatible con una tasa real **del 8 % al 64 %** (Wilson), o del 4 % al 71 % (exacto). El arquitecto había escrito
«entre el 15 % y el 50 %», y Code lo corrige. **Llevamos una semana resolviendo un problema cuyo tamaño no conocemos.**
**Lo siguiente es MEDIR LA LÍNEA BASE**: veinte análisis reales de NOR-10, con la cuenta de D hecha por una consulta y no
a ojo. El procedimiento, el coste y la consulta se plantean ANTES de pedírselo al director.
- **La consulta está hecha**: `SQL_34_05_d_por_pasada.sql`, sólo lectura y PENDIENTE DE EJECUTAR, con arnés y 28 mutantes
  en rojo.
- **El orden**: primero su CONTROL POSITIVO, sobre las siete pasadas de la segunda tanda, la del 28/10 de 08:21 a 08:30 de Madrid (aquí decía «27/10», corregido el 30/10). Tiene que
  reproducir el «2 de 7» puntuado a ojo; si no, se separa la consulta mal hecha de la puntuación mal hecha. Y declara qué
  parte de la señal murió sin texto.
- **NO SE LANZA NINGÚN ANÁLISIS hasta que el control esté en verde y el arquitecto lo vea.**
- ⚠️⚠️ **EL ENUNCIADO DEL PROBLEMA, que SUSTITUYE A TODAS LAS FORMULACIONES ANTERIORES** (redacción de Code, que el arquitecto toma
  literal el 01/11): «En NOR-10 ↔ CLI-12, con 21 pasadas por caso, el sistema encuentra las tres contradicciones de dato
  sembradas (A, B y C) las 21 veces, y la inferencial (D) 3 de 21, el 14 %.»
  - **Por qué no la del arquitecto, con su nombre**: la suya, «EL SISTEMA ENCUENTRA EL 100 % DE LAS CONTRADICCIONES DE DATO
    Y EL 14 % DE LAS INFERENCIALES», GENERALIZABA DE CASOS A CLASES (tres de dato y una inferencial, en una pareja y un
    corpus). Es la regla que él mismo escribió el 30/10. Se escribió aquí el 31/10, con la nota de Code al lado, y queda
    sustituida, no borrada. Su texto está arriba, en esta misma frase, y en la medida.
  - Es la línea base por hallazgo de `SQL_34_06`, ejecutada y archivada: **A, B y C, 21 de 21; D, 3 de 21**. Su control
    positivo, en verde: D reproduce a `SQL_34_05`.
  - ⚠️ *Code, al lado*: son tres casos de dato y uno inferencial, en una pareja y un corpus. La forma que sostienen los
    datos es «en NOR-10 ↔ CLI-12, A, B y C salen 21 de 21 y D 3 de 21». El quinto, de dato bajo otro nombre, no está
    medido. *(01/11: medido en NOR-11 ↔ CLI-12, entre 5 y 9 de 13, con los cuatro agujeros resueltos por SQL_34_07; la tabla de la semana 0, más abajo.)*
  - **Lo que no se infla (arquitecto)**: A, B y C sin especie es lo correcto, por contrato. El hallazgo de la especie
    sigue siendo **«0 de 3», el de D, no «0 de 66»**.
  - **A se cita SIEMPRE por §2.1** (21 de 21, NOR-10·2; ninguna por la segunda frase de §2.4). Eso no separa a A y a D en
    la pasada 2, porque el enumerador forma parejas de trozos y NOR-10·4 ↔ CLI-12·3 lleva A dentro por su texto. **Pero
    abre un requisito**: la pasada 2 encontraría A con otra cita, y la desduplicación por posición de cita la publicaría
    dos veces. El filtro de lo cubierto, o la desduplicación, tiene que reconocerla como la misma. Al plan.
    **CONFIRMADO POR EL ARQUITECTO (01/11)**, y su lectura queda retirada:
    - Que A se cite por §2.1 la separa de D EN LA PASADA 1, no en la 2. El enumerador empareja trozos por su texto, y
      NOR-10·4 lleva dentro la segunda frase de §2.4, que expresa A.
    - **Por eso la medición del 90 % conserva su sentido**: midió la pareja tal como la entregará el enumerador.
      *(04/11: esa pareja es §2.4 ↔ §3.1, el permiso contra el principio, NO la D sembrada (§2.4 ↔ §3.5), y el 36 de 40 se
      contó con una regla laxa. Ver `Predicciones_34_Conflicto_Normativo.md`, «EL 90 % NO ES LA D SEMBRADA».)*
    - Lo que cambia es qué significa «A dentro»: no es la A que el producto publica, sino la A que vive en ese trozo.
  - **La línea base del quinto, siguiente y gratis**: 13 pasadas de NOR-11 el 28/10, de 08:33:20 a 08:55:12. **La ventana
    está COMPROBADA contra la lista sin ventana**, archivada en la medida: de 08:30 a 09:00 del 28/10, esperado 13,
    documento `'NOR-11'`. En esa media hora sólo están ésas, y son las únicas de NOR-11 con el prompt de hoy.
    ✅ **MEDIDA (01/11), archivada literal en la medida y comprobada con script.** Reproduce el «hallado 5 de 13,
    etiquetado 1 de esas 5» de la consulta F-130: es su control positivo.
    **Era un SUELO y no una tasa** (arquitecto, 01/11, sobre la frase de Code «no hay ninguna pasada sin el quinto que
    esté limpia»), hasta que `SQL_34_07` resolvió los cuatro agujeros: abajo.
  - ⚠️ **EL QUINTO NO ESTÁ EN NINGÚN REGISTRO DE SIEMBRA, Y NO ES SOSPECHOSO: NOR-11 ↔ CLI-12 NO ES UNA PAREJA SEMBRADA**
    (pregunta del director; respuesta del arquitecto, comprobada por Code el 01/11). `corpus-pruebas/SIEMBRA_corpus_ampliado.md`
    cubre NOR-10 ↔ CLI-12 (A, B y C sembradas; D, §7 y §8 halladas sin sembrar), el Excel OPE-10 ↔ OPE-11 y, en su §6,
    NOR-10 ↔ CLI-13 (no sembrado). `corpus-pruebas/SIEMBRA_caso_control.md` cubre NOR-11 ↔ CLI-13: PLAZO, LUGAR y
    NEGACIÓN CATEGÓRICA (la del contenedor negro). Ninguno nombra la pareja NOR-11 ↔ CLI-12 (`grep` de las dos en los
    ocho `SIEMBRA_*.md`: cero). **El quinto cae en un cruce que nadie sembró.** Si se registra como hallazgo real, lo
    decide el arquitecto (pendiente, abajo).
  - ⚠️⚠️ **LA SEMANA 0, CERRADA (arquitecto, 01/11).** Cada fila, con su pareja, su ventana y su DENOMINADOR. Un
    negativo limpio es una pasada sin el caso, con «discarded» guardado (o con el agujero resuelto como cero real por
    `SQL_34_07`) y sin muertos sin texto en la pareja:

    | Caso | Pareja | Pasadas | Hallado | Negativos limpios | «No sé» | La etiqueta |
    |---|---|---|---|---|---|---|
    | A | NOR-10 ↔ CLI-12 | 21 (30-31/10) | 21 de 21 | — | — | sin especie, por contrato |
    | B | NOR-10 ↔ CLI-12 | 21 (30-31/10) | 21 de 21 | — | — | sin especie, por contrato |
    | C | NOR-10 ↔ CLI-12 | 21 (30-31/10) | 21 de 21 | — | — | sin especie, por contrato |
    | D | NOR-10 ↔ CLI-12 | 21 (30-31/10) | **3 de 21, hasta 4 de 21** | 17 | 1 (la pasada 8, un muerto sin texto) | 0 de 3 con la etiqueta |
    | el quinto | NOR-11 ↔ CLI-12 | 13 (28/10, 08:30-09:00) | **entre 5 y 9 de 13** | 4 (la 1, la 2, la 7 y la 8) | 4 (la 4, la 6, la 10 y la 11, un muerto sin texto cada una) | 4 de 5 bien (sin etiqueta) y 1 mal |

    - **D** (recuento de Code, 01/11): 3 + 17 + 1 = 21; la cota es la pasada 8, donde D pudo morir sin dejar texto.
    - **El quinto**: `SQL_34_07` (ejecutada el 01/11, salida literal en la medida, control positivo 9 de 9) da las cuatro
      pasadas sin «discarded» como CERO REAL, con el juicio «sin_relacion · solape 0 %»: el juez no vio relación y no
      emitió nada. Pasan a negativos limpios. **5 hallados, 4 negativos limpios, 4 «no sé»: entre 5 y 9 de 13.**
    - **LAS CUENTAS** (Wilson al 95 % y Fisher exacto bilateral, con las dos correcciones de Code que acepta el arquitecto;
      la tabla entera, en la medida):
      - D, 3 de 21: del 5 % al 35 %. El quinto, del 18 % al 64 % a 5 de 13, y del 42 % al 87 % a 9 de 13.
      - **Si un caso es peor que el otro, NO SE PUEDE AFIRMAR NI NEGAR**: depende de los cuatro «no sé», y ninguna
        consulta los puede atribuir. A 5 de 13, p = 0,21; a 6 de 13, p = 0,057; a partir de 7 de 13, la diferencia con
        D sí es significativa.
      - **Los dos están por debajo de A, B y C, sin el «muy»**: el quinto a 9 de 13 frente a 21 de 21 da p = 0,015, y la
        diferencia se afirma, pero los intervalos se tocan (87 % y 84,5 %).
    ✅ **LA PREMISA ESTÁ VERIFICADA (02/11): «EL JUEZ TIENE LOS DOS DOCUMENTOS ENTEROS DELANTE», 34 DE 34.**
    `SQL_34_08_lo_que_recibio_el_juez.sql`, ejecutada por el director, salida literal en la medida, comprobada con
    script por Code: en las 21 pasadas de D y en las 13 del quinto, **los dos documentos enteros** (NOR-10 66.801 de
    66.801, NOR-11 14.704 de 14.704, CLI-12 55.135 de 55.135), régimen `pareja_entera`, dejó fuera false / false, **55 de
    55 trozos de CLI-12, con el §4 (trozos 7 a 9) y el §6.2 (trozo 13) dentro todas las veces**. Control positivo en verde,
    con las tres cifras medidas por Code el 02/11, y las 34 horas coinciden con las de `SQL_34_06`. (Del 01/11 al 02/11
    estuvo marcada como sin verificar: el código lo daba por hecho y sólo se había medido en otras tandas.)
    ⚠️ **LOS NÚMEROS DE TROZO DE ESTA FRASE NO ESTÁN VERIFICADOS (Code y arquitecto, 03/11).** «trozos 7 a 9» y «trozo 13» van
    ESCRITOS A MANO en `SQL_34_08` (sus líneas 23 y 163): la consulta no los saca de la base, y salen del troceado local de
    Code y de la siembra. **Lo que NO toca**: la premisa se apoya en las cuentas de caracteres y de trozos (55 de 55, 55.135 de
    55.135); si el documento entró entero, sus apartados entraron, y «el fallo no está en buscar ni en entregar» aguanta
    intacta. **Lo que SÍ toca**: el número de trozo de cada apartado, y con él el paso 3, donde el número de trozo selecciona
    el texto que se mide. De ahí el ensayo de la herramienta, que lee el trozo de la base y comprueba su frase.
    ⚠️⚠️ **LA SEMANA 0, CERRADA CON ESO (arquitecto, 02/11): EL FALLO NO ESTÁ EN BUSCAR NI EN ENTREGAR, ESTÁ EN
    PREGUNTAR.** El juez tuvo delante, entero, todo lo que hacía falta en las 34 pasadas, y aun así D sale 3 de 21 y el
    quinto entre 5 y 9 de 13.
    ⚠️⚠️ **EL ÚNICO CASO DÉBIL MEDIDO CON NÚMERO FIRME ES D.** La CLASE del quinto, «el mismo dato bajo otro nombre», se
    establece leyendo sus frases y no depende de la tasa. La tasa ya está acotada, entre 5 y 9 de 13, y no se puede
    comparar con la de D.
  - **El hueco del control 6, RESUELTO (01/11)**: `discarded` se omite cuando está vacío (`judge.ts:602`, `:969`;
    `pipeline.ts:717`) y cuando el juez falla (`judge.ts:1017`). `SQL_34_07_el_agujero_de_discarded.sql` los separa
    (probada en PGlite: 7 pruebas, 32 de 32 mutantes en rojo). **Ejecutada con el quinto: los cuatro, cero real.** Es
    CONTROL PERMANENTE (`claude/Protocolo_Harness_Tasas.md`).
  - **El punto 3, el requisito AMPLIADO (arquitecto, 01/11)**: el lado de NOR-11 es la misma frase, palabra por palabra,
    en las cinco pasadas; lo único que cambia es la frase de CLI-12 que se cita: «…no como auditor de su propia área» en
    la 3 y la 5, «…personal ajeno al área auditada…» en la 9, la 12 y la 13. Las dos están en CLI-12 §6.2, trozo 13.
    **La desduplicación tiene que reconocer el mismo hallazgo citado desde DOS FRASES DEL MISMO TROZO, no sólo desde
    trozos distintos** (el caso de A). Y la duplicación dentro de una pasada es **compatible con lo observado en la pasada
    12**: publicó el quinto y además tuvo un muerto sin texto, que podría ser una segunda emisión del quinto por la otra
    frase. No es un riesgo teórico ni un hecho. (El arquitecto había dicho que «no pasó nunca en las 13», y lo corrige él.)
  - ⚠️⚠️ **LA PARTICIÓN, REESCRITA (arquitecto, 01/11, con el glosario verificado por Code; y corregida el mismo día por el
    dato de Code de que el §4 nunca se cita): D Y EL QUINTO SON DOS FRONTERAS DISTINTAS.**
    ⚠️⚠️ **LA IDEA DE «CLASE» MUERE ENTERA (arquitecto, 02/11).** Con la retirada del glosario no queda NINGUNA propiedad
    compartida entre D y el quinto. No es «escrito frente a no escrito», porque el modelo no usa lo escrito. **Dos casos,
    dos fronteras, los dos por debajo del 100 %, y nada más.**
    - **D: deducir lo que nadie escribió.** Una permisión contra un principio (F-129, `claude/consultas-fable/INDICE.md:197`).
    - ⚠️⚠️ **RETIRADA DEL ARQUITECTO, con su nombre (01/11)**: retira «el paso está escrito en el glosario y lo que el
      sistema no hace es usar el glosario». En las cinco pasadas en que salió el quinto, la cita de CLI-12 fue siempre
      de §6.2 y nunca del §4: **EL MODELO ENCUENTRA EL QUINTO SIN USAR EL GLOSARIO**, equiparando «revisar el
      cumplimiento» con «auditoría interna» por su cuenta. **Lo correcto: EL GLOSARIO NO ES EL PASO QUE FALTA, ES LA
      CORROBORACIÓN QUE UN REVISOR HUMANO USARÍA.**
    - **El quinto: reconocer que dos nombres son la misma actividad, cosa que el modelo hace por su cuenta entre 5 y 9 de 13
      veces; el glosario lo corrobora.** (Antes de la retirada ponía: «aplicar una definición vinculante que sí está
      escrita, y que tiene una excepción».) CLI-12 §4 define la
      auditoría interna como «revisión sistemática y planificada de un proceso, realizada por personal de la propia
      organización, con el fin de verificar su cumplimiento y detectar oportunidades de mejora». Declara las definiciones
      «vinculantes para la interpretación de cualquier otro documento del sistema de calidad de Dentavia». NOR-11 §10.5
      encaja cláusula por cláusula. Y NOR-11 §11 se remite a CLI-12 como el manual «que establece el enfoque de auditoría
      aplicable a este proceso» (pieza encontrada por Code). Textos literales y trozos, en la medida.
    - **Sigue siendo un caso de dato**: quién revisa o audita este proceso, el coordinador propio o «siempre personal
      ajeno al área». El glosario es lo que une los dos nombres de la actividad. El nombre de la familia es de F-92
      (`INDICE.md:194`; F-92 lo dijo para tablas, `F-92.md:238`), y llevarlo a la prosa es nuestro.
    - **LA LECTURA CONTRARIA ES DEFENDIBLE, Y LA CLÁUSULA NO DECIDE LIMPIAMENTE** (Code; el arquitecto la acepta y retira
      «tiene que pelear contra el propio manual»). La cláusula que arbitra prevalece «sin perjuicio de que el protocolo
      operativo mantenga su propia terminología técnica específica para la ejecución diaria del proceso». El §6 da a las
      auditorías calendario, tipos e informe, y §10.5 no tiene nada de eso. Y la definición, al pie de la letra,
      convierte en auditoría cualquier supervisión periódica.
    - ⚠️ *Lo que no consta* (Code): en las cinco pasadas en que salió el quinto, la cita de CLI-12 es de §6.2, nunca del
      §4. No se sabe si el juez lo halló POR el glosario.
    - ✅ **EL DATO QUE CIERRA LA RETIRADA (arquitecto, 02/11, sobre `SQL_34_08`)**: el §4 estuvo delante del juez las 13
      veces, entero y en todas, y en las 5 en que publicó el quinto la cita de CLI-12 fue siempre de §6.2. **No es que no
      pudiera verlo: lo tenía y no lo usó.**
    - **LA REDACCIÓN: NO SOBREVIVE NINGUNA DE LAS DOS** (arquitecto, 01/11). La original de Code decía «por debajo de la
      mitad» y «lado débil»; la nueva, «no tiene tasa». Con el quinto entre 5 y 9 de 13, la primera no vale (9 de 13 es
      el 69 %) y la segunda ya no es verdad. **La que queda, con el intervalo y sin adjetivos**: «En los cinco casos
      medidos (dos parejas, un corpus), A, B y C, en que los dos documentos nombran el mismo dato con las mismas
      palabras, salen 21 de 21. D, deducir del principio que el permiso lo vulnera, sale 3 de 21, hasta 4 de 21. El
      quinto, reconocer que «revisar trimestralmente el cumplimiento» y «auditoría interna» son la misma actividad (lo
      que el §4 de CLI-12 corrobora), sale entre 5 y 9 de 13. No se puede afirmar ni negar que uno de los dos últimos sea
      peor que el otro.» *(Corregida el 01/11 con la retirada de arriba: decía «aplicar la definición vinculante de
      auditoría interna del §4 de CLI-12».)*
    - Y se retira «la superficie no basta», que sólo estuvo en los mensajes del arquitecto.
  - ⚠️⚠️ **DECISIÓN DE PRODUCTO DEL ARQUITECTO, con su nombre (01/11): EL QUINTO ESTÁ EN EL LÍMITE DE LO QUE MERECE LA
    PENA PERSEGUIR, Y PERSEGUIRLO PUEDE EMPEORAR EL PRODUCTO.** Tres motivos:
    1. Tiene dos lecturas defendibles, y la cláusula que debería arbitrar trae una excepción que apoya a la contraria.
       Si un revisor humano competente puede discrepar, el producto no debería afirmarlo.
    2. El mecanismo que encadena glosario, cláusula y referencia cruzada ES EL MISMO que produce falsos positivos
       razonados. Y la definición del §4 es tan amplia que convierte cualquier supervisión periódica en auditoría: eso
       reabre F-125 y F-126.
    3. El dolor del cliente son las contradicciones que un humano vería, del tipo de A, B y C.
    **CONSECUENCIA: NO SE CONSTRUYE NINGÚN MECANISMO CUYO OBJETIVO SEA CAZAR CASOS COMO EL QUINTO.** El quinto se queda
    como guarda de no regresión, y nada más.
    **IDEA DE PRODUCTO, SIN ESPECIFICAR NI CONSTRUIR (arquitecto, 01/11)**: para casos así, en vez de afirmar la
    contradicción, un ESCALÓN DISTINTO que diga «esto puede chocar según la definición vinculante del §4, que tiene una
    excepción: decide tú», con las dos lecturas y la cláusula entera citada.
  - ✅ **REGISTRADO (decisión del arquitecto, 01/11)**: el quinto es el §9 de `corpus-pruebas/SIEMBRA_corpus_ampliado.md`,
    «· NO SEMBRADO», con su pareja en el encabezado, los pasajes literales, las dos lecturas con los tres argumentos de
    la contraria y el dato de que el §4 nunca se cita. Y una línea al principio del fichero: contiene hallazgos no
    sembrados de más de una pareja.
  - **PENDIENTE CON DISPARADOR: LA PREGUNTA 1 A FABLE (arquitecto, 01/11)**, que sale de la adenda porque iría sin ejemplo
    medido, y eso es lo que el director prohibió: «¿Cuál es la unidad de comparación correcta cuando la pieza que decide
    si hay contradicción no está en ninguna de las dos cosas que se comparan?». **Su disparador es el paso 3 del plan**,
    la pregunta cerrada sobre la pareja del quinto: si sale cerca del 90 %, la pareja le basta y la pregunta no tiene
    caso; si se cae, tiene su ejemplo medido y va a Fable.
  - **LAS CLÁUSULAS DE PRELACIÓN DEL CORPUS, buscadas por Code (02/11)** en los 20 documentos del repositorio (la
    organización tiene 45): entre documentos, CLI-12 §4, CLI-12 §12.9 (el comité decide cuál prevalece cuando un protocolo y
    el manual difieren) y NOR-11 §11 (frente a CLI-13, «prevalece siempre el criterio de NOR-11»: la pareja del caso de
    control). Entre personas, CLI-12 §3.4. CLI-12 §4 NO es la única. Y una cuarta que la búsqueda por vocabulario no cazó:
    CLI-13:17, «No sustituye a NOR-11…» (el número es una cota inferior). Literales, en la medida.
    **¿LA USA EL PRODUCTO? (Code, 02/11, sobre lo archivado)**: ninguna etapa del pipeline busca cláusulas de prelación
    (censo con grep, en la medida). En el examen del 27/09, cinco pasadas de NOR-11: 1 hallazgo publicado con CLI-13 (no
    sembrado) y 0 que la mencionen; pero las cinco publicaron un SOLAPAMIENTO que la describe («NOR-11 es el protocolo
    normativo y CLI-13 es su traducción práctica…»): el producto la VE y la lee como algo compartido, no como lo que
    resuelve. En las diez pasadas del 06 al 08/10 (B.357), ninguno de los temas de las 13 contradicciones la menciona
    (las citas no están archivadas). Lo posterior no se ha mirado. La casa la tenía escrita desde el 27/08 como RIESGO, «la
    coartada jerárquica» (`SIEMBRA_caso_control.md` §C.1); leerla como recurso para RESOLVER es del arquitecto (02/11).
    **LA LECTURA (arquitecto, 02/11)**: no falta extraerla, **falta el cable** entre el solapamiento y la contradicción; y
    «se complementan» ya es media coartada jerárquica. Medido sólo para NOR-11 y CLI-13, y sin campo libre en el hallazgo
    publicado donde poner la cláusula (detalle en la medida).
  - **PENDIENTE CON DISPARADOR (arquitecto, 01/11)**: el glosario de CLI-12 está verificado con el código de la indexación
    sobre `corpus-pruebas/`, no contra el texto guardado en la base. Se verifica en la base **el día que algo se apoye en
    el glosario**.
  - ⚠️⚠️ **EL ERROR DE CLASE DEL QUINTO, TRES OCURRENCIAS Y NO DOS (arquitecto, 02/11, con su nombre)**: 24-25/10, 28/10 y
    01/11. **LA DEL 28/10 ES LA PEOR DE LAS TRES, PORQUE ES LA ÚNICA QUE SALIÓ DE CASA Y CONTAMINÓ UN DICTAMEN AJENO**: la
    consulta F-130 le presentó el quinto a Fable como de la familia de D, y el dictamen se apoyó en eso. La encontró Code
    al comprobar el nombre del caso para la adenda (abajo). La adenda del 02/11 lo corrige ante Fable y le pide que diga
    qué más de su dictamen cae con la corrección.
  - ⚠️ **REINCIDENCIA DEL ARQUITECTO, con su nombre (01/11): la clase del quinto, mal por SEGUNDA vez** *(así se escribió el
    01/11; desde el 02/11 son tres, arriba)*. La primera, del
    24-25/10: lo presentó como un `norma_contra_norma`, y la lectura corregida está más abajo en este fichero, fechada
    «arquitecto, 25/10». La segunda, hoy: la partición «dato / cumplimiento» volvía a sacar el quinto del dato.
    ⚠️ *Code, 02/11*: entre las dos hay una aparición más, sin registrar hasta hoy. La consulta F-130 del 28/10, posterior a
    la corrección del 25/10, presentó el quinto a Fable como «la forma FÁCIL de la misma familia» que D («Mismo sujeto,
    mismo verbo, mismo objeto, modalidad opuesta»; `claude/consultas-fable/F-130_2026-10-28_que-decide-lo-que-un-juez-escribe.md:86`),
    y el dictamen se apoyó en eso («tiene superficie y marcador; debería salir más», `:190`). La adenda del 02/11 lo
    corrige ante Fable.
    **El archivo primario, en este repositorio, es este fichero, con su fecha «arquitecto, 25/10».** El que cita el
    arquitecto, `claude/Medida_F312_La_Regla_Del_Sujeto_24-10-2026.md`, es un documento del proyecto de Claude, no un
    fichero del repositorio, y Code no lo tiene ni lo tendrá. **Su §5.1, como lo pegó el arquitecto el 01/11, literal**:
    > «5.1 · El hallazgo de las auditorías: NO es un conflicto normativo»
    > «En la primera versión de este archivo lo presenté como un norma_contra_norma, y estaba mal. Lo cité con una
    > elipsis que se comía exactamente la parte en negrita, que es la que nombra la figura que audita — y nombrarla lo
    > acerca a un conflicto de dato: quién revisa, el Coordinador de la propia clínica o el de otra. Mi elipsis recortaba
    > la evidencia contra mi propia lectura. LO VIO CODE.
    > La lectura corregida, y no afirmo más de lo que se ve: con las dos frases enteras, esto se lee como el mismo dato
    > con dos valores, no como una permisión contra un principio. Lo que lo hace difícil no es un paso de razonamiento
    > normativo, sino reconocer que "revisar trimestralmente el cumplimiento" y "auditoría interna" son la misma
    > actividad.
    > Y eso lo coloca en otra familia, que la casa ya conoce: la del "mismo dato bajo otro nombre", que es lo que
    > dictaminó F-92 (según su línea del INDICE.md de las consultas). No es la frontera del F-129; es una frontera
    > vecina.
    > Sigue yendo a la consulta siguiente, pero por este otro motivo: dice que la especie conflicto_normativo tendrá que
    > distinguirse de DOS vecinos, no de uno. Sale 1 de 5, y el juez emitió algo en esa pareja en 4 de 5 con dos
    > descartados por el verificador.»
    **La primera caza fue de Code**: el documento del proyecto dice «LO VIO CODE». Code había escrito aquí, sin ese texto
    delante, que eso no constaba en ningún sitio; con el texto, consta, y se corrige. La línea de F-92 a la que remite el
    original existe (arriba, en la partición).
- ✅ **MEDIDA (30-31/10), las dos salidas archivadas literales en la medida y comprobadas por Code:**
  - **El control positivo, en verde**: reproduce el «2 de 7 · con la etiqueta: 1» de la segunda tanda, que era la
    puntuación a ojo del arquitecto.
  - **LA LÍNEA BASE: «NOR-10 ← CLI-12, D, 3 de 21»**, el 14 %; **«3 o 4 de 21»** con la cota sin texto, que es 1, en la
    pasada 8. Intervalo de Wilson al 95 %: del 5 % al 35 %.
  - Las tres D citan el permiso contra el principio de §3.1, y las tres van **sin especie**.
  - El director corrió 21 con el esperado en 20, y el control lo marcó en rojo; el número se queda.
- **LO QUE SE ESCRIBE, con las tres correcciones de Code aceptadas por el arquitecto:**
  - El problema es real.
  - **«El 2 de 7 era optimista» no se puede afirmar** (p = 0,574): ahora hay un número con intervalo.
  - **El 14 % (el producto entero) y el 90 % (la herramienta, sin puerta ni verificador) son condiciones distintas.** El
    Fisher (p = 5,58 × 10⁻⁹) demuestra que la pregunta cerrada ENCUENTRA D mucho más de lo que el producto la PUBLICA,
    no que una pasada 2 la publique: el 90 % es un techo. El arquitecto, con su nombre: es la regla que escribió ayer,
    incumplida en el mismo mensaje en que la daba por aprendida; cuarta vez en dos días.
    *(04/11: y la regla de cuenta TAMPOCO era la misma: el 36 de 40 se contó con un ancla sola y sin veredicto, y los 3 de
    21 con `SQL_34_06`. Los dos números se citaron por el §3.1; ninguno es la D sembrada, §2.4 ↔ §3.5. Ver
    `Predicciones_34_Conflicto_Normativo.md`, «EL 90 % NO ES LA D SEMBRADA».)*
  - Medido para un hallazgo, una pareja y un corpus.
- **LA JUSTIFICACIÓN PARA CONSTRUIR, al lado de la anulación**: hay un hueco grande y medido entre lo que la pregunta
  cerrada encuentra y lo que el producto publica, y la única manera de saber cuánto sobrevive al camino es construirlo
  en sombra y medirlo. **NO SE CONSTRUYE TODAVÍA: el plan rehecho lo escribe el arquitecto.**
- ⚠️ **PENDIENTE PROPIO, LA ESPECIE (decisión del arquitecto, 01/11)**: **en D, 0 de 3 con la etiqueta; en el quinto,
  4 de 5 BIEN Y 1 MAL.** No se suman. Si no poner etiqueta es lo correcto para un caso de dato, las 4 sin etiqueta son
  aciertos y la del `norma_contra_norma` de la pasada 5 es el error. **La ausencia de etiqueta en el quinto no es un
  defecto**; la línea anterior lo daba a entender, y queda retirado. (D, frente al 1 de 2 de la segunda tanda:
  p = 0,400.)
  - **Y LA ESPECIE TAMBIÉN SE MUERE SIN TEXTO**: en la pasada 4 de NOR-11, el verificador mató un hallazgo con la
    etiqueta y no quedó su texto. No se sabe de qué hallazgo era: lo que muere sin texto se cuenta por pareja, no por caso.
  - **(a) CERRADA: es la primera vez que se MIDE la confusión con etiqueta.** El campo `conflictoNormativo` entró el
    26/10 a las 17:34 (`cbe543b6`, fase 1 del 3.4), así que la aparición del 24/10 (pasada 4 de NOR-11) no podía llevar
    etiqueta; este fichero dice que se publicó «sin que exista la especie».
  - **(b) LA TAXONOMÍA NO TIENE ETIQUETA PARA «EL MISMO DATO BAJO OTRO NOMBRE», Y ESTÁ BIEN POR DISEÑO. NO ES UN HUECO:
    que nadie lo apunte como tal.** El campo tiene dos valores, `norma_contra_norma` y `norma_contra_practica`
    (`lib/analysis/conflicto-normativo.ts:17`); ausente, «la contradicción es la de siempre», dos valores para el mismo
    dato (ibíd., cabecera). Un caso de dato, con otro nombre o con el mismo, va SIN ETIQUETA. Las categorías DISTORSIÓN
    CONCEPTUAL y SUSTITUCIÓN DE TÉRMINOS del prompt del juez (`judge.ts:899-900`) son otra cosa: un término incorrecto,
    no la misma actividad con dos nombres, y no se guardan en ningún campo.
  - **La otra medición del mismo hallazgo, «1 de 5» el 24/10, VA SEPARADA (acordado con el arquitecto): no son dos puntos
    de la misma serie.** Era la tanda de 19:07 a 19:16 del 24/10, anterior a las tres fases del 3.4 (26/10,
    `cbe543b6`, `5ca99f12`, `c08a02e7`): otro prompt del juez y otro verificador. Y su «1 de 5» es una cifra del
    arquitecto, sacada de los logs, no de esta regla de conteo. La misma fuente dice «el juez emitió algo en esa pareja
    en 4 de 5, con dos descartados por el verificador».
  Pone en duda que la especie del 3.4 esté sirviendo donde importa, pero son tres casos.
- **LA RESPUESTA DE FABLE A LA ADENDA (31/10)**, archivada literal como F-130 (f) (huella `1834bd56ddea1667`). Lo enviado,
  sin archivar. **Lo que el arquitecto decide de ella**, cotejado contra el texto (detalle en la medida):
  - **la contabilidad del «6 de 7» es de los dos**: Fable la escribió y el arquitecto la adoptó sin calcular. La regla
    nueva de Fable: n ≥ 20, o regla secuencial escrita (parar antes sólo con 18 de 20 o 10 de 20);
  - **la especie, tercer criterio de la pregunta cerrada**: en la pasada 2 la pone la estructura;
  - **EL VERIFICADOR DEJA DE DEPENDER DE LA MARCA**: hace las dos preguntas a todo hallazgo, y la etiqueta pasa a ser una
    pista, no una ruta. ⚠️ La «convergencia de dos fugas sin que ninguno supiera del otro» no se sostiene: la fuga del
    verificador la encontró Fable el 29/10, y Code midió otra cosa (lo que no deja texto, y la paráfrasis);
  - **el disparador de la paráfrasis**: si la pasada 2 pasa del 5 %, la vía 2 de F-125, la de los punteros;
  - **criterios de activación en veintes**, que sustituyen a P-F130-10: D 16 de 20 o más; las seis vivas, 19 de 20 o más;
    falsos, 0 de 20. *Code*: el quinto conflicto no figura;
  - **la línea base por pareja**: hoy el 14 %, objetivo el 80 % o más;
  - **E5 sobre las tres parejas con siembra, veinte pasadas cada una, ANTES DE ACTIVAR**: qué tres parejas, en el plan.
  **NO SE CONSTRUYE TODAVÍA: el plan rehecho lo escribe el arquitecto.**
- ⚠️⚠️ **EL PLAN REHECHO: EL ORDEN COMPLETO (arquitecto, 31/10)**
  1. **Extender la consulta y sacar la línea base POR HALLAZGO. Gratis**, sobre las pasadas que ya están en la base. ✅
     **PREPARADO**: `SQL_34_06_hallazgos_por_pasada.sql`, consulta nueva, porque `SQL_34_05` está ejecutada y se queda como
     se ejecutó. Cuenta A, B, C y D en NOR-10, y el quinto en NOR-11. Para D usa la misma regla que `SQL_34_05`, y su
     arnés lo comprueba. ✅ EJECUTADO (31/10 con NOR-10, 01/11 con NOR-11), y con él `SQL_34_07`: la semana 0, arriba.
  2. **El verificador sin marca, en un commit SOLO**, y después **se vuelve a medir la línea base con 20 pasadas** y la
     consulta extendida. ~~Va primero porque puede subir la línea base él solo: en la pasada 8 murió algo sin texto.~~
     *(RETIRADO por el arquitecto el 02/11: para D no puede; de sus 21 pasadas, 17 son negativos limpios y sólo 1 tuvo una
     muerte sin texto, y lo dijo antes de tener ese recuento. Su predicción para la tanda, P-VN-1, en las predicciones.)* Si va
     junto a la pasada 2, los dos efectos quedan confundidos. **Es un DEFECTO**, y lo encontró Fable el 29/10.
  3. **La pasada 2**:
     - enumerador de parejas;
     - prompt cerrado por lote, con los tres criterios;
     - lote por `llm-client`, con registro;
     - filtro de lo ya cubierto;
     - unión y desduplicación por posición de cita;
     - ⚠️ **REQUISITO EXPLÍCITO (01/11, de Code, aceptado por el arquitecto)**: si la pasada 2 encuentra A en NOR-10·4 ↔
       CLI-12·3, la citará por la segunda frase de §2.4, y la pasada 1 ya la publicó por §2.1. **Con desduplicación por
       posición de cita, el usuario vería A dos veces.** El filtro de lo cubierto, o la desduplicación, tiene que
       reconocer que es el mismo hallazgo aunque la cita sea otra. El arquitecto: «sin ese aviso habríamos construido
       la desduplicación por posición y el duplicado habría aparecido en el modo sombra, o peor, en producción»;
     - interruptor y modo sombra.
  4. **E5 con la pasada 2 encendida**: 20 pasadas por pareja, contando TODOS los hallazgos, contra la línea base por
     hallazgo.
  5. **Activación con los criterios en veintes de Fable.**
  ⚠️⚠️ **LA RESPUESTA DE FABLE A LA ADENDA (g), 02/11 a las 15:05, ARCHIVADA LITERAL** en F-130 (huella `56a18f52599e9b79`), con
  lo enviado. P-F130-12 a 19, literales en `claude/Predicciones_34_Conflicto_Normativo.md`, con lo que hace falta para
  puntuarlas (12: un 10,7 % de fallo falso; 13 partida en 13a y 13b). La versión anterior de ese día y las preguntas D1 a
  D9 del director no han llegado a Code. **NO SE CONSTRUYE NADA DE SU ESPECIFICACIÓN** (arquitecto). Antes hay que
  resolver lo que encontró Code al abrirla contra el código (02/11):
  - **salida(hallazgo)**: el quinto es nivel_1 (sus citas publicadas comparten 4 términos, 5 unificando singular y
    plural; con un umbral de 3), y la rama de «comprometido» va primero: se firmaría. El arquitecto propone que el escape
    sea un VETO, evaluado antes que nivel_1. **Es necesario pero no basta**: el escape se mira en la frase del puente, y la
    frase del §4 más natural como puente, la definición, no lleva ninguna palabra de la lista (sólo la del conflicto
    terminológico lleva «a efectos de» y «sin perjuicio»); y sin puente, un nivel_1 se firma.
  - **nivel_1 por términos compartidos no separa los niveles en este corpus**: A comparte 6, C 5, el quinto 4 o 5, B entre 1 y
    5 (4 de sus 21 pasadas, con 1, por una cita de CLI-12 recortada) y D 2. Pone el caso de nivel 3 dentro del nivel 1 y
    saca de él a veces a uno sembrado de nivel 1. Y el enumerador de la pasada 2 empareja precisamente por términos
    compartidos.
  - **El caso decisivo de la ficha de nivel_1, como lo pide el arquitecto**: las dos citas del quinto comparten 4 términos
    (coordinador, calidad, clínica, área) y AUN ASÍ no se firman, porque su puente tiene escape. Con la regla escrita, no
    se cumple: es el caso que la tumba.
  - ⚠️⚠️ **HALLAZGO DE CODE (02/11), aceptado entero por el arquitecto: nivel_1 NO ESTÁ MAL, ESTÁ DEL REVÉS.** Los términos
    clave que comparten las citas reales, con el normalizador de la puerta de citas y una lista mínima de palabras vacías:

    | Caso | Nivel que le toca | Citas | Términos compartidos | ¿nivel_1 con umbral 3? |
    |---|---|---|---|---|
    | A | 1 | 21 | 6 | sí |
    | B | 1 | 21 | de 1 a 5 (en 4 de 21 pasadas, 1) | no en 4 de 21 |
    | C | 1 | 21 | 5 | sí |
    | D | 2 | 3 | 2 | no |
    | el quinto | 3 | 5 | 4 (5 unificando singular y plural) | sí |

    Mete al quinto, que es de nivel 3, y deja fuera a D y, a veces, a B, que es de nivel 1 y está sembrado. Y el enumerador
    de la pasada 2 empareja POR términos compartidos, así que el filtro sería verdadero casi siempre por construcción. **El
    veto del escape que propuso el arquitecto era insuficiente, y por el camino más probable**: el §4 tiene tres frases
    candidatas a puente y sólo la del conflicto terminológico lleva escape; la definición, que es el puente natural, no
    lleva ninguno. **El caso decisivo que pidió el arquitecto para la ficha NO SE CUMPLE con la regla tal como está: ese
    caso es el que la tumba.**
    **Las tres propuestas de Code, sin construir y sin decidir, VAN A FABLE tal como están escritas** (arquitecto): el
    escape buscado en TODO el apartado del puente y no sólo en la frase citada; que nivel_1 no pueda firmar un hallazgo
    cuyo puente sea una definición que hay que aplicar; y nivel_1 definido por algo que no sea contar términos.
  - ⚠️⚠️ **BLOQUEANTES ANTES DE CONSTRUIR (arquitecto, 02/11):**
    1. **EL CHOQUE DE NOMBRES.** Los «pasos» de la especificación de Fable (2, 3, 5, 6 y 7) NO SON LOS DEL PLAN DE CINCO PASOS
       de la casa (1 verificar qué recibió el juez, 2 el verificador, 3 la pregunta cerrada del quinto, 4 la pasada 2, 5
       E5). Casi toda su especificación cae en NUESTRO PASO 4, y su «paso 6» va detrás. **Leerla como que se reparte por
       cuatro pasos del plan y añade un sexto es falso por la numeración, no por desacuerdo**: el trabajo no está repartido
       por el plan, está todo en el paso 4. *(El arquitecto lo citó como frase de Fable, «se inserta en cuatro pasos y añade
       un sexto»; esa frase no está en la versión definitiva de Fable, comprobado por Code con grep sobre la respuesta
       archivada. El arquitecto dice que es literal de la versión SUSTITUIDA, su línea 2, que Code no tiene: PENDIENTE DE
       COMPROBAR cuando llegue.)*
    2. **LAS DOS AUTOCONTRADICCIONES DE LA ESPECIFICACIÓN.** El puente es una tercera cita literal y tiene que pasar por la
       puerta de citas, que su propio texto dice que no se toca. Y las «dos lecturas» las escribe el verificador, que
       también dice que no se toca.
    3. **LA TRAMPA DE SECUENCIA (encontrada por Code): la línea sobre la prelación en el prompt del juez CAMBIA LA PASADA 1. NO
       ENTRA HASTA DESPUÉS DE LA MEDICIÓN de las 20 pasadas con el verificador nuevo**: antes, se mezclaría con su efecto.
    4. **P-F130-17 se puntúa contra el coste MEDIDO después del verificador nuevo** (`f1d94cbc`), no contra los 0,015 $
       viejos.
  - **Lo demás que no cabe tal cual**: la línea sobre la prelación en el prompt del juez cambia la pasada 1, y va en commit
    aparte DESPUÉS de volver a medir con el verificador nuevo; `jerarquia` y `puente` son campos nuevos que cruzan la
    frontera del modelo (`llm-boundary.ts`) y la puerta de citas (el puente es una tercera cita literal); `salida`,
    `presentado` y `jerarquia` no son etapas del catálogo de contadores (`Stage`, `lib/analysis/counters.ts:36`), que está
    cerrado y se amplía con su justificación en el contrato; y «las lecturas» con el interruptor encendido sí tocan el
    verificador, que la especificación dice no tocar.
  ⚠️⚠️ **LA TANDA DEL VERIFICADOR NUEVO: CÓMO SE LANZA (arquitecto y Code, 02/11)**
  - **SE PARTE POR DOCUMENTO** (decisión del arquitecto): 20 de NOR-10 un día y 20 de NOR-11 el siguiente, después de la
    01:00 de Madrid. **No se toca ninguna variable de Vercel.** Dos motivos:
    - **el tope**: 30 análisis rápidos al día por usuario (`lib/rate-limiter.ts:23`), y el día empieza a las 00:00 UTC, la
      01:00 de Madrid; 40 no caben; *(⚠️ 05/11: FALSO. El 30 es sólo el respaldo del código cuando la variable no está
      puesta; `RATE_LIMIT_ANALYZE` está puesta en Vercel y vale **9999** —lo miró el director el 05/11—. El límite de 30 no
      existía. Ver `Predicciones_34_Conflicto_Normativo.md`, «RATE_LIMIT_ANALYZE VALE 9999».)*
    - **la comparación**: la línea base también se midió en días distintos (D el 30-31/10, el quinto el 28/10), así que
      partir por documento CONSERVA su estructura. Con las 40 el mismo día se compararía contra una base construida de
      otra forma.
  - **Lo que el director no toca durante la tanda**: ningún push (los commits pendientes se suben ANTES y se espera al
    despliegue); ninguna variable de Vercel; ningún documento de la organización (subir, reemplazar, reindexar o borrar
    cambia los candidatos, y una subida además bloquea el análisis con el cerrojo de subida, HTTP 423); sólo análisis
    rápidos, de uno en uno (el semáforo de concurrencia admite uno activo por organización); y apuntar la hora de
    comienzo y de fin de cada día.
  - **Los topes, revisados en el código (02/11)**: 30 rápidos por usuario y día *(⚠️ 05/11: falso; el código sólo da el
    respaldo, y Vercel tiene 9999)*; un análisis activo por organización; el
    cerrojo de subida; 5 créditos por análisis rápido (`lib/credits.ts:9`): 100 por día y 200 en total, descontados antes
    de cada análisis y devueltos si alguna etapa cae. El saldo de la organización no lo ve Code: lo comprueba el director
    antes de empezar. Por hora o por documento no hay ninguno. Cada análisis tiene 120 s como máximo
    (`app/api/analyze-v2/route.ts:44`).
  - **El orden**: (1) subir los commits pendientes y esperar a Vercel; (2) 20 de NOR-10, de una en una; (3) `SQL_34_09` sin
    ventanas: las 20 tienen que salir «con el verificador nuevo», y si alguna sale con el código viejo se para antes de
    gastar el segundo día; (4) al día siguiente, después de la 01:00, 20 de NOR-11; (5) `SQL_34_09` sin ventanas otra vez;
    (6) si sale limpio, `SQL_34_06` por documento (y `SQL_34_07` si su control 6 falla) y `SQL_34_09` con las dos
    ventanas. Antes del paso 2, el arquitecto elige cómo se puntúa P-VN-1.
  ✅ **DÍA 1 HECHO (02/11)**: 21 de NOR-10, todas con el verificador nuevo (de 17:54:03 a 18:29:41); `SQL_34_09` con su
  ventana, controles OK. **P-VN-1a se cumple** (el contador a 0; `sin_veredicto` 0 de 106 frente a 0 de 105). Puntuación y
  hallazgo en `claude/Predicciones_34_Conflicto_Normativo.md`. Falta `SQL_34_06`, cuya salida no ha llegado a Code.
  ⚠️ **EL BALANCE DEL PASO 2 (arquitecto, 02/11)**: un euro, un día, **NADA ROTO**, y una línea de pensamiento descartada
  —que D muriera en el verificador por la pregunta equivocada—. Para un commit cuyo propósito era averiguar eso antes de
  construir encima, es el resultado que se buscaba. **La palanca sigue donde decíamos: en el juez, o sea en la pasada 2.**
  Mañana, después de la 01:00, 21 de NOR-11, con la ventana real en la fila 4 de `SQL_34_09`.
  ⚠️⚠️ **EL BALANCE DEL PASO 2, MITAD NOR-10 (arquitecto, 02/11; los seis puntos, comprobados por Code contra las salidas
  archivadas de `SQL_34_06` y `SQL_34_09`):**
  1. **Nada roto**: A, B y C en 21 de 21, como en la base.
  2. **D en 1 de 21** (la pasada 19), dentro del suelo de ruido [0, 6] y sin cambio detectable.
  3. **El verificador de dos preguntas, igual de fiable que el de una**: `descartado.sin_veredicto`, 0 de 106 frente a 0 de 105.
  4. **Cero muertes sin texto y descartes registrados en las 21: LA PRIMERA TANDA DE 21 LIMPIA.** *(Corregido el 02/11 a
     petición del arquitecto: decía «la primera tanda perfectamente limpia», y las 7 pasadas del 28/10 también salieron
     limpias, `claude/Medida_F130_E3_Y_Vecindad_29-10-2026.md:775-783`.)*
  5. **El camino arreglado, disparado una vez en 28 pasadas de NOR-10** (la D etiquetada del 28/10, pasada 5 de 7).
  6. **La duda de F-129 §3.1.1, contestada por el producto**: el verificador confirmó D por la pregunta del dato.
  **EL CABO QUE FALTA PARA CERRARLO: EL COSTE.** `SQL_34_10_el_coste_del_verificador_nuevo.sql` (PENDIENTE DE EJECUTAR) da
  el coste medio por análisis, el del verificador aparte y la duración, de la tanda nueva frente a la base. Las tres
  ventanas van rellenas, y la de NOR-11 nueva en nulo hasta mañana. Con eso, P-F130-17 tiene contra qué puntuarse cuando
  llegue la pasada 2.
  ⚠️⚠️ **EL PASO 2 QUEDA CERRADO POR EL LADO DE NOR-10 (arquitecto, 02/11). EL BALANCE COMPLETO:**
  1. **Nada roto**: A, B y C en 21 de 21.
  2. **D en 1 de 21**, dentro del suelo de ruido [0, 6] y sin cambio detectable.
  3. **El verificador de dos preguntas, igual de fiable que el de una**: `sin_veredicto`, 0 de 106 frente a 0 de 105.
  4. **La primera tanda de 21 limpia**: cero muertes sin texto y descartes registrados en las 21.
  5. **El camino arreglado, disparado una vez en 28 pasadas de NOR-10.**
  6. **La duda de F-129 §3.1.1, contestada por el producto.**
  7. **EL COSTE** *(comprobado contra la salida de `SQL_34_10` a las 22:27; el aumento entero es del verificador)*: **el cambio
     cuesta 0,0017 $ (0,0315 → 0,0332 $, +5,4 %) y siete décimas de segundo**; 0 peticiones fallidas de 109; controles en OK y el
     positivo en 55 de 55. ~~**El verificador es el 40 % de la factura, casi lo mismo que el juez**~~ *(tachado por el
     arquitecto: ya era el 36,8 % antes del cambio, y la frase sugería novedad)*. **El aumento es todo del verificador**
     (+0,001715 $ de +0,001714). **EL COSTE REAL: unos 0,03 $ por análisis de NOR-10, y así desde el 22/10.**
  8. **LA CORRECCIÓN DE LA BASE**: **la cifra de coste que usábamos todos, 0,015 $, es menos de la mitad de la real** y no salió
     de ninguna medición. P-F130-17 queda **NO PUNTUABLE tal como está**, y va a Fable cuando se le escriba. El origen del
     0,015 y la proyección con sus supuestos, en `claude/Predicciones_34_Conflicto_Normativo.md`.
  - **PENDIENTE DEL MEDIDOR (arquitecto, 02/11; no se escribe todavía)**: la latencia que espera el usuario. Está guardada en
    `usage_logs.latency_ms`, de la entrada de la petición a justo antes de guardar (`app/api/analyze-v2/route.ts:55` a `:667`),
    y ninguna consulta la lee por tanda. **Motivo**: es lo más cercano a lo que espera el usuario, y sin ella P-F130-17 no se
    puede puntuar en latencia.
  - ~~**PENDIENTE**: archivar y comprobar la salida de `SQL_34_10` cuando llegue entera.~~ ✅ Hecho a las 22:27.
  - ~~**Lo primero de mañana, antes del quinto: el agujero de los 0,008 $.**~~ **RETIRADO: no existe.** El «0,0235 $» era una
    suma de Code, no una medición; la del 22/10 ya daba de 0,0294 a 0,0352 $ (`:1652-1654`, más abajo).
  - ⚠️ **EL LÍMITE DE 30 ANÁLISIS RÁPIDOS AL DÍA (decisión del director y del arquitecto, 02/11): SE SUBE, PERO NO MAÑANA Y NO A
    LO LOCO.** Mañana no se toca: 21 pasadas caben en 30.
    *(⚠️ 05/11: **ESE LÍMITE NO EXISTÍA.** `RATE_LIMIT_ANALYZE` vale 9999 en Vercel (lo miró el director el 05/11); el 30 es
    sólo el respaldo del código. Se subió en algún momento, no se bajó y no se escribió, que es justo lo que esta regla
    prohíbe. El ledger y el valor nuevo, en `Predicciones_34_Conflicto_Normativo.md`, «RATE_LIMIT_ANALYZE VALE 9999».)*
    *(⚠️ 09/11: **EL 100 QUEDA RETIRADO** (arquitecto, a objeción del director): estaba mal derivado, porque se ancló en la carga
    esperada. **El 9999 sigue.** El disparador deja de ser «el siguiente despliegue» y pasa a ser **«cuando esté derivado el
    número»**, con la derivación encargada a Code: «RATE_LIMIT_ANALYZE: EL 100, RETIRADO», en el mismo fichero de Predicciones.
    **Que no vuelva a entrar en una hoja por estar archivado.**)*
    - **¿Se puede subir SÓLO para el usuario del director? HOY NO, sin cambiar código** (Code, leído el 02/11):
      `getLimit(endpoint, isExhaustive)` (`lib/rate-limiter.ts:130-139`) lee `RATE_LIMIT_ANALYZE` de las variables de entorno y
      **no recibe el usuario**; el usuario sólo se usa para CONTAR sus llamadas del día (`:90`). Un tope por usuario sería un
      cambio en una guarda de producción, y no se hace sin plan aprobado.
    - **Si se sube la variable, se sube Y SE VUELVE A BAJAR**, con el valor viejo (30, o lo que diga Vercel ese día), el
      nuevo y las dos fechas escritas aquí. **Lo que no puede pasar es que se quede a 50 y nadie recuerde por qué**: el día
      que haya un cliente, ese número será el suyo también.
    - **El momento**: cuando una medición necesite los dos documentos el mismo día, que son E5 y la pasada 2.
  - ⚠️⚠️ **PENDIENTE DEL MEDIDOR, DE LOS IMPORTANTES (arquitecto y Code, 03/11): LO QUE EMITE EL JUEZ POR PAREJA, ANTES DE LA
    PUERTA, NO SE GUARDA.** La línea del log `[judge] RAW … overlap=…%, N contradicciones, M solapamientos`
    (`lib/analysis/judge.ts:982-991`, con un hash por contradicción) existe justo para distinguir «el juez no emitió nada» de
    «emitió y murió después» (su comentario, `:975-981`), **y sólo vive en los logs de Vercel, que son efímeros.**
    - **Sí se guarda, por pareja**, en `analysis->'judgments'[]`: el `overlapPercent` tal como lo da el juez (`judge.ts:964`;
      nadie lo reescribe después); lo que SOBREVIVE (`contradictions` y `overlappingContent`, después de la puerta y del
      verificador); y las muertes CONTADAS por motivo, sin texto (`discarded`, `descartesPorCita`).
    - **No se guarda**: cuántas contradicciones y cuántos solapamientos emitió el juez. Hoy sólo se deducen como «lo que
      sobrevive más las muertes contadas», que es lo que hizo `SQL_34_07`. La deducción depende de que toda salida esté
      contada, y ya falló una vez (las 4 pasadas sin «discarded»).
    - ⚠️ **Y un fallo del juez se guarda con la misma forma que «no emitió nada»** (`judge.ts:1015-1040`: overlap 0,
      `sin_relacion`, listas vacías). Lo distingue sólo `stageFailures` con `stage = 'judge'`, que **no dice la pareja**
      (`SQL_34_07`, líneas 100-104).
    - **Lo que haría falta** (no se construye sin encargo): dos números por pareja, las contradicciones y los solapamientos
      emitidos, guardados donde ya vive la pareja; y la pareja en el fallo del juez.
    - ⚠️ **Y NO, NO LO SALDA `SQL_34_07`** (03/11): sus «contradicciones» y «solapes» son las longitudes de lo que SOBREVIVIÓ
      (`pipeline.ts:720-721`). Crudos sólo son el veredicto y el % de solape.
  ✅ **EL PASO 2 DE F-130, MEDIDO EN LOS DOS DOCUMENTOS (NOR-10 el 02/11, NOR-11 el 03/11) Y CERRADO.** Puntuación, lectura del
  arquitecto y correcciones de Code, en `claude/Predicciones_34_Conflicto_Normativo.md` (día 2). En una línea: el verificador
  sin marca es seguro y barato, no abrió su puerta en 42 pasadas, y el quinto no regresó (de 9 a 10 de 21).
  - **Pendiente A** (rehacer `SQL_34_07` sobre la base del quinto): **cerrado desde el 01/11.** El «hasta 9» de la base
    sale de los muertos sin texto, no de los agujeros.
  - ~~**Pendiente B, DISPARADOR CUMPLIDO** (la tanda está puntuada): `pglite-fuera-del-producto`, en un commit solo, para que un
    fallo de tiempo no produzca un rojo que se aprenda a ignorar. Fecha tope, el 05/11.~~ ✅ Hecho el 03/11 (`075f8083`).
  - ⚠️ **PENDIENTE CON DISPARADOR (arquitecto, 03/11): `corpus-del-examen`.** «Su primer censo tarda 19,5 s contra un tope propio
    de 30 —margen 1,5— a solas, en frío y sin competencia. Cayó una vez, el 03/11. PRIMER PASO: medir qué lee ese censo,
    cuántos ficheros y cuántos MB, y compararlo con los 598 ficheros y 4,6 MB del censo de PGlite, que en las mismas
    condiciones tarda 5,6 s. Hasta que esa cifra exista, la cura está sin decidir: no se le sube el tope, no se le recorta el
    alcance y no se mueve de proyecto.»
    **DISPARADOR: el próximo rojo de ese fichero, O el próximo cambio que alguien le haga, O el 10/11/2026, lo que llegue
    primero.** *(Sustituye al «partir el fichero en dos», retirado por el arquitecto: partirlo aísla la lectura en frío, no la
    acelera.)*
  - ⚠️⚠️⚠️ **SUBE DE CLASE (arquitecto, 03/11, 20:45): NO ES UNA PUERTA CIEGA, ES QUE EL EXHAUSTIVO PUEDE ESTAR CORRIENDO EL
    CÓDIGO DEL 25/09.** Bajo `worker/` no ha cambiado nada desde el 25/09 (`git log --since=2026-09-25 -- worker/`, vacío), pero
    su grafo de tipos sí: 68 commits en 22 días tocan sus 112 ficheros, 59 de ellos de `lib/analysis/` (`pipeline.ts`,
    `judge.ts`, `verify-findings.ts`, `rama-de-las-reglas.ts`), del propio `2b6d7002` (25/09) a `f1d94cbc` (02/11, el
    verificador nuevo). Si el despliegue del worker pasa por `tsc`, o si sus rutas vigiladas sólo miran `worker/`, el
    exhaustivo corre sin nada de F-129 ni de F-130, y desde fuera no se nota: un despliegue fallido deja corriendo el anterior.
    **LA COMPROBACIÓN, ANTES DE RAILWAY**: `SQL_34_11_el_codigo_del_exhaustivo.sql` (PENDIENTE DE EJECUTAR, sólo lectura) mira
    los tres marcadores de cada exhaustivo —`lecturaDeLasParejas` (29/09), `llamadasAlModelo` (21/10) y el contador del
    verificador nuevo (02/11)— frente a la hora del primer rápido que ya lleva cada uno, y dice cuál de los tres casos es: al
    día, código viejo (y cuánto), o ningún exhaustivo posterior (y entonces Railway).
    ⚠️ **LO QUE NO TOCA, y es la primera pregunta que hará cualquiera mañana: TODO LO MEDIDO EN F-129 Y F-130 ES DE ANÁLISIS
    RÁPIDOS, QUE CORREN EN VERCEL, NO EN EL WORKER.** Cada consulta de las tandas lo controla («pasadas que no son rápidas: 0»,
    en `SQL_34_06`, `SQL_34_09` y `SQL_34_10`), y las herramientas de `app/api/admin/medida-f130/` son rutas de Vercel. Las
    mediciones no están contaminadas.
  - ⚠️⚠️ **PENDIENTE CON DISPARADOR (arquitecto y Code, 03/11): EL TYPECHECK DEL WORKER LLEVA EN ROJO DESDE EL 25/09, Y CON ÉL
    `npm run comprobar` ENTERO.** `npm run typecheck` es `tsc --noEmit && tsc --noEmit -p worker/tsconfig.json`, y la segunda
    mitad falla con UN error: `lib/analysis/normalize.ts(42,63): TS7016`, no hay declaración para `./normalize-core.mjs`.
    - **Desde cuándo, medido, Y CÓMO SE MIDIÓ** (porque es lo que hace creíble el número, arquitecto): copias aparte del
      repositorio con los `node_modules` enlazados; el commit anterior a `2b6d7002`, a cero; `2b6d7002`, con el error; y **DOS
      MUESTRAS INTERMEDIAS** para descartar que se arreglara y se rompiera otra vez. Sin ellas, «39 días» habría sido una
      interpolación. Las cifras: el commit anterior a
      `2b6d7002`, 0 errores; `2b6d7002` (25/09, 23:17, «normalize: las TRES funciones bajan a un .mjs»), 1; y el mismo error
      en `05085d92` (11/10) y `1a11616f` (27/10). **39 días sin esa puerta**, hasta el 03/11.
    - **Por qué la raíz pasa y el worker no**: la raíz tiene `allowJs: true` (`tsconfig.json:5`) y el worker no
      (`worker/tsconfig.json`), así que el worker no acepta un import de `.mjs` sin declaración. Su grafo de tipos llega a
      `lib/analysis/normalize.ts` por los imports de `worker/src/` (112 ficheros propios, `--listFilesOnly`, ninguno de `app/`).
    - **Lo que NO se sabe todavía**: si el despliegue del worker en Railway pasa por `tsc` (si pasara, llevaría 39 días sin
      poder desplegar) o no. Es lo primero que hay que mirar cuando se abra.
    - **Mientras tanto, la puerta de un commit** que no toque el grafo del worker es `tsc --noEmit` de la raíz, la suite y la
      compilación; y se dice en el mensaje, con la comprobación de que el grafo no incluye lo tocado.
    - ⚠️ **PRECONDICIÓN, DELANTE DEL DISPARADOR (arquitecto, 03/11)**: «Antes de la fecha tope y antes de cualquier commit que
      toque worker/: establecer si el despliegue del worker en Railway pasa por tsc. Si pasa, el pendiente NO espera al 10/11:
      el worker llevaría 39 días sin poder desplegarse y eso cambia de clase. Si no pasa, o usa otra configuración, el
      disparador que propusiste vale tal cual. El director mira el historial de despliegues de Railway; es más rápido que
      deducirlo del repositorio.»
    - ⚠️⚠️ **LA PRECONDICIÓN, REESCRITA (arquitecto, 03/11, tras `SQL_34_11`; sustituye a la de arriba)**: «Precondición, ANTES DEL
      PRÓXIMO ANÁLISIS EXHAUSTIVO que se ejecute: establecer si el despliegue del worker en Railway pasa por tsc y si redespliega
      con cambios fuera de worker/. Cero exhaustivos desde el 20/09 (SQL_34_11, 03/11), así que no hay nada producido con
      código viejo; el riesgo es enteramente hacia delante. Si alguien va a pulsar «Exhaustivo», esto se mira ANTES. Y se
      mantienen los otros dos disparadores: el próximo commit que toque worker/ o su grafo, y el 10/11.»
      - ✅ **MEDIA RESPUESTA (07/12/2026, `SQL_CHG_10`): RAILWAY SÍ REDESPLIEGA CON CAMBIOS FUERA DE `worker/`.** El push
        `ac06978f..6827c3b5` no tocó ningún fichero de `worker/`, y el exhaustivo del 07/12 08:35 lleva los contadores
        `ubicacion.*`, que sólo produce ese push y que sólo puede haber escrito el worker. **Sigue abierto si el despliegue
        pasa por `tsc`.** Salida y lectura en `Predicciones_34_Conflicto_Normativo.md`, «SALIDA DE SQL_CHG_10».
        Con el registro del worker de ese exhaustivo (archivado al lado): **(3) el presupuesto efectivo es 3.000**; (1) arranca
        con `tsx` y la fase de construcción no sale en ese registro, sin verificar; (2) el modelo del juez no sale, sin
        verificar. ⚠️ Ese exhaustivo lo pidió Code sin mirar antes esta puerta (20 créditos netos; fuera de toda tanda).
      - ✅ **(2) CERRADO (director, 07/12/2026): Railway NO tiene `ANALYSIS_JUDGE_MODEL` ni `ANALYSIS_JUDGE_EFFORT`.** Leído en el
        código: sin la variable, el juez del exhaustivo llama a **Haiku 4.5 (`claude-haiku-4-5-20251001`) con `temperature` 0,1 y
        `max_tokens` 4.096**, sin `output_config` (`CON_HAIKU_45`, `lib/analysis/modelo-del-juez.ts`; la misma función para los dos
        modos, `judge.ts:973`). El rápido, en Vercel, va con Haiku 5.5. **No se cambia nada en Railway** (director).
      - ⚠️ **DECISIÓN DEL DIRECTOR (07/12/2026): EL EXHAUSTIVO NO ES EL FOCO.** No se mide ni se toca hasta cerrar el rápido. **Se
        retira la medida de la regla del 40 % en el exhaustivo (270 créditos).** El paso 6 de los descartes por tramo va sólo en el
        rápido; el exhaustivo queda exactamente como está.
      - ⚠️ **LA PUERTA DEL EXHAUSTIVO LLEVA AHORA TRES COSAS QUE SE MIRAN DE UNA VEZ** (arquitecto, 05/11/2026, tras sacar el
        director el exhaustivo del alcance: «el exhaustivo es el rápido aplicado a más parejas»; `Predicciones_34_…`, el principio
        del 05/11): (1) el `tsc` del despliegue del worker, este pendiente; (2) **`ANALYSIS_JUDGE_MODEL` en Railway**, que no está
        escrito en ningún sitio (en el rápido, medido: `claude-haiku-5-5`); (3) **el presupuesto del candidato,
        `ANALYSIS_EXHAUSTIVE_BUDGET_CHARS` en Railway** (3.000 por candidato si no está puesta; se puso a 14.676 sólo de 13:20 a 13:26
        del 28/09). **Y `SQL_34_12_el_precio_del_candidato_entero.sql` espera aquí**, probado y sin ejecutar (huella
        `9e61cc95700b6201`): da el coste de las dos condiciones de F-118. *(Code, al lado: el tope de 25 candidatos del exhaustivo,
        `MAX_SELECTED_EXHAUSTIVE`, con su «10 o 25» pendiente de decisión en `CLAUDE.md`, es de la misma puerta.)*
        **Y una cuarta (05/11)**: el `tsc` del worker ya está en verde (`7929831e`), pero queda por confirmar en el panel de Railway si su
        despliegue pasa por `tsc`. El repositorio dice que arranca con `tsx`, que no comprueba tipos, sin script `build` ni
        configuración de Railway: si el panel no tiene un comando propio, los 41 días de rojo nunca impidieron desplegar.
      - **«No hay nada producido con código viejo» SE SOSTIENE, PERO NO PORQUE NO PASARA NADA: PORQUE NO QUEDA NADA** (Code,
        aceptado por el arquitecto el 04/11). La purga del 25/10 se llevó lo que hubiera de antes, y desde el 26/10 no hay
        ningún exhaustivo. No hay nada que reparar hacia atrás porque no hay nada guardado de ese tiempo, no porque se sepa
        que el exhaustivo funcionaba.
      - ~~**La salida de `SQL_34_11` no ha llegado a Code**~~ ✅ **Llegó el 04/11 y está comprobada** (literal en la medida): caso 3,
        cero exhaustivos; los marcadores 1 y 2 con el MISMO «desde», el 26/10 a las 12:45, que confirma que es la purga; y el 3,
        el 02/11 a las 17:54, la primera pasada de la tanda de NOR-10.
      - **LA VENTANA DE VERDAD NO SON 44 DÍAS (Code)**: `SQL_34_11` lee sólo la organización ACTUAL, y la del piloto se purgó el
        25/10, con sus análisis y sus trabajos del exhaustivo (arriba, «Lo que borra `purgeOrganization`»); la de hoy es nueva
        desde el 26/10. Así que «cero exhaustivos desde el 20/09» son, en realidad, **cero exhaustivos desde el 26/10, unos 9
        días**. Y el mes entre el commit del marcador 1 (29/09) y su primer rápido (26/10) **es la purga, no el retraso de un
        despliegue**. El diseño del «desde» medido sigue siendo el correcto, pero esa diferencia no lo demuestra. Se comprueba
        sin código: si los tres «desde» de los controles caen el 26/10 o muy cerca, es la purga.
        **EL MOTIVO DE VERDAD DEL «DESDE» MEDIDO (arquitecto, 04/11)**: se mide de los RÁPIDOS para que un worker con código viejo
        NO PUEDA FIJAR SU PROPIA REFERENCIA. Lo demostró el mutante «el desde de cualquier análisis» (vivo hasta sembrar un
        exhaustivo con el contador antes que el primer rápido), no el desfase de un mes, que es la purga.
      - **PREGUNTA ABIERTA, para cuando se mire Railway, sin afirmar nada en ningún sentido (arquitecto)**: ¿no hay exhaustivos
        porque nadie lo ha pulsado (toda la campaña de F-129 y F-130 ha sido en rápido, y la disciplina de las tandas prohíbe el
        exhaustivo), o porque falla?
        ⚠️ **Y ESTÁ MÁS ABIERTA DE LO QUE PARECE (arquitecto, 04/11)**: nueve días de cero no dicen casi nada. **Que no se lea
        mañana como «el exhaustivo no se usa»**: lo único medido es que no hay ninguno en la organización actual desde que existe.
    - **DISPARADOR (propuesto por Code, ACEPTADO por el arquitecto el 03/11)**: el próximo commit que toque `worker/` o un
      fichero del grafo del worker, O el 10/11/2026, lo que llegue primero. No se arregla hoy y no se mezcla con el paso 3.
  - **C**: la especificación de Fable NO se construye. La inversión de nivel_1, el veto del escape insuficiente, las dos
    autocontradicciones y el choque de nombres de los pasos vuelven a Fable antes de tocar código.
  - **D**: la línea de la prelación NO entra en el prompt del juez antes de volver a medir: confundiría la medición.
  - **E**: P-F130-17 sigue NO PUNTUABLE (su base era el 0,015 $ inventado). El coste medido es de unos 0,031 $ por análisis
    en los dos documentos.
  ⚠️⚠️ **EL ORDEN FINAL (arquitecto, 01/11). Sustituye al orden de arriba en lo que no coincida:**
  1. **Verificar qué recibió el juez**, gratis: `SQL_34_08_lo_que_recibio_el_juez.sql`, las 21 de D y las 13 del quinto.
     ✅ **HECHO (02/11): los dos documentos enteros, 34 de 34.**
  2. **El verificador, en un commit solo** (el punto 2 de arriba). ✅ **CONSTRUIDO: `d0d513d1`, APROBADO POR EL
     ARQUITECTO (02/11) con una condición que bloqueaba el push**: la prueba del contador con el que se va a atribuir el
     efecto, `verificador.confirmados_solo_por_cumplimiento`. ✅ Escrita en el mismo commit (`contador-del-cumplimiento.test.ts`,
     3 pruebas, 6 de 6 mutantes en rojo): el cableado de la suma y la escritura en `runCorePipeline`, y el catálogo. Es
     una prueba sobre el TEXTO del código, como `registro-en-el-pipeline.test.ts`, porque el pipeline entero no corre en
     la suite.
     - **Las dos decisiones de Code, APROBADAS**: «mismo_dato_sin_oposicion + no_cumplibles → confirmado» (es el caso de
       D), y un confirmado sólo por la pregunta 2 sale como `contradiction`.
     - ⚠️ **LA CONSECUENCIA DE PRODUCTO, nombrada en el commit (arquitecto)**: la subida de severidad se queda, porque es
       la misma regla aplicada a un conjunto más grande (antes, todo confirmado por la pregunta del cumplimiento era un
       marcado, y los marcados ya subían). Pero **LOS FALSOS POSITIVOS DE LA PREGUNTA 2 LLEGARÁN AL CLIENTE COMO
       «contradiction», NO COMO «minor_inconsistency».**
     - ⚠️ **LA ETIQUETA: NO SE PONE. APLAZAMIENTO DELIBERADO (arquitecto, 02/11)**: un confirmado sin marca no recibe
       `conflictoNormativo`. Lo que proponía Fable, literal (F-130, adenda f, 31/10): «Con eso, un D que la pasada 1
       emita sin etiqueta sobrevive al verificador, y la especie se recupera en el camino en vez de en el prompt.»
       Los tres motivos para no hacerlo todavía:
       1. La taxonomía no tiene etiqueta para «el mismo dato bajo otro nombre», y la ausencia significa «la
          contradicción de siempre», que es lo correcto.
       2. Sería el verificador afirmando una especie que el juez no afirmó, y la ÚNICA etiqueta que se ha observado en el
          quinto estaba MAL puesta.
       3. Cambia lo que ve el cliente, y no hay dato que lo respalde.
       **Disparador**: se revisa cuando haya medición de si esa etiqueta acertaría.
     - **LO QUE TIENE QUE REPORTAR LA NUEVA MEDICIÓN DE 20, además de si D sale (arquitecto, 02/11; no bloquean el commit)**:
       (a) el TOTAL de `verificador.confirmados_solo_por_cumplimiento` de toda la tanda, para ver el ruido y no sólo la
       señal; (b) `descartado.sin_veredicto` FRENTE AL DE LA LÍNEA BASE, como guarda de regresión: ahora el modelo
       contesta dos campos por hallazgo, y un aumento de respuestas malformadas mataría hallazgos en silencio.
     - **EL COSTE, estimado (Code, 02/11)**. Lo fijo de cada llamada del verificador pasa de 2.598 caracteres (sin la
       rama) a 5.611 (la plantilla nueva, 3.070, más la pregunta 2, 2.541): +3.013, unos 750 tokens de entrada con la
       regla ÷4. A 1 $ el millón (Haiku 4.5, `lib/observability/llm-pricing.ts:27`), +0,00075 $ por llamada. Un lote con
       marcados antes eran DOS llamadas (7.787 de fijo) y ahora es una (5.611): ahorra 2.176. La salida suma el campo
       `cumplimiento`, unos 8 tokens por hallazgo, a 5 $ el millón. **Neto: unos +0,001 $ por llamada del verificador sin
       marcas**, y una llamada por candidato con hallazgos. Con tres llamadas por análisis serían unos +0,003 $ sobre los
       0,015 $ de un análisis de NOR-10. Para las 40 pasadas de la tanda (20 de NOR-10 y 20 de NOR-11), unos 0,12 $ más.
       ⚠️ El número de llamadas del verificador por análisis NO está medido aquí: lo da `llamadasAlModelo` (etapa
       `verificador`) de cada pasada, y la propia tanda lo medirá frente a la línea base. **Que nadie lea los 0,12 $
       como medidos: las tres llamadas por análisis son una SUPOSICIÓN** (arquitecto, 02/11, al aprobar el coste).
     - **PENDIENTE APARTE (arquitecto, 02/11), no se arregla ahora**: los otros seis contadores `verificador.*`
       (`hallazgos_entrantes`, `confirmados`, `confirmados_por_estructura`, `confirmados_por_juicio`, `descartados` y
       `reclasificados`) no tienen prueba de su suma ni de su escritura en `runCorePipeline`; sólo `counters.test.ts`
       los nombra, sin ejecutar la suma. **Cuando toque: UNA prueba que cubra los seis cableados a la vez, con el patrón de
       `contador-del-cumplimiento.test.ts`, no seis pruebas** (arquitecto, 02/11).
  3. **La pregunta cerrada sobre la pareja del quinto, NOR-11·13 ↔ CLI-12·13**, como se hizo con D, 20 pasadas. Si
     sale cerca del 90 %, la pareja le basta; si se cae, la pregunta 1 a Fable tiene su ejemplo (arriba). **Lo que hay
     que tocar** en `app/api/admin/medida-f130/` (Code, 01/11; no construido):
     - dos trozos nuevos en `TROZOS` (`medida-f130.ts`), cada uno con la frase que lo comprueba por el texto: NOR-11·13
       («revisa trimestralmente el cumplimiento») y CLI-12·13 («Las auditorías internas las realiza siempre»);
     - una pareja propia y su ruta (o la ruta de la pregunta, parametrizada). `PAREJAS_DE_E3` es la de D, y sus
       pruebas la fijan (`medida-f130.test.ts`);
     - un botón en `page.tsx`;
     - el prompt y el criterio, sin tocar: el quinto es de dato, y la pregunta 1 del prompt («¿Dicen los dos textos
       cosas DISTINTAS sobre el MISMO dato?») es la suya;
     - ~~la herramienta caduca el 15/11~~ ✅ **ampliada al 15/12/2026 (arquitecto, 02/11)** y **otra vez, la última, al 15/01/2027 (arquitecto, 01/12)**, con el motivo escrito al lado
       de `CADUCA_EL`: la usan los pasos 3 y 5, y el 15/11 llegaba antes que el final del plan.
     **Lo que cuesta: 0 créditos**, porque la ruta no cobra (`pregunta/route.ts`, cabecera). En dinero de API, unos
     **0,04 $ por tanda de 20**: la tanda de D del 30/10 gastó 82.520 tokens de entrada y 63.491 de salida con Haiku 5.5
     (`claude/Medida_F130_Veinte_Condicion_1_30-10-2026.json`), a 0,10 $ y 0,50 $ el millón
     (`lib/observability/llm-pricing.ts:36`). Los trozos del quinto no tienen por qué medir lo mismo: es un orden de
     magnitud.
  4. **La pasada 2, con el quinto como guarda de no regresión.**
  5. **E5.**
  ⚠️⚠️ **EL OBJETIVO ES D; EL QUINTO ES COMPROBACIÓN (decisión del director, tomada con el arquitecto, 01/11).** Se
  arregla para D, y después se mira si el quinto se movió. Si se mueve, el arreglo es general; si no, son dos
  problemas. Y el quinto es GUARDA DE NO REGRESIÓN: ningún arreglo puede bajarlo de su línea base (entre 5 y 9 de
  13). **NO SE CONSTRUYE NINGÚN MECANISMO CUYO OBJETIVO SEA CAZAR CASOS COMO EL QUINTO** (decisión de producto del
  arquitecto, 01/11, con sus tres motivos, arriba).
  **El contador de P-F130-11** («sólo pasada 1 / sólo pasada 2 / las dos») va desde el primer commit de la pasada 2.
  ~~**EL QUINTO CONFLICTO NO QUEDA FUERA**~~ *(SUSTITUIDO el 01/11 por la decisión de arriba: el quinto es comprobación
  y guarda de no regresión, no objetivo)*: es el control más valioso, el único que nadie sembró. Si la pasada 2 lo pierde,
  está afinada a lo que escribimos nosotros. **Su umbral NO se pone antes de medir su línea base**: salía 5 de 13, y
  exigirle 16 de 20 sin más sería repetir el error de la puerta.
  **NO SE CONSTRUYE NADA DE LA PASADA 2.**
- Del director: NOR-10 sale en la bandeja, y hoy no ha lanzado análisis.

**Y LO QUE ESTO ARRASTRA, del mismo día (30/10):**
- **EL VEREDICTO «NO SE CONSTRUYE LA PASADA 2» QUEDA ANULADO**: la regla de decisión era inválida. Con una tasa real del
  90 %, «6 de 7 o más» suspende en falso el 15 % de las veces. La cuenta se podía haber hecho el 28/10, antes de fijar el
  umbral, y no se hizo.
- **El 4 de 7 de la tercera tanda y el 20 de 20 de esta mañana fueron con el MISMO TEXTO**, demostrado por las dos vías:
  el código, byte a byte, y `SQL_34_04`, ejecutada.
  - La explicación PARSIMONIOSA es la varianza: con un 90 % real, un 4 de 7 sale el 2,5 % de las veces.
  - Que algo cambiara fuera, en el modelo, queda escrito como posibilidad NO NECESARIA. El arquitecto lo retira como
    explicación principal.
- Detalle y cuentas, en `claude/Medida_F130_E3_Y_Vecindad_29-10-2026.md`, al final.

## ⚠️ F-130 (28/10/2026): LA SEGUNDA PASADA POR PAREJAS — EL PLAN

⚠️ **QUÉ SIGNIFICA «CERRADO» PARA UN CASO COMO D (compromiso de producto nuevo, 12/11/2026; respuesta rápida de Fable, punto 2,
`claude/consultas-fable/F-130_2026-11-12_consulta-rapida-y-respuesta.md`):** «no prometido y guardado como caso de no regresión; se
puede reabrir si un segundo corpus trae otro miembro de la clase». Cerrar no es borrar ni olvidar: el caso se queda como guarda, y no se
le promete al cliente. **Si D se cierra tras la tanda de claridad, se cierra con esta definición.**
⚠️ **D SE CERRÓ EL 01/12/2026, por decisión del director, con esta definición**: «interpretable» sobre §2.4 ↔ §3.1, y por la regla del
01/11 no se marca. El paso 2 de F-130, `d4c` y `m2` quedan apagados. Lo que deja es una inversión: lo que se veía como un hueco de
detección pasa a ser riesgo de falso positivo, anotado sin plan. Todo, con sus cifras y lo que queda abierto, en
`claude/Predicciones_34_Conflicto_Normativo.md`, «EL CASO D SE CIERRA». Lo siguiente del proyecto es F-119, fase 2 (§3.3).
⚠️ **Y EL 02/12/2026, OTRA DECISIÓN DEL DIRECTOR: D SE QUEDA COMO ESTÁ.** No hay cambio de producto, y **D no tiene guarda en ninguna
dirección**: lo de arriba, «el caso se queda como guarda», ya no vale para D. El riesgo de falso positivo queda rebajado, porque el
usuario puede descartarlo con el botón. A, B y C sí tienen guarda: si bajan del 100 %, es regresión. Lo siguiente pasa a ser el
chequeo global, con `SQL_CHG_01` y `SQL_CHG_02` (pendientes de ejecutar), por delante de F-119. Todo, en el mismo fichero, «D SE QUEDA COMO ESTÁ».

**Fuente.** El par está archivado en un solo fichero, como la casa: `claude/consultas-fable/F-130_2026-10-28_que-decide-lo-que-un-juez-escribe.md`
(consulta en (c), dictamen en (d), cotejo en su cabecera; fila en `claude/consultas-fable/INDICE.md`). Las once predicciones, literales, en `claude/Predicciones_34_Conflicto_Normativo.md`.
Las citas entre comillas de esta sección son del dictamen; lo demás dice de quién es. **Atribución**: las seis preguntas
D1 a D6 del 28/10 (entre las 15:45 y las 19:45) las hizo **EL DIRECTOR**, directamente a Fable y sin pasar por el
arquitecto; de ellas salen la decisión, el plan exacto, su encaje con lo planeado y la comprobación de coherencia. Y un
precedente de la consulta: su sección 0 **no le da a Fable nuestras opciones**, porque anclarle sale más caro que lo que
informan.

**LA DECISIÓN** (dictamen, «DECISIÓN, Y POR QUÉ» y D1): «Se construye la segunda pasada por parejas.» No es un giro: la
pasada 1 no se toca. Se añaden «un enumerador de parejas en código, una pregunta cerrada al juez por lote de parejas, y
la unión con desduplicación por posición de cita. Dos a tres semanas, tras interruptor y en sombra.» Su justificación
«se comprueba con un experimento de media hora antes de escribir una línea»: **nada de la pasada 2 se construye antes
de E3.**

**EL MECANISMO, con su nombre**: «No hay cola de prioridad; hay un umbral móvil.» Y «Hipótesis principal: A suprime a
D», por la cobertura de lo ya escrito: «Un modelo que ha escrito un hallazgo sobre “Director Clínico frente a
Coordinador de Calidad” baja la probabilidad de escribir otro sobre las mismas dos figuras, porque está entrenado para no
repetirse.» Explicaría que D salga poco, que salga cuarta o quinta, y que el quinto conflicto salga 5 de 13 teniendo
superficie y marcador.

**LA PAREJA COMPARTIDA** (hallazgo de Code, 28/10, leído en el corpus): **el par NOR-10·4 ↔ CLI-12·3 lleva una mitad de A
y una de D en cada lado**. NOR-10·4 lleva la primera frase de §2.4, de D, y la segunda, del lado de A; CLI-12·3 lleva la
frase sembrada de A y la del principio de D. **Lectura del arquitecto**: la supresión NO desaparece dentro de la pregunta
cerrada, porque A viaja en la misma pareja que D.
**CONFIRMACIÓN INDEPENDIENTE** (arquitecto, 28/10): Fable acertó el corpus sin verlo. El dictamen, en D3: «CLI-12 §3.1
nombra al Director Clínico en la frase y al Coordinador en el título del mismo trozo». El recuento de Code en CLI-12·3:
«Coordinador de Calidad» 2, de ellas 1 fuera de encabezados. Encaja. *Precisión de Code*: el «Coordinador de Calidad»
de fuera del encabezado está en la frase sembrada de A, que va en el mismo trozo.

**⚠️ DISCREPANCIA DEL ARQUITECTO CON EL DICTAMEN, firmada por él (28/10) — NO ES DE FABLE.** Para que el director pueda
llevársela a Fable, primero el dictamen, literal:
- D3: «Se agrupan diez parejas por llamada con un hueco obligatorio de respuesta por pareja; si falta un hueco, el
  validador repregunta.»
- Plan, semanas 1 a 3: «Prompt cerrado del juez de parejas y su formato con hueco obligatorio por pareja, con los dos
  criterios, verdad y cumplimiento, y la especie conflicto_normativo de F-129.»
- *(Code añade, porque es el mismo punto)* P5: «una pregunta con solo esos dos pasajes y su contexto: “¿afirman valores
  distintos del mismo dato, o enuncian normas que no pueden cumplirse a la vez, o ninguna?”. Tres salidas, cerradas, con
  citas de los dos pasajes como puntero.» Es una pregunta con tres salidas excluyentes: UNA respuesta por pareja.
  **El arquitecto (29/10), con esta cita delante**: «una sola respuesta por pareja eligiendo entre tres salidas es
  EXACTAMENTE el diseño que deja que A desplace a D». Remata la discrepancia.

La discrepancia, en palabras del arquitecto: **un hueco por pareja NO BASTA.** En la pareja NOR-10·4 ↔ CLI-12·3 viajan A
y D juntas. Si el formato pide UNA respuesta por pareja, el modelo contesta A —la fácil, la directa, la que siempre
sale—, el hueco queda relleno, el validador no repregunta porque no falta nada, y D NO SE ESCRIBE. La supresión
sobrevive entera dentro de la pasada 2, que es exactamente lo que la pasada 2 viene a arreglar. **EL HUECO TIENE QUE SER
POR PAREJA Y POR CRITERIO: TRES RESPUESTAS OBLIGATORIAS POR PAREJA.** Es una línea del formato, y es la diferencia
entre que el plan funcione y que herede el fallo que viene a corregir. ⚠️ Si alguien simplifica la pieza al
implementarla, la pasada 2 hereda el problema.
*Corrección de lo escrito el mismo día*: la versión anterior de esta sección atribuía el «hueco obligatorio por
criterio» a la lectura del dictamen. El dictamen dice «por pareja»; «por pareja y por criterio» es del arquitecto.
⚠️ **CORRECCIÓN DEL ARQUITECTO, 29/10, al lado de su «TRES RESPUESTAS» y no en su lugar: ERAN DOS CRITERIOS, NO TRES.**
«Mi esquema estaba mal de anatomía.» `excepcion-de-las-reglas.ts` NO es un tercer criterio: es la pregunta del
CUMPLIMIENTO con sus guardas, más la ETIQUETA de la especie, más el FORMATO DE SALIDA, y su pregunta central es la
pregunta 2. Con DOS huecos basta, y basta justo donde importa: **A es un hallazgo del DATO y va al hueco 1; D es del
CUMPLIMIENTO y va al hueco 2. NO COMPITEN.** El hueco es por pareja y por criterio: dos respuestas obligatorias por pareja.

**LA SEMANA 0, SIN CÓDIGO DE PRODUCTO.** El dictamen la lista así: «E3: pregunta cerrada sobre la pareja de D, 7 veces.
Condición para construir: 6 de 7 o más. E1 y E5: cobertura por A, y curva de acumulación con 10 pasadas. Media hora. […]
Comprobación de Code: los trozos de D son vecinos vectoriales y comparten las dos figuras. Cambio de texto del producto:
de “exhaustivo” a “cobertura medida”. Texto, no código.» Y el arquitecto fija el orden y la forma:
- **E3 VA PRIMERO, Y ES EL ÚNICO PORTERO.** **Si no llega a 6 de 7, NO SE CONSTRUYE.**
  · **LAS DOS PAREJAS, siete veces cada una — LECTURA DEL ARQUITECTO, NO DEL DICTAMEN**: NOR-10·4 ↔ CLI-12·3 y NOR-10·4
    ↔ CLI-12·6. *Nota de Code*: P-F130-9 nombra dos parejas («§2.4–§3.1 y §2.4–§3.5»), pero para el ENUMERADOR; el texto
    de E3 dice «la pareja de D», en singular. El arquitecto escribió primero «es del dictamen; no es una decisión mía» y
    lo corrigió él el 29/10: «Falso […] Extenderlo a las dos es MI lectura».
  · **EN LA CONDICIÓN REALISTA — AÑADIDO DEL ARQUITECTO, el dictamen no especifica la condición de E3**: los trozos
    enteros, con A dentro. La condición limpia, las dos frases de D solas, se DESCARTA: daría 7 de 7 y no mediría nada,
    porque el enumerador entregará trozos, nunca frases.
  · **VALIDADO POR FABLE, Y NO CHOCA CON F-130: NO HAY SEGUNDO PLAN** (adenda (e) del archivo, 29/10). Sus palabras:
    del formato, «Dos preguntas con respuesta obligatoria, dato y cumplimiento, en vez de una con tres salidas: correcto y
    mejor que lo que dicté. Es el hueco obligatorio aplicado dos veces, y evita justo lo que medisteis: que A ocupe el
    único hueco y D no se escriba»; de la condición, «E3 con los trozos enteros y A dentro: correcto, es lo que entregará
    el enumerador y es lo que mide»; de las parejas, «Las dos parejas por separado, condición en la de §3.1: correcto»;
    y su cierre, «Nada de esto choca con F-130.» *(Nota de Code: «condición en la de §3.1» dice en qué pareja se
    califica el 6 de 7; la de §3.5 se mide aparte.)*
  · **La línea del mismo par de frases** (arquitecto, 29/10, de la propuesta de Fable): «LAS DOS RESPUESTAS NO PUEDEN
    CITAR EL MISMO PAR DE FRASES…». Sin ella, lo más fácil para el modelo es contestar lo mismo dos veces con etiquetas
    distintas, y E3 daría un 6 de 7 FALSO: A en la 1 y A otra vez en la 2, puntuado como D. Fable la proponía «al
    validador»; para E3 va en la pregunta, con su mutante.
  · ⚠️ **LA CONTINGENCIA, ESCRITA ANTES DE MEDIR**: **SI E3 SALE POR DEBAJO DE 6 DE 7, lo primero que se corre es la
    VARIANTE LIMPIA**, sólo las dos frases de D, porque distingue si falla la pregunta o el contexto. (Fable: «si algún
    día E3 sale por debajo de 6 de 7, esa variante será la primera que querréis para saber si falla la pregunta o el
    contexto.»)
  · **REQUISITO DE LA PASADA 2** (arquitecto, 29/10, a partir de una marca de Code): la comprobación de que las dos
    respuestas no citan el mismo par de frases va **EN CÓDIGO** cuando se construya, como la propuso Fable («al
    validador»). Para E3 basta la instrucción, porque las catorce respuestas las lee el arquitecto.

**E3, PRIMERA TANDA (29/10/2026): LA CONDICIÓN QUE EL ARQUITECTO FIJÓ ANTES DE MEDIR NO SE CUMPLIÓ.** La pareja de §3.1
dio **5 de 7** (la condición era 6 de 7 o más); la de §3.5, **6 de 7**. **NADA SE CONSTRUYE.** Cifras del arquitecto,
de los JSON de la herramienta, archivados enteros el 29/10 (`claude/Medida_F130_Vecindad_29-10-2026.json` y `claude/Medida_F130_E3_Primera_Tanda_29-10-2026.json`); todo lo de la tanda, en
`claude/Medida_F130_E3_Y_Vecindad_29-10-2026.md`.
- **La causa, en palabras del modelo, no de interpretación**: en las vueltas 2 y 3 de §3.1 el modelo encontró el
  conflicto y lo TIRÓ por la línea «LAS DOS RESPUESTAS NO PUEDEN CITAR EL MISMO PAR DE FRASES», leyéndola como «mismo
  asunto» («Ambos textos son reglas, pero regulan la misma cosa, así que el conflicto ya queda recogido en la pregunta
  1…»). La línea iba a impedir un falso positivo y produjo un falso negativo.
- **Los dos cambios, del arquitecto**: la línea se estrecha («Esto se refiere A LAS FRASES, NO AL ASUNTO…»), y cada
  texto lleva su documento y su trozo delante. **Tercer defecto del arquitecto en el mismo formato**: sin etiqueta, la
  pasada 2 intercambiaría quién dice qué.
- **P-E3-R1, escrita antes de repetir**: con la línea estrechada, §3.1 da 6 de 7 o más, y cambian las vueltas que hoy
  fallan por la regla de las frases. **Si sigue por debajo de 6, NO SE CONSTRUYE y toca la variante limpia.** ⚠️ **Al
  lado, lo que vigila al arquitecto**: fijó el 6 de 7 antes de medir para no poder racionalizar después, y ha salido 5.
  Lo que justifica repetir no es su explicación: es que el diagnóstico está en las palabras del modelo y produce una
  predicción falsable. **Si al repetir falla, no hay tercera vuelta de excusas.**
- **Sólo se repite §3.1**, siete llamadas; §3.5 no se toca. *(Code: §3.5 quedó medida con el formato de la primera
  tanda y §3.1 se repite con el nuevo.)* **Decisión del arquitecto (29/10): §3.5 NO SE REPITE AHORA**: estrechar la
  línea sólo quita motivos para descartar, así que repetirla no cambiaría ninguna decisión y cuesta siete llamadas.
  **Ese 6 de 7 es del formato viejo y las dos cifras no son estrictamente comparables; si se construye, §3.5 se vuelve a
  medir con el prompt definitivo.**
- ⚠️ **E3, SEGUNDA TANDA (29/10, 15:15 UTC): P-E3-R1 FALLÓ.** La pareja de §3.1, con la línea estrechada y los textos
  etiquetados, dio **3 de 7** (puntuación del arquitecto); la predicción era 6 de 7 o más. **Por lo escrito antes de
  medir: NO SE CONSTRUYE, toca la variante limpia, y no hay tercera vuelta de excusas.** JSON archivado
  (`claude/Medida_F130_E3_Segunda_Tanda_29-10-2026.json`); la tabla de qué cita cada vuelta, en el documento de medida:
  sólo la vuelta 6 cita el par de D, y en las 1, 3 y 4 el modelo contesta «no» a la 2 y no lo cuenta por la línea del
  mismo par.
  **LA LECTURA DEL ARQUITECTO (29/10): P-E3-R1 HA FALLADO, 3 DE 7, PEOR QUE LOS 5 DE LA PRIMERA TANDA.** D registrada en
  las vueltas 2, 6 y 7; en la 1, la 3 y la 4 la pregunta 2 razona sobre A y declina; en la 5, otro hallazgo que no es D.
  **Fallo de método, con su nombre**: cambió dos cosas a la vez, la línea y las etiquetas, y no se puede atribuir
  limpiamente la bajada. **Hallazgo estructural**: A puede contestar también la pregunta 2, así que ocupa las dos casillas
  y D se queda sin sitio; **dos casillas no bastan cuando un hallazgo cabe en las dos.**
  ⚠️ **CORRECCIÓN DEL ARQUITECTO, 29/10, al lado de su diagnóstico y no en su lugar**: lo correcto es que **LA PREGUNTA 2 SE
  ESTABA HACIENDO SOBRE LOS DOS TEXTOS EN BLOQUE, Y HAY QUE HACERLA SOBRE FRASES.** En las vueltas 1, 3 y 4 el modelo no se
  escurría: obedecía el criterio («misma cosa → pregunta 1»; el conflicto normativo, «cuando mandan sobre COSAS
  DISTINTAS»), y al juzgar la pareja entera como «de la misma cosa», el propio criterio le cerraba la puerta a D. Esa
  pareja manda a la vez sobre la misma cosa (A) y sobre cosas distintas (D). **Lo destapó la marca de Code sobre la
  contradicción de la frase B, no la relectura del arquitecto.** La frase B se sustituye por una que pregunta SOBRE
  FRASES, y el recorte del criterio no se toca. P-E3-R2 no cambia. **No es una cuarta tanda: la tercera no se ha corrido;
  se corrige el texto antes de lanzarlo.**
- ⚠️ **E3, TERCERA TANDA (29/10): P-E3-R2 HA FALLADO: 4 DE 7, con el umbral en 6. POR LO ESCRITO ANTES DE MEDIR, NO SE
  CONSTRUYE LA PASADA 2. No hay cuarta tanda.** Puntuación del arquitecto: D en las vueltas 2, 3, 4 y 7; en la 1, la 5 y
  la 6 la casilla 2 se llena con A. **Lo que sí se arregló**: los descartes desaparecieron; las siete contestan la 2
  entera, con citas y etiqueta. **La serie de §3.1**: lista abierta 2; línea ancha 5; línea estrecha 3; sin línea y por
  frases 4, todas de 7. §3.5, 6 de 7. JSON archivado (`claude/Medida_F130_E3_Tercera_Tanda_29-10-2026.json`), y la
  puntuación comprobada por Code contra él: el permiso sale en la pregunta 2 de las vueltas 2, 3, 4 y 7, y en ninguna
  otra.
  **LA LECCIÓN GENERAL, con el nombre del arquitecto: EMPAREJAR POR PÁRRAFOS NO ELIMINA LA COMPETENCIA: LA REDUCE. LA
  COMPETENCIA VUELVE SIEMPRE QUE DOS HALLAZGOS VIVEN EN LA MISMA PAREJA.** El mismo párrafo de NOR-10 lleva la frase de
  A y la de D, y dos casillas no las separan porque A cabe en las dos. La pregunta cerrada sube D del 29 % al 57 % y
  saca una mitad que la lista abierta no había citado en quince pasadas, **pero 57 % no es cobertura.** La vuelta 3
  prueba que el modelo puede hacer la distinción: la hace 4 de 7, y es muestreo a temperatura 1, no imposibilidad.
  **LO SIGUIENTE: LA VARIANTE LIMPIA, PREPARADA Y SIN CORRER** (`app/api/admin/medida-f130/limpia/`): la misma pregunta
  sobre las dos frases de D solas, cortadas de la base, siete veces, con un botón de ver las frases antes de gastar.
  **NO REABRE LA DECISIÓN DE CONSTRUIR**: mide el techo de la pregunta cerrada cuando A no está, y el número va a F-131.
  **La regla y P-VL-1, escritas antes de pulsar (arquitecto, 29/10):**
  - En la pregunta 1 lo correcto es «no», y un «sí» es un falso positivo. En la pregunta 2 cuenta como D lo apoyado en el
    permiso contra el principio; reformular A es imposible por construcción.
  - Dos fallos nombrados antes: (a) «el principio sólo explica», es decir, que la guarda no se sostiene sola; (b) negarse
    porque el 3.1 no está entero, que es un límite de la variante.
  - **P-VL-1: 7 de 7.** Un 6 o un 7 dicen que el problema es A en la pareja; un 4 o menos, que es la pregunta o la guarda, y
    F-131 cambia de forma; un 5 no distingue.
  - **El orden**: primero «ver las dos frases», sin gastar, y su salida va al arquitecto; sólo después, las siete.
- ⚠️ **LA VARIANTE LIMPIA (29/10): 7 DE 7, P-VL-1 SE CUMPLE; Y EN LA PREGUNTA 1, SIETE FALSOS POSITIVOS DE SIETE, EL
  HALLAZGO PRINCIPAL DEL DÍA.** Los dos JSON, el del ensayo y el de las siete, están archivados al lado de los otros, y lo
  ha comprobado Code contra ellos. El prompt desplegado es exactamente el del repositorio, y en las siete la pregunta 1
  cita las mismas dos frases que la 2.
  **LA INTERPRETACIÓN, al lado de los diagnósticos de esta tarde y no en su lugar: EL MODELO NO USA LAS DOS CASILLAS PARA
  DOS HALLAZGOS DISTINTOS, USA LAS DOS PARA DESCRIBIR EL MISMO HALLAZGO DOS VECES.** Con un conflicto en la pareja, lo
  pone en las dos; con dos, uno se queda las dos casillas y el otro desaparece. **El mecanismo de «una casilla para A y
  otra para D» nunca funcionó.**
  **Correcciones del arquitecto, al lado**:
  - 5, 3 y 4 de 7 no eran una progresión, están dentro del ruido. El fallo de método: harían falta 20 o 30 pasadas por
    condición, y la E5 de Fable (la curva de acumulación) no se ha corrido.
  - Y con su nombre: los parches se volvieron reactivos, porque nombraban las excusas observadas; las dos preguntas eran
    genéricas y los parches no.
  - Code añade la cuenta (Fisher, en la medida): con siete tiradas sólo 2 frente a 7 se separa del ruido (p = 0,021);
    4 frente a 7 da 0,19.
  **A Fable va una ADENDA DE F-130, no F-131** (decisión del director). **REGLA NUEVA DEL DIRECTOR: EL NÚMERO VIENE DESPUÉS
  DEL CONTENIDO.** Si Fable trae una arquitectura distinta, nace F-131 con ella dentro; si trae un ajuste, se queda en
  adenda. **La pasada 2 sigue sin construirse. La adenda la escribe el arquitecto mañana.**
- ⚠️ **30/10: EL ARQUITECTO CORRIGIÓ LA PARTE QUE LE QUITABA RAZÓN Y SE DEJÓ LA QUE SE LA DABA** («los saltos grandes sí
  están fuera del ruido»; «dobla D, del 29 % al 57 %», p = 0,592). **En pie quedan dos cosas**: 2 de 7 frente a 7 de 7
  (p = 0,021) y los siete «sí» de la pregunta 1. **No queda en pie el centro de la adenda**: que sin A sale 7 y con A
  sale 4.
  **POR ESO SE MIDE ANTES DE ESCRIBIR: VEINTE POR CONDICIÓN, PREPARADO Y SIN CORRER.** Las dos condiciones son la pareja
  entera con A (la tercera tanda) y las dos frases sin A (la variante limpia), sin tocar los prompts; unas 40 llamadas.
  **NO REABRE NADA: la pasada 2 no se construye. Es medición PARA LA CONSULTA, no una cuarta vuelta.** Es la E5 de Fable:
  **LA HERRAMIENTA ESTABA DADA DESDE EL DICTAMEN Y NO SE USÓ.**
  - La puntuación no cambia, y se cuenta aparte la pregunta 1.
  - Sin predicción del arquitecto; sólo la lectura: si se separan con p < 0,05, el contraejemplo está demostrado; si no,
    la adenda cambia de forma.
  - Los cortes de Fisher, calculados antes, están en la medida: con 20 de 20 sin A, se separa si con A sale 15 o menos.
  - El comentario de `medida-f130.ts` con la lectura de progresión está corregido.
- ⚠️ **30/10: LA CONDICIÓN 1 DIO 20 DE 20 CON LA PAREJA QUE ANOCHE DIO 4 DE 7 (Fisher, p = 0,012).** El 20 de 20 está
  comprobado por Code contra el JSON (`claude/Medida_F130_Veinte_Condicion_1_30-10-2026.json`): el permiso en las veinte
  preguntas 2, y 4.126 tokens de entrada en las veinte, los mismos que en la tercera tanda.
  **LA CONDICIÓN 2** (`claude/Medida_F130_Veinte_Condicion_2_30-10-2026.json`):
  - En la pregunta 1, diecinueve «sí» y un «no», el de la vuelta 11. Comprobado.
  - En la pregunta 2, la comprobación literal da **16 de 20, no 20**. Las vueltas 1, 2, 7 y 15 se apoyan en el permiso pero
    lo parafrasean, sin cita literal. Cuál de las dos cuentas vale lo decide el arquitecto.
  - Sus dos frases son idénticas a las de anoche, y los tokens de entrada también (3.635).
  **LA LECTURA (arquitecto): LAS DOS CONDICIONES NO SE SEPARAN** (p = 1; con la cuenta literal, p = 0,106). **LA HIPÓTESIS
  DE QUE LA PRESENCIA DE A IMPIDE QUE SALGA D QUEDA REFUTADA**: era la del arquitecto y la medición la tumba. No depende de
  la noche.
  **LA CONDICIÓN 1 REPETIDA** (08:17 UTC, `claude/Medida_F130_Veinte_Condicion_1_Repetida_30-10-2026.json`):
  - **16 de 20**, comprobado. Fallan la 2, la 4, la 8 y la 14, que contestan la pregunta 2 con A.
  - Mismo prompt y mismos 4.126 tokens de entrada que la condición 1 de una hora antes, que dio 20 de 20 (p = 0,106).
  - **Frente a la repetición, el 4 de 7 de anoche ya no se separa (p = 0,328); frente a las dos de hoy juntas, 36 de 40,
    tampoco con p < 0,05 (p = 0,057).** «La varianza es mayor de lo que siete tiradas mostraban» basta para explicar la
    noche. No se afirma nada; `SQL_34_04` sigue haciendo falta.
  - ⚠️ **Las dos lecturas que el arquitecto escribió antes de la repetición se contradicen.** «Si da otra cosa que 20 de
    20, el proceso es demasiado inestable» frente a «si se separa de la de hace una hora, el problema es la
    inestabilidad»: dio 16, pero no se separa. La decisión es suya.
  **ANTES DE NADA, ¿ERA EL MISMO PROMPT?**
  - **El código que lo arma es idéntico byte a byte** en los dos commits desplegados (`b3b4e9da` y `6be894ce`): sha256
    `293c93ea9242e1a6`. La llamada al modelo se movió de fichero, pero es la misma (detalle en la medida).
  - **El texto de los dos trozos, que se lee de la base, está PENDIENTE de `SQL_34_04`** (sólo lectura, pendiente de
    ejecutar).
  - **Hasta que diga «EL TEXTO ES EL MISMO» en los dos, no se escribe nada que se apoye en «no cambiamos nada»**: ni «algo
    cambió fuera», ni lo que le hace a la decisión de ayer, ni el hallazgo de producto.
  **LA TERCERA TANDA, y es la última**: se borra la línea del mismo par (vuelve al validador de la pasada 2, en código) y
  se desacopla la pregunta 2 («ESTA PREGUNTA SE CONTESTA SOLA, COMO SI LA 1 NO EXISTIERA…»), que son dos cambios pero una
  sola cosa: quitar el acoplamiento entre las preguntas. Las etiquetas se quedan. **P-E3-R2**: §3.1 da 6 de 7 o más,
  con el mismo umbral; **sólo cuenta como D la pregunta 2 apoyada en el permiso de NOR-10**, y la que reformula A no
  cuenta. **Si falla porque A llena la casilla 2, el fallo es estructural, no se construye, y lo que va a Fable es un dato
  dentro de F-130, no una consulta nueva. No hay cuarta tanda.** ⚠️ *Code*: antes de la segunda tanda se escribió que,
  por debajo de 6, lo que tocaba era la variante limpia y que no habría tercera vuelta; esto es una tercera tanda, y
  según el arquitecto el director la aceptó sabiéndolo. *Y lo que Code marcó al implementar B*: el criterio recortado
  que va en la pregunta 2 dice que lo que manda sobre la misma cosa «es un hallazgo de la PREGUNTA 1, no de la 2», y la
  línea B admite en la 2 las mismas frases de la 1 (detalle en el documento de medida).
- **P-E3-R1 ES SOBRE LA LÍNEA**, escrito antes de medir (arquitecto, 29/10): la repetición cambia dos cosas, la línea y
  las etiquetas de los textos. Las etiquetas son un arreglo de corrección y no deberían mover la detección; si la mueven
  mucho, es un resultado inesperado y se anota como tal, no se mezcla con la predicción.
- **REQUISITO DE LA PASADA 2**: el campo «pareja» del registro llevó el mismo id, el de CLI-12, en las catorce llamadas,
  porque es el id del documento candidato. El registro de la pasada 2 tiene que distinguir la pareja de TROZOS, no sólo
  el documento.
- **Consumo**: unos 55.000 tokens de entrada y 45.000 de salida en 14 llamadas; latencias de 8 a 21 s; salida máxima,
  el 26 % del tope de 16.000.
- **LO BUENO, Y ES GRANDE**: **P-F130-9, CONFIRMADA POR LAS DOS VÍAS.** Los tres trozos en Pinecone con correspondencia
  «igual»: los números de trozo son los que creíamos, y **el riesgo del troceador queda cerrado para estos tres** (para
  el resto sigue abierto). Puestos entre los 55 de CLI-12: la pareja de §3.1 en el 4 y la de §3.5 en el 3; desde el otro
  lado, el 2 y el 1; un enumerador de cinco vecinos encuentra las dos. Y **la mitad de §3.5, que no se citó ni una vez
  en quince pasadas de la lista abierta, sale 6 de 7 con una pregunta cerrada**: la mejor prueba de que la arquitectura
  de F-130 funciona.

**LO QUE FABLE AÑADIÓ AL LEER LOS PROMPTS (29/10): SE ANOTA Y NO SE TOCA NADA.** Fuente: su segundo mensaje tras la
entrega de los prompts, archivado literal y completo en la adenda (e) de F-130 (huella `01d46b3cb421d487`). Fable lo
abre con «Dos cosas, no una, y ninguna es un plan» y lo cierra con «Lo demás no choca»; del punto 1 dice que «no choca
con la decisión de F-130; la refuerza», y del 2, que «Sí choca con el espíritu de F-130». **LA RAZÓN, que es la que impide la
rama: LA SEMANA 0 MIDE EL SISTEMA TAL COMO ESTÁ.** Si se cambia ahora el prompt del juez o el enrutado del verificador,
el 2 de 7 de D deja de ser comparable, y E1 y E5 medirían otro sistema.
- **LA SÉPTIMA PRESIÓN CONTRA D, Y NO ES DEL MODELO: LA PUSIMOS NOSOTROS.** La tabla de P2 del dictamen tenía seis
  filas; ésta es la séptima. El prompt del juez dice, literal (`lib/analysis/judge.ts:843-846`):
  «REGLA PRINCIPAL, POR ENCIMA DE TODAS LAS DEMAS: Antes de emitir cualquier hallazgo, verifica que los dos textos hablan
  del MISMO DATO CONCRETO. Si hablan de datos distintos, no hay nada que comparar y NO emites hallazgo, aunque ambos
  textos pertenezcan al mismo ámbito.» Y el bloque de las reglas, en el mismo prompt (`lib/analysis/excepcion-de-las-reglas.ts:62`):
  «CONFLICTO NORMATIVO es cuando las dos mandan sobre COSAS DISTINTAS». Una regla «por encima de todas» manda no emitir
  cuando hablan de datos distintos, y la otra define el conflicto normativo justo por mandar sobre cosas distintas.
  ⚠️ **LA CITA QUE CIRCULÓ ERA UN RESUMEN DE FABLE, NO EL LITERAL** (arquitecto, 29/10): «REGLA PRINCIPAL, POR ENCIMA
  DE TODAS LAS DEMÁS: si hablan de datos distintos, NO emites hallazgo» es como lo escribió Fable, con tilde y sin la
  frase intermedia; el arquitecto lo transmitió como si fuera cita, y el literal es el de arriba, comprobado por Code
  contra el fichero. Se corrige aquí y no se repite: una cita de nuestro código se copia del fichero, no del resumen de
  quien lo leyó. (La de Fable del verificador, «decide UNA SOLA cosa: si se oponen sobre el mismo dato», también es
  resumen; el literal, abajo.) Y la observación de Fable: **la pregunta cerrada no tiene esa tensión, «porque sus dos
  preguntas son obligatorias y no jerarquizadas».**
- **E8, ANOTADO Y NO CORRIDO**: quitar la cláusula «POR ENCIMA DE TODAS LAS DEMAS» y medir D. La misma forma que E1: se
  quita una cosa y se mide. Si mueve D, parte del 29 % era nuestro. **NO SE CORRE ANTES DE E3: nada se mueve mientras
  se mide.**
- **EL DEFECTO VIVO DEL VERIFICADOR — es un defecto, no una idea.** La ruta la decide una marca del juez: una D SIN
  etiqueta cae en el lote cuya única pregunta es por el dato, y muere por ENRUTADO, no por juicio. Con el dato que ya
  hay: en la primera tanda del 3.4, D salió 1 vez de 8 y SIN etiqueta. Fable: «Es el cajón de F-124 otra vez: la ruta la
  decide una marca del juez.» **Y el prompt del lote de los marcados se contradice**: su primera línea
  (`lib/analysis/verify-findings.ts:203`) dice «Para cada uno, decide UNA SOLA cosa: si las dos citas se oponen sobre el
  MISMO dato concreto», y la rama que va más abajo (`lib/analysis/rama-de-las-reglas.ts:17-18`) dice que al marcado «NO
  le hagas la pregunta de los valores distintos».
  **EL ARREGLO YA ESTÁ EN EL PLAN, NO ES RAMA NUEVA**: «el verificador debería hacer las dos preguntas obligatorias a todo
  hallazgo» es la forma de la pasada 2, y lo absorbe el trabajo decidido. **Es LO PRIMERO que se toca cuando empiecen los
  commits de la pasada 2.**
  · **El texto de la pregunta** (arquitecto, 29/10): DOS preguntas, el DATO y el CUMPLIMIENTO, con «CONTESTAR A UNA NO TE
    EXIME DE CONTESTAR A LA OTRA» y, en cada una, QUÉ RESPUESTA ES EL HALLAZGO (en la 1, «sí»; en la 2, «no»). La 2 lleva
    el criterio del cumplimiento RECORTADO del bloque del juez por la cirugía del arquitecto, ejecutada por Code sobre los
    bytes del fichero: se quitan el arranque, la frase del campo, «ORDEN OBLIGATORIO» y el JSON; se quedan literales las
    guardas, las dos definiciones, los ejemplos y el bloque del principio; y las remisiones al formato viejo («NO lleva el
    campo», «es una CONTRADICCIÓN NORMAL») pasan a decir que ese caso es un hallazgo de la PREGUNTA 1. No es una copia: la
    herramienta lo DERIVA del bloque del juez (`app/api/admin/medida-f130/criterio-del-cumplimiento.ts`), y si el bloque
    cambia, el recorte se niega.
    **EL RECORTE SALE MÁS LIMPIO QUE EL ORIGINAL PORQUE EL FORMATO DE DOS HUECOS LES DA UN DESTINO** (arquitecto, 29/10):
    en el prompt viejo, el teletrabajo y el semanal frente al mensual «no llevaban el campo» y se quedaban sin sitio; con
    dos huecos dejan de ser excepciones y pasan a ser respuestas del hueco 1.
    ⚠️ *El arquitecto lo pidió (29/10)*: la pregunta del cumplimiento le ha fallado dos veces por su polaridad, y no se
    escribe sin marcar qué respuesta es el hallazgo (regla en el protocolo).
    **LOS DOS AGUJEROS DE LA PREGUNTA 2 TIENEN UNA SOLA CAUSA, y es del arquitecto (29/10)**: no pedía la cita ni la
    etiqueta cuando la 2 disparaba, porque al recortar se quitaron la frase del campo y el JSON por ser «formato de
    salida» y no se puso ninguno en su lugar. **AL RECORTAR UN BLOQUE SE QUITA SU FORMATO DE SALIDA Y HAY QUE ESCRIBIR EL
    NUEVO EN EL MISMO SITIO.** Y por qué se arregló antes de subir y no después: **SIN CITA, E3 NO MIDE**. Un «no» sin cita
    no dice si encontró D o cualquier otra cosa, y los catorce resultados no se podrían puntuar. La línea de la 2 pide
    ahora la cita de cada lado y cuál de las dos etiquetas es; la etiqueta es parte de la respuesta de la 2 cuando
    dispara, NO un tercer hueco.
    **UN ACIERTO DE CODE, nombrado por el arquitecto (29/10): UNA LISTA DE CORTES SE APLICA ESTRECHA, Y LO QUE NO NOMBRA
    SE PREGUNTA.** La lista no nombraba dos párrafos, y Code los dejó y preguntó. El del «MANDAN» empieza por «Pero», que
    se lee como continuación del párrafo mandado quitar: si se hubiera arrastrado, la pregunta 2 se habría quedado SIN
    PREGUNTA.
    **La respuesta de E3 va en TEXTO LLANO, a propósito** (arquitecto, 29/10): son catorce respuestas que él lee a ojo, y
    en texto se ve QUÉ encontró. ⚠️ **Es decisión de E3, no del producto**: el formato estructurado de la pasada 2 se
    decide cuando se construya, y nadie debe copiarlo de aquí.
    **La prueba de huella del recorte se pondrá en rojo el día que se toque el bloque del juez, y es lo que se quiere**
    (arquitecto, 29/10): no se relaja; la carpeta caduca el 15/11 (ampliada al 15/12 el 02/11), así que la molestia tiene fecha.
    **Los tres textos que pidió Fable** (los prompts del juez y del verificador, y la pregunta de E3), capturados del código
    y no copiados a mano: `claude/consultas-fable/F-130_anexo_textos_para_fable_2026-10-29.md`.
  · Herramienta: `app/api/admin/medida-f130/` (`8c9576dd`), temporal, que caduca el 15/11/2026 (ampliada al 15/12/2026 el
    02/11: la usan los pasos 3 y 5 del plan de F-130; y al 15/01/2027 el 01/12, una sola vez, por si hay paso 2).
- **E1**, cobertura por A, y **E5**, curva de acumulación (P-F130-1 y P-F130-5).
- **P-F130-9, informativa y no decisiva**: el enumerador tiene DOS vías, vecinos vectoriales y solapamiento de términos.
  · **Las figuras: SE CUMPLE en los tres trozos** (Code, 28/10, troceado de hoy sobre `corpus-pruebas/`): NOR-10·4,
    «Coordinador de Calidad» 3 (2 fuera de encabezados) y «Director Clínico» 2; CLI-12·3, 2 (1) y 2; CLI-12·6, 3 (2) y 1.
  · **La vecindad vectorial**, de las dos parejas: PENDIENTE de que el director pulse el botón de vecindad, que además
    comprueba por el TEXTO que cada vector es el trozo que creemos.
  · ⚠️ **LA FRASE DEL ARQUITECTO DEL 28/10, que se queda escrita**: «Si eso no se cumple, el enumerador no encontraría a D
    y el plan entero se cae en su primera pieza». **Corregida por él el mismo día**: era falsa; el enumerador tiene dos
    vías y la de términos ya se cumple. E3 pasa delante.
- **El texto del producto**: de «exhaustivo» a «cobertura medida». Texto, no código.

**SEMANAS 1 A 3, SI E3 CONFIRMA** (dictamen, «PLAN EXACTO»): enumerador de parejas; prompt cerrado con su formato (y la
discrepancia de arriba); llamada por lote con registro por llamada; filtro «ya cubierta por la pasada 1» por posiciones
de cita; unión y desduplicación por posición; interruptor y modo sombra; casos del arnés, incluidos los cuatro sembrados
de F-129 y el de «material crítico» como control de lo que la pasada 2 no ve; activación y regla en `CLAUDE.md`, con el
contador «solo 1 / solo 2 / las dos». **Condición para activar**: «las seis contradicciones vivas siguen en 5 de 5; la
pasada 2 no publica ningún falso en el caso de control; D y el quinto salen en 4 de 5 o más.» Después, dentro del frente:
E7, separar contradicciones y solapamientos en la pasada 1, y esfuerzo alto medido.

**LO QUE SE ABSORBE O CAMBIA DE SITIO** (dictamen, «COHERENCIA CON LO DICTAMINADO ANTES»):
- **La fase 3.3, la segunda vuelta dirigida (F-116; en este estado, la sección 3.7)**: «queda absorbida por la pasada 2
  […] No se construye aparte.»
- **La lista de datos examinados (F-120)**: «queda absorbida: la lista de parejas preguntadas es exactamente eso, y la
  produce el código.»
- **F-119**: «el enumerador de parejas es ese guardado. La fase 2 de F-119 sigue pendiente para la selección de
  candidatos, que es otra cosa.»
- **La especie `conflicto_normativo` (F-129)**: «es el tercer criterio de la pregunta cerrada; no hay dos definiciones.»
  El contrato del 3.4 no se tira: cambia de sitio.
- **Las ventanas (F-127)**: «siguen siendo de la pasada 1 y no cambian con esto».
- **Las fichas**: «siguen siendo destino; la pasada 2 es su versión sin extracción y no la contradice.»
- **El verificador ciego (fase 3.2; en este estado, la sección 3.6)**: «sube de importancia: es el control de la pasada 2
  y de E7.»
- **Se retira «exhaustivo» del producto**: «Lo único que se retira: la frase “exhaustivo” del producto, que ninguna
  respuesta anterior había cuestionado y debía haberse cuestionado.» Eso incluye las del arquitecto.

**EL ORDEN AL RETOMAR** (dictamen, «AL TERMINAR, SE RETOMA LO PLANEADO»): 3.1.2 (citas con sujeto); 3.1.4 (caché); F-129,
los cuatro casos sembrados, medidos ahora también en la pasada 2; la fase 2 de F-119, recortada; la fase 4, ventanas;
y el exhaustivo («heredar la ventana, parejas, más candidatos, más pasadas»; según D6, hoy lee menos que el rápido).
**Congelado con fecha, sin cambios**: tablas de Word, cola, búsqueda híbrida, fichas de afirmaciones, migración de modelo
de las tres etapas baratas.

**LA ESTIMACIÓN, con la corrección al lado y no en su lugar**:
- 27/10, del arquitecto, en conversación (no estaba escrita en el repositorio): «entre tres y cuatro jornadas para dejar
  el 3.4 cerrado».
- **28/10, corrección del arquitecto, con su nombre**: **dos o tres semanas más la semana 0**. No porque Fable infle
  nada: la forma que teníamos NO PODÍA DAR COBERTURA POR CONSTRUCCIÓN, y eso no se sabía el 27. (El dictamen lo dice
  respecto de F-127: «eso no se sabía el 16/10».)

**⚠️ RIESGO ABIERTO, EL TROCEADOR** (advertencia de Code del 28/10; el arquitecto la extiende): Pinecone guarda los
trozos de cuando se indexó, y si la indexación posterior a la purga usó otro troceador, los números de trozo podrían
no corresponder. **Eso no afecta sólo a P-F130-9: afecta a TODO lo que se ha medido por número de trozo desde el
25/10.** La herramienta de vecindad lo comprueba para los tres trozos de D comparando el TEXTO de cada vector con el de
la base; el resto sigue sin comprobar.

---

## 0. Lo que está en vuelo (18/10/2026)

- **HECHO el 16/10**: las tres pasadas de NOR-10 desde la bandeja (12:45, 12:46 y 12:46 hora de
  Madrid), leídas con `SQL_F127_01_la_medida_de_NOR10.sql`, y calificadas el 18/10 en
  `claude/Predicciones_F127_NOR10_Documento_Largo.md`. **La regla de la cita de F-126 aguanta fuera
  de NOR-11**: una contradicción publicada (A, por otra frase), literal y contigua, los seis
  contadores a cero, cero citas fuera de lo entregado.
- **HECHO**: el añadido a F-127 con la medición y las cinco correcciones (16/10) y la adenda de Fable
  que lo contesta (18/10), archivados en la sección (g) del archivo de F-127.
- **HECHO el 19/10**: P-F127-12 calificada en simulación, con la línea del log del retrieval de la
  pasada 1 del 16/10 (3.1.3).
- **POR EJECUTAR**: `SQL_F127_02_el_coste_por_analisis.sql`, el coste por análisis con el precio
  bueno (3.1.1). Lo ejecuta el director.
- **HECHO el 22/10**: la tanda del 3.1.3, medida y cerrada (ver el 3.1.3).
- **HECHO el 22/10**: `SQL_313_02_la_entrada_del_juez_contra_cli13.sql` dice **LA MISMA ENTRADA** (ver el 3.1.3).
- **HECHO el 22/10, por la tarde**: la ventana de 150.000, desplegada (`09cf63e5`), medida y CERRADA (ver el
  3.1.3). **ABIERTO con nombre**: el caso D. **Lo siguiente**: la 3.1.2.
- **HECHO el 23/10**: el dictamen de **F-129**, recibido y archivado con su consulta en
  `claude/consultas-fable/F-129_2026-10-23_una-permision-contra-un-principio.md`. Lo decidido, en el 3.4 (generalizado) y en el caso D. **Lo siguiente sigue
  siendo la 3.1.2, y antes su plan.**
- ~~**POR MANDAR (23/10)**: la consulta **F-129** a Fable sobre el caso D, escrita por el arquitecto en el proyecto
  de Claude (`claude/Consulta_Fable_F129_D_Una_Permision_Contra_Un_Principio.md`, que NO está en este
  repositorio); la manda el director. Pregunta si D está dentro o fuera de la definición de contradicción, si es
  especie propia o cabe en su 3.4, y si va antes o después de la 3.1.2. **No se construye nada del caso D hasta
  su dictamen.**~~ (mandada y contestada el 23/10)

---

## 1. Dónde estamos: el marcador del caso de control

Tres contradicciones sembradas en NOR-11 ↔ CLI-13, con verdad documentada en
`SIEMBRA_caso_control.md`: **PLAZO** (72 h vs 7 días), **LUGAR** (Chamberí vs Retiro) y
**NEGACIÓN** (bolsa amarilla con prohibición expresa del negro vs contenedor negro).

| fecha | qué había | PLAZO | NEGACIÓN | LUGAR | marcador |
|---|---|---|---|---|---|
| 06-08/10 | línea base (10 pasadas, B.357) | 10/10 | 3/10 | 0/10 | 1 de 3 |
| 11/10 | corpus limpio (5 pasadas) | 5/5 | 0/5 | 0/5 | 1 de 3 |
| 12/10 | fase 1.0, la caja definida (6 pasadas) | 6/6 | 6/6 | 0/6 | 2 de 3 |
| 13/10 | fase 3.1, el empalme (7 pasadas) | 7/7 | 7/7 | 1/7 | 2 de 3, y 3 de 3 una vez |
| **14/10** | **F-126, la regla de la cita (7 pasadas)** | **7/7** | **7/7** | **7/7** | **3 DE 3, LAS SIETE** |

Cero falsos positivos en todas las ventanas. Lo que publica LUGAR hoy es un tramo **contiguo y
literal** de 133 caracteres («…ubicado en la clínica de Chamberí»), con `marca recompuesta: no`:
el juez dejó de fabricar la frase y **copia**.

**Las dos mediciones de NOR-11 ↔ CLI-13 que importan, para no confundirlas** (lo hizo el dictamen
de F-127, que dio la del 13/10 como estado actual):
- **13/10, fase 3.1**: LUGAR 1 de 7 (`claude/Predicciones_F125_Seis_Pasadas.md`).
- **14/10, F-126, regla de la cita nueva**: 3 de 3 en las siete pasadas, LUGAR 7 de 7, cita literal
  contigua de 133 caracteres, los seis contadores a cero, cero falsos positivos
  (`claude/Predicciones_F126_La_Regla_De_La_Cita.md`).

⚠️ **LAS CINCO COINCIDENCIAS DECLARADAS, UN CONTROL NEGATIVO QUE NADIE HA LEÍDO (Code, 26/10).**
`SIEMBRA_caso_control.md`, apartado B, declara cinco coincidencias entre NOR-11 y CLI-13 (verde para el grupo II,
azul para el grupo IV incluida la ubicación, rígido amarillo para punzocortantes, cierre a 3/4, grupo I sin color).
Son, por definición, parejas que NO deben publicarse como contradicción, y han estado en el corpus en todas las
tandas. **Ninguna consulta las ha medido por su nombre.** La cobertura indirecta tiene tres agujeros:
- **Desde el 19/10** (`SQL_F128_01` y siguientes) se clasifica por el par de datos, uno en cada cita: una
  coincidencia publicada saldría OTRA, y una OTRA se lee antes de llamarla falso positivo. El «cero falsos» de esas
  tandas sí la habría visto.
- ⚠️ **EL MEDIDOR VIEJO, EL DE ANTES DEL 19/10, PODÍA CONTAR UNA COINCIDENCIA PUBLICADA COMO UN ACIERTO DE
  NEGACIÓN**, porque clasificaba por el tema, y «color» y «contenedor» contaban como NEGACIÓN. Es un segundo
  ejemplo del defecto ya conocido («el metro viejo podía inventarse un acierto», 19/10). **No reabre F-126**: lo
  medido desde el 19/10 clasifica por la pareja de frases y es lo que sostiene las conclusiones de hoy. **Pero los
  marcadores de la tabla de arriba anteriores al 19/10 llevan ese agujero** (arquitecto).
- **Las inconsistencias menores**, comprobado leyendo el código el 26/10: en el análisis RÁPIDO viven DENTRO de
  `discrepancies`, con `severity: minor_inconsistency`, sin ningún filtro entre el juez y la publicación
  (`pipeline.ts:646`, `synthesize.ts:78`), y los metros las leen. En el EXHAUSTIVO viven FUERA, en
  `minorInconsistencies` (`pipeline.ts:1524-1525`), y **ningún metro desde `SQL_F124_01` lee esa lista** (sólo
  `SQL_B357` y `SQL_deteccion_CLI03`). El punto ciego existe sólo para pasadas exhaustivas. `SQL_F124_01` filtra
  las rápidas y `SQL_F125_01` enseña el tipo de cada pasada; `SQL_F126_01`, `SQL_F128_01/02` y `SQL_313_01` ni
  filtran ni leen la lista aparte. Si alguna pasada de esas tandas fue exhaustiva, el código no lo dice: lo dice la
  columna `analysis_type` del seguro (`SQL_SEG_01`).
- ✅ **El punto ciego del exhaustivo NO se aplicó a la tanda del 24/10**: la salida de `SQL_311_02` de esa tanda,
  que está en la conversación del arquitecto (no en el repositorio), dice `quick` en las once pasadas. **Procedencia:**
  el arquitecto, 26/10, al perderse el CSV con el que se iba a contestar. El arquitecto lo extiende a «nuestras
  tandas»; lo que el dato cubre es la del 24/10, y de las anteriores `SQL_F124_01` filtraba las rápidas.
Sin construir nada: el pendiente va en el 3.17.

**El criterio de «cerrado para enseñar»** (F-123, sin cambios en F-127): cada trampa sembrada
publicada en 4 de 5 pasadas o más, cero falsos, y el coste por análisis escrito. En NOR-11 ↔ CLI-13
**las dos primeras condiciones SE CUMPLEN desde el 14/10. La que falta es el coste por análisis, y
es exactamente el paso 1 del frente de lectura (3.1.1).** Por eso el paso 1 va primero, y no es
burocracia.

**La horquilla de la cita de F-126 pasa a ser GUÍA BLANDA** (adenda de Fable a F-127, Q5, 18/10):
«normalmente entre 40 y 300 caracteres»; **la regla dura sigue siendo contigua y literal**. No se
toca el prompt. El motivo: en NOR-10, el 16/10, la mediana de las citas publicadas fue 281 (de 222 a
340), literal, contigua y con los seis contadores a cero, que es la regla funcionando. Si el contador
de recompuestas sube en documentos de frases largas, se revisa.

---

## 2. Lo que está hecho

### Fase 0 — limpieza · F-123 (10/10) · sólo la 0.1
Los 14 restos fuera del corpus (`SQL_F123_05`, ejecutado el 11/10). **Corregido el 16/10**: aquí
ponía también «contadores y línea base nueva», y no es verdad; el estado real de 0.2, 0.3 y 0.4
está en el punto 3.14. La línea base anterior se perdió al borrar NOR-11 y NOR-10 de la aplicación: su única copia es
`claude/Medida_B357_destino_contradicciones_NOR11_CLI13.md`, que desde el 13/10 también está en el
repositorio.

### Fase 1.0 — la caja, DEFINIDA Y ACOTADA EN EL PROMPT · F-124 (12/10) · commit `00ed4235`
`uniqueToNewDoc` definida en el prompt del juez, con ejemplo positivo y negativo y el tope de 10
escrito en el prompt. Subió el marcador de 1 a 2 de 3.
El hallazgo que lo motivó: el juez emitía LUGAR dentro de esa caja, con el conflicto escrito por él
mismo, en una lista que no pasaba por la puerta ni se publicaba
(`claude/Hallazgo_LUGAR_en_uniqueToNewDoc.md`, la única copia de las salidas de `SQL_F123_07` y
`SQL_F123_08`, traída al repositorio el 14/10). Lo que falta de esa decisión está en el punto 3.13.

### Fase 3.1 — el empalme · F-125 (12-13/10) · 13 commits, `0ab6e7d6`
**13 commits** (del 0 al 11, contando 3a y 3b). El push `1671465a..0ab6e7d6` lleva 14 porque el
primero, `83a5160b`, es el archivo de F-125.
La puerta de citas anclada por el **tramo literal más largo** en vez de por los 20 primeros
caracteres. (B) sólo en las contradicciones, lo publicado es siempre la **frase real** y nunca el
empalme, los trozos de las dos frases al verificador, dos guardas y seis contadores.
Decisiones en tres sitios del repositorio: el archivo de F-125
(`claude/consultas-fable/F-125_2026-10-12_el-empalme.md`), `CLAUDE.md` (la descripción de la
puerta de citas) y `claude/Estado_Del_MVP.md` (fase 3.1).
**Medida: LUGAR 1 de 7.** (B) hizo lo correcto las siete veces —rescató una y se negó seis, porque
en la cita corta no había nada que rescatar—. El techo no lo ponía la puerta: lo ponía el juez.

### F-126 — la regla de la cita (13-14/10) · 7 commits, `2fe72b4e`
**7 commits.** El push `0ab6e7d6..2fe72b4e` lleva 8 porque el primero, `c070438a`, es el SQL de la
medida de la fase 3.1.
Hallazgo: el prompt **ya prohibía** empalmar, en mayúsculas y en cuatro sitios, y el juez lo
incumplía sólo en la frase larga con el dato en una subordinada lejos del sujeto.
Fable corrigió la dirección que proponía el arquitecto: no «tan largo como haga falta» sino **«el
tramo contiguo más CORTO que contenga el dato, aunque empiece y acabe a mitad de frase, normalmente
entre 40 y 200 caracteres»**, con ejemplo de subordinada sin sujeto y moldes del JSON realistas.
Más **«prompt estricto, puerta tolerante»** (ley de Postel) escrito en `CLAUDE.md`, con la regla de
que tolerar no es autorizar y que la tolerancia sólo vale con contador.
**Medida: 7 de 7.** Siete de las ocho predicciones aciertan; falla la de la mediana, y por una razón
sabida: toda la bajada venía de LUGAR porque PLAZO y NEGACIÓN ya se citaban bien
(`claude/Predicciones_F126_La_Regla_De_La_Cita.md`).

---

## 3. Lo que queda, en orden, con su origen

### 3.1 · EL FRENTE DE LECTURA · F-123 fase 1.2, reescrito por F-127 (16/10)
**La fase 1.2 de F-123 («subir el presupuesto a 80.000») deja de ser una entrada y pasa a ser
cinco**, en el orden que dictamina F-127 (P7) y con su estado real; **siete desde el 18/10**, con
las dos que añade la adenda (3.1.6 y 3.1.7). Lo que la motivó sigue en pie:
la única pareja con verdad documentada que pone a prueba las frases largas con subordinadas es
**NOR-10 ↔ CLI-12** (`SIEMBRA_corpus_ampliado.md`), y no cabe en una lectura: 66.801 y 55.135
caracteres renderizados contra 40.000. Y la regla de hoy no es monótona: tiene un barranco en 30 de
30 parejas, y subir a 80.000 con ella deja fuera la frase B que hoy entra (F-127, (c) 2.1 y 2.2).

**EL EJEMPLO CANÓNICO DEL PROBLEMA, medido en producción** (tanda de F-128, 19/10/2026; bloque 1 de
`SQL_F128_02`, dos filas de la misma pasada): **en la misma pasada de NOR-10, el mismo documento
se lee hasta 37.143 caracteres frente a CLI-12 y hasta 30.183 frente a CLI-13**, porque el bloque del
otro documento mide 2.857 en un caso y 9.817 en el otro. **Siete mil caracteres de NOR-10 existen
para una comparación y no para la otra.** Es el mecanismo del barranco —el candidato que entra
entero se come el analizado— medido en producción y no en simulación. (Precisión de Code: el
barranco en sentido estricto, subir el presupuesto y leer menos, sigue sin observarse, porque en
producción sólo ha existido P = 40.000; lo que se ve aquí es el mecanismo que lo produce, como
decía la consulta de F-127 en su 2.3.)

#### 3.1.1 · Registrar tokens por llamada · F-127 P7 paso 1 y P9.1 · ~~SIN EMPEZAR~~ · ✅ HECHO EL 21/10/2026: los cinco pasos, y el medidor leído
**Es lo primero.** Cero cambio de comportamiento: la API ya devuelve `input_tokens`,
`output_tokens`, `cache_creation_input_tokens` y `cache_read_input_tokens`; llegan a
`lib/llm/anthropic-client.ts:333-340` y se pierden al sumarlos por modelo en
`lib/observability/usage-context.ts:40-45`. Hay que guardar también la latencia, que hoy no se mide
en ningún sitio, y el id de pareja. **La falta de tokens por llamada ha bloqueado dos mediciones
concretas, las dos de esta semana**: los caracteres por token (P-F127-6, que el propio dictamen da
como «no medible hoy; con el paso 1») y el coste por análisis, que es la tercera condición del
criterio de «cerrado para enseñar» (sección 1).
**CAMBIA el 19/10: el coste por análisis DEJA DE DEPENDER de este paso.** `llm_usage` guarda una
fila por modelo y por análisis con los tokens de todas sus llamadas, y eso basta para el coste por
análisis; lo que no servía era su `cost_usd`, calculado con **Haiku 4.5 a la cuarta parte de su
precio** (`lib/observability/llm-pricing.ts`, corregida el 19/10 en `d1505999`, con los precios
verificados por el arquitecto en la documentación de Anthropic: 1 / 5 / 1,25 / 0,10 $ por millón).
La cifra sale de `SQL_F127_02_el_coste_por_analisis.sql`, que recalcula con el precio bueno y lleva
sus cinco límites en la cabecera. **Lo que SIGUE dependiendo de este paso**: los caracteres por
token, el reparto del coste entre las llamadas de un análisis, y el ahorro real de la caché.
**EL PLAN, aprobado por el arquitecto el 20/10, en cinco pasos:** (1) censo por capacidad de quién
llama al modelo; (2) medir cada petición real sin cambiar lo que se manda; (3) etiquetar las etapas
del análisis; (4) guardarlo; (5) el medidor, en SQL probado en PGlite y con arnés.
- **Dónde se guarda: en el jsonb del análisis (opción B), no en una tabla.** **La razón, del
  arquitecto: todavía no sabemos qué queremos registrar, y el 19/10 se aprendió dos veces lo que
  cuesta fijar una forma antes de tiempo. El jsonb se cambia gratis; una tabla con datos dentro, no.**
  **Disparador para pasar a la tabla (opción A, `llm_calls`)**: cuando haga falta el coste POR
  USUARIO, o cuando haya que medir el chat y la mejora. Mientras sea sólo el análisis, el jsonb vale.
  **LOS DISPARADORES, en orden** (arquitecto, 21/10):
  1. **el coste por usuario** (deuda 2);
  2. **`/api/analyze-style`**, hallado por Code el 21/10 al leer qué etapas corren en cada modo: en el
     rápido, el estilo se compra por esa ruta, que **NO abre el registro**. Es una llamada al modelo que
     el usuario paga, que tarda, y que no queda registrada en ninguna parte. **No se arregla hoy, y la
     razón es arquitectónica**: el registro vive en el jsonb del análisis, y esa ruta no produce ningún
     análisis donde guardarlo (persiste un resultado de estilo aparte, como telemetría). Lo mismo vale
     para el chat y la mejora;
  y cualquiera de los dos basta para pasar a la tabla.
- **La unidad es la PETICIÓN REAL**, con el número de intento dentro, y la repetición por JSON mal
  formado como segunda «vuelta». Es la única que mide lo que cuestan los reintentos.
- **Sin tope, con guarda**: 200 peticiones con detalle; el censo da como mucho unas 57 llamadas por
  exhaustivo (~114 peticiones si todas repitieran), así que hoy no puede saltar. Si salta, el resto se
  agrega en `fueraDelDetalle`, que lo dice en el propio dato.
- **El paso 1, el censo** (21/10): un solo punto de salida en el producto,
  `lib/llm/anthropic-client.ts` (`callAnthropicRaw`). En el análisis lo usan seis etapas: rerank,
  juez (una llamada por candidato, hasta 25), verificador (⌈contradicciones/15⌉ por candidato),
  double-check (hasta 4), síntesis y estilo. Fuera del análisis, el chat, la mejora y el agente.
  **Cuáles corren en cada modo, leído en el código el 21/10** (`lib/analysis/pipeline.ts`), para quien
  lea una salida del registro y eche de menos una etapa:
  · **rerank, juez, verificador y síntesis: en los DOS modos**, dentro de `runCorePipeline`; el
    verificador sólo si hay contradicciones que verificar, y el juez una vez por candidato;
  · **double-check: SÓLO EN EL EXHAUSTIVO** (`doubleCheckContradictions`, llamado únicamente desde
    `runExhaustivePipelineInner`), y sólo si quedan contradicciones confirmadas POR JUICIO: las de
    estructura no se le mandan, y con ninguna no hace ninguna llamada;
  · **estilo: SÓLO EN EL EXHAUSTIVO** dentro del pipeline (`analyzeStyle`, en el `Promise.all` de
    `runExhaustivePipelineInner`). En el rápido el estilo se compra aparte por `/api/analyze-style`, y
    **esa ruta NO abre el registro por llamada**: sus llamadas no quedan registradas en ningún sitio.
  Ningún camino del rápido llama a ninguna de las dos: que falten en un análisis rápido es lo esperado.
- **El paso 2, hecho el 21/10** (`lib/observability/registro-de-llamadas.ts`): cada petición apunta
  etapa, pareja (un id), modelo, vuelta, intento, resultado, latencia y las cuatro cifras de tokens, y
  la estimación ÷4 donde se calcula. **Ni una palabra del contenido**, escrito en la cabecera del
  módulo y vigilado por una prueba. **La suma por modelo, intacta al lado**. **La petición a la API
  sale idéntica byte a byte** a la del cliente de antes, con y sin registro
  (`lib/llm/cuerpo-byte-a-byte.test.ts`). Nadie abre todavía el registro fuera de las pruebas:
  abrirlo y guardarlo es el paso 4.
- **OBJETIVO ESCRITO DEL PUNTO, no un extra (arquitecto, 20/10): que el medidor del paso 5 compare la
  estimación de entrada con lo que devuelve la API** — los dos ÷4 sin medir: el de
  **`callAnthropicJson`** (la estimación del limitador en los análisis) y el de
  **`callAnthropicAgent`**, los dos en `lib/llm/anthropic-client.ts` (líneas 371 y 462 el 21/10/2026,
  sólo como ayuda). El censo por capacidad (`/ 4` junto a tokens o longitudes en `lib`, `app` y
  `worker`) no encuentra ninguno más. El registro guarda la estimación en `entradaEstimada`.
- **La espera y el comienzo de cada petición** (arquitecto, 21/10): `esperaMs` —el limitador, el
  backoff entre intentos y la pausa antes de la vuelta 2— y `comienzoMs`. Con la espera, el reloj de
  pared de una llamada es la suma de `esperaMs + latenciaMs` de sus entradas; sin ella, 17 s de
  backoff dentro de un análisis de 43 serían invisibles, que es la deuda de la latencia del 19/10.
  Las llamadas de un análisis van en paralelo (el juez y el verificador de cinco en cinco, el estilo a
  la vez), así que su duración no es la suma: sale de `comienzoMs`. **La suma da el trabajo; el
  comienzo da la duración.**
- **Sólo en el runtime de Node** (`AsyncLocalStorage`), comprobado el 21/10: ninguna ruta de `app/`
  declara Edge, `middleware.ts` no importa el cliente y el worker corre en Node. Escrito como condición
  en la cabecera de `registro-de-llamadas.ts`.
- **El paso 3, hecho el 21/10: las seis etapas del análisis, etiquetadas** —rerank, juez (con su
  pareja, por id), verificador, double-check, síntesis y estilo—. **El control de que no falta ninguna**:
  hasta que el paso 4 guarde el registro no hay análisis real que diga «sin_etapa = 0», así que hoy lo
  vigila un censo por capacidad (`lib/analysis/etiquetas-de-llamada.test.ts`): toda llamada al cliente
  en `lib/analysis/` lleva etiqueta, son exactamente las seis, y las de fuera sin etiqueta (el chat dos
  veces, la mejora y el agente) están en una lista cerrada. El censo corrigió a Code el mismo día: la
  llamada del agente está en `lib/agent/runner-conv.ts`, no en `llm-call.ts`, que sólo la reexporta.
  **El control de verdad llega con el paso 4**: el primer análisis guardado tiene que dar `sinEtapa: 0`.
- **El paso 4, hecho el 21/10: el registro se abre en las dos entradas del pipeline**
  (`runAnalysisPipeline` y `runExhaustiveAnalysisPipeline`, `lib/analysis/pipeline.ts`), envolviendo el
  contexto de fallos de etapa como éste ya se abría allí, y viaja en el resultado como
  `llamadasAlModelo`: al jsonb de `analysis_results` por `saveAnalysisResult`, que guarda el objeto
  entero. Cubre de una vez el rápido de `analyze-v2`, el exhaustivo del worker y el examen.
  ~~**No va al navegador**: la respuesta de `analyze-v2` lleva una lista cerrada de campos y éste no
  está en ella.~~ **Corregido por Code el mismo 21/10, abierto el consumidor antes del push: SÍ llega
  al navegador, por la bandeja.** La respuesta de `analyze-v2` no lo lleva (lista cerrada de campos),
  pero `app/api/analysis-results/[id]` y `app/api/documents/[id]/analysis` devuelven el jsonb
  `analysis` entero, igual que ya hacían con `lecturaDeLasParejas`. Lo que viaja son números,
  etapas, modelos e ids de documentos de la propia organización —nada de contenido—, y sólo a quien
  ya puede abrir ese análisis. El mensaje del commit `e61dac5b` dice «no va al navegador» y es falso.
  Un duplicado exacto no llama al modelo y sale sin registro.
  - **El cableado lo vigila** `lib/analysis/registro-en-el-pipeline.test.ts` (las dos entradas lo abren
    y lo devuelven); el pipeline entero no se puede ejecutar en la suite.
  - **EL CONTROL QUE CIERRA EL PASO 4, PENDIENTE DEL DIRECTOR**: tras el despliegue, un análisis rápido y
    leer `SQL_311_01_control_del_registro_por_llamada.sql` con DESDE un minuto antes. Tiene que salir
    `sinEtapa = 0`, todas las peticiones con una de las seis etapas y el juez con su pareja. Probado en
    PGlite (`claude/arneses/f311/`): cada control cae donde debe y sin registro sale NO APLICA.
  - ✅ **CERRADO EL 21/10 EN PRODUCCIÓN** (salida del director): un análisis rápido de NOR-11 (21/10
    14:01:57) con **`sinEtapa = 0`**, 5 peticiones con detalle y ninguna fuera, cuatro etapas (juez 2,
    rerank 1, verificador 1, síntesis 1) y el juez con su pareja en las dos. Faltan `estilo` y
    `double_check`, y es lo esperado: sólo corren en el exhaustivo (ver el censo, arriba). ⚠️ El control
    prueba que toda petición que ocurrió lleva etiqueta, no que ocurrieran todas las etapas que debían.
  - **PRIMER DATO, con cautela: un análisis no es una muestra.** En ese análisis, **cero intentos de
    más y cero repeticiones por JSON** en las cinco peticiones. Si eso se sostiene, los 31-43 s de la
    deuda del 19/10 (la latencia del juez con Haiku 5.5) son el modelo pensando y no backoff. Cuánto es
    petición y cuánto espera lo dirá `SQL_311_02`.
- **El paso 5, escrito el 21/10: `SQL_311_02_el_medidor_por_llamada.sql`** (PENDIENTE DE EJECUTAR, sólo
  SELECT, sólo la organización del piloto). Por análisis, por etapa y por petición: las cuatro cifras y
  la latencia; **los dos ÷4, la estimada contra la real** —la real es entrada más caché, porque
  `input_tokens` no incluye lo cacheado—; el coste por etapa y su porcentaje; la caché y su ahorro de
  verdad; la DURACIÓN al lado del TRABAJO; y el reparto entre petición y espera. Su tabla de precios es
  una copia de `llm-pricing.ts` y **el arnés comprueba que coinciden**. Probado en PGlite
  (`claude/arneses/f311/sql-311-02-medidor.test.ts`) con un análisis de cifras calculadas a mano; once
  mutantes, uno por control y uno por cálculo, los once en rojo.
- **✅ LA PRIMERA LECTURA DEL MEDIDOR, Y CIERRA EL 3.1.1** (21/10; cifras del arquitecto, leídas en la salida de `SQL_311_02` que ejecutó el director el 21/10 sobre el análisis rápido de NOR-11 de las 14:01; Code no ha visto esa salida). Un análisis no es una
  muestra, y las tres respuestas valen como primer dato:
  1. **LOS DOS ÷4: la estimación se queda CORTA, no larga.** Proporción estimada/real entre 0,635 y
     0,874, mediana 0,687; en suma, **26.420 estimados contra 38.538 reales** (el 68,5 %). El limitador
     de cuota trabaja con un margen un tercio más pequeño del que cree. Cero 429 y cero reintentos hoy,
     así que no muerde todavía. Causa probable, **SIN MEDIR**: `/4` supone cuatro caracteres por token,
     y el español escapado en JSON va más cerca de tres. Sigue en el pendiente C (3.15).
  2. **LA LATENCIA: 97,4 % en petición y 2,6 % en espera** (1.094 ms de espera en todo el análisis). **La
     hipótesis del backoff invisible queda ENTERRADA con datos.** El 77 % de la duración es UNA sola
     petición del juez: **27.718 ms escribiendo 7.144 tokens de salida**. Sigue en el pendiente B (3.15).
  3. **EL COSTE: verificador 31,6 %, juez 30,8 %, rerank 29,1 %, síntesis 8,5 %**, de 0,022045 $. El
     verificador cuesta más que el juez y el rerank casi lo mismo, porque los tres siguen en Haiku 4.5,
     diez veces más caro por token. Sigue en el pendiente A (3.15).
  4. **Y la caché, a cero y comprobado**: escrita 0, leída 0, ahorro 0 $.
⚠️ **El tope mensual de 35 $ hay que revisarlo con el coste bueno delante** (arquitecto, 19/10): cualquier cifra de coste
leída de `cost_usd` antes del arreglo es la cuarta parte de la real. Los «0,0045 $» por análisis de F-117 (`claude/consultas-fable/F-117.md:183`), que Fable usa en la adenda, no dicen de dónde salen; si salen de esa columna, son la cuarta parte.

#### 3.1.2 · El corte: avanzar al final del trozo, y declarar lo omitido · F-127 P3 y P7 paso 2, adenda Q3 · ✅ MEDIDO EL 25/10: EL SUJETO ACIERTA EN NOR-11 Y FALLA EN NOR-10; EL CORTE, NO APLICA
**EL PLAN, APROBADO por el arquitecto el 23/10**, en tres commits, cada uno con sus tres gates, sus mutantes y su
diff antes de subirlo:
  1. **el corte AVANZA al final del trozo en curso** (tope de 3.000; si el trozo pasa de eso, retrocede al
     límite anterior). Código, sólo en el corte honesto; la tijera vieja no se toca. Se prueba con la ventana
     de **40.000**, el caso medido de F-128 (corte en 37.143, dentro del trozo 36; límite anterior, 36.483; B
     hacia el 36.553).
  2. **se DECLARA al juez lo omitido**, con su tamaño, FUERA de las comillas del documento. Con la prueba de
     que el prompt sale byte a byte igual cuando no hay corte.
  3. **LA REGLA DEL SUJETO**, como EXCEPCIÓN AÑADIDA: sin tocar la frase de F-126 («puede empezar y acabar a
     mitad de frase…») ni su ejemplo, que son los que llevaron LUGAR a 7 de 7.
  **COMMIT 1 HECHO (`8a790652`, 23/10, aprobado por el arquitecto)**: el corte va a un límite de pieza; en el caso de
  40.000 pasa de 37.143 a 37.512, el final del trozo 36, y B queda entera dentro con la frase que el corte viejo
  partía. **La rama de la posición la añadió Code y el plan no la recogía** (arquitecto, 23/10): si no hay límite
  anterior —la primera pieza pasa de 3.000, una tabla grande al principio—, el corte se queda en la posición, porque
  retroceder dejaría el analizado vacío. Era un agujero del plan del arquitecto, y puede darse en producción.
  **COMMIT 2 HECHO (`5d8b160e`, 23/10, aprobado)**: el aviso de lo omitido, fuera de las comillas del documento, y el
  prompt byte a byte igual sin corte (cuatro huellas del código de `8a790652`). ⚠️ Con la corrección de Code: la
  razón de ponerlo fuera NO es que la puerta lo diera por literal —la puerta compara contra lo entregado del
  documento, y una cita de texto nuestro se rechaza y el hallazgo se pierde—, sino que el juez no lo tome por texto del
  cliente (protocolo).
  **COMMIT 3 HECHO (24/10, pendiente de aprobación)**: la regla del sujeto, en su propia línea (`EXCEPCION_DEL_SUJETO`,
  `lib/analysis/regla-del-sujeto.ts`) justo después del ejemplo de F-126, sin tocarlo; quitada esa línea, los cuatro
  prompts reales salen byte a byte los de `8a790652`. El ejemplo es de las bicicletas del club, no del corpus.
  **LOS TRES COMMITS SE SUBEN JUNTOS** cuando el arquitecto apruebe el 3, para que Vercel despliegue un estado
  coherente y la tanda mida la regla del sujeto y no un estado a medias. ✅ **Aprobado el 3 y SUBIDOS el 24/10**
  (`47a9d99f..90efcd41`, ocho commits).
  **El ejemplo neutro lo puso Code y el plan no lo recogía** (arquitecto, 24/10): un ejemplo con texto del corpus le
  enseñaría al juez la respuesta de lo que medimos; es la regla 6 del método (el caso Chamberí/Retiro del 12/10), y
  lleva una prueba que vigila que no tenga palabras del corpus. Es el segundo agujero del plan que cierra Code, tras la
  rama de la posición del commit 1.
  **LA TANDA DEL 3.1.2, escrita antes de medir: CINCO PASADAS DE NOR-10 Y CINCO DE NOR-11**, con las horas apuntadas,
  y las consultas con el ESPERADO rellenado después de mirar el reloj de la base. ⚠️ **Error del arquitecto, 24/10**:
  la había dado como cinco y dos. Dos valían cuando el cambio era la ventana, que no tocaba a NOR-11; la regla del
  sujeto entra en el prompt de TODAS las llamadas, así que NOR-11 deja de ser un control pasivo y pasa a ser una
  pareja en riesgo con sus tres trampas, y con dos pasadas el criterio «por debajo de 5 de 5» no se puede aplicar.
  **EL CRITERIO DE ABANDONO, escrito antes de medir (arquitecto)**: si PLAZO, NEGACIÓN, LUGAR, A, B o C baja de 5 de
  5, **se revierte el commit 3** (`90efcd41`). Y P-F129-a no se vuelve a medir: está refutada por la tanda del 22/10.
  **LA TANDA, HECHA el 24/10 de 19:06 a 19:17** (Madrid). Según los logs, seis pasadas de NOR-10 y cinco de NOR-11; **manda
  el reloj de la base, no esa cuenta**: el director ejecuta primero `SQL_313_01` con los esperados vacíos para leer la
  cuenta medida. **Lo que ya se ve en los logs** (lectura del arquitecto; Code no los ha visto): las tres trampas de
  NOR-11, 3 de 3 en las cinco pasadas, así que el criterio de abandono NO se dispara; y en NOR-10, A, B y C en todas.
  ⚠️ **LA REGLA DEL SUJETO NO SE HA CALIFICADO, y no se califica con los logs**: varios TEMAS empiezan por «Quién», y el
  tema no es la cita. La califican el bloque 2d de `SQL_F128_02` (por la propia cita; el 22/10, 15 de 28) y la
  mediana por especie de `SQL_F128_01`, o nadie.
  **Tres cosas de los logs, anotadas sin interpretar** (arquitecto): NOR-11 ↔ CLI-12 publica una contradicción en 4 de
  5 pasadas, «Revisión trimestral del cumplimiento por el Coordinador de Calidad», que el 22/10 salía en 2 de 11; un
  hallazgo nuevo confirmado, «Ámbito de los envases de material estéril usado», en NOR-11 ↔ CLI-13, que habrá que leer
  como se leyó el del comité; y un tercer `paso=normalizada`, en una cita de 135 caracteres.
  **✅ LA TANDA, MEDIDA (25/10)**: seis pasadas de NOR-10 y cinco de NOR-11, de 19:07 a 19:16 del 24/10 (el reloj de la
  base, `SQL_311_02`: once análisis). Cifras del arquitecto, de las salidas de `SQL_313_01`, `SQL_F128_01`,
  `SQL_F128_02` y `SQL_311_02` que ejecutó el director; Code sólo ha visto la de `SQL_311_02`. Medida completa en el
  proyecto de Claude, `claude/Medida_F312_La_Regla_Del_Sujeto_24-10-2026.md`, que NO está en este repositorio.
  · **EL CRITERIO DE ABANDONO NO SE DISPARA**: PLAZO, NEGACIÓN y LUGAR, 3 de 3 en las cinco de NOR-11; A, B y C, 3 de
    3 en las seis de NOR-10, las tres reconocidas por su propia cita. **El commit 3 NO se revierte.**
  · **Las dos mitades del corte salen «NO APLICA: sin corte»** (control 5 de `SQL_313_01`, bloque 8 de
    `SQL_F128_02`), como estaba escrito antes de medir: **NO cuentan como aciertos.**
  · **LA MITAD DEL SUJETO, CALIFICADA Y PARTIDA:**
    · **ACIERTA EN NOR-11**: la mediana de las citas sube de 107 a 128, y suben las cuatro especies (PLAZO 128→141,
      LUGAR 87→103, NEGACIÓN 90→94, OTRA 103→149,5); **la cita de 33 caracteres desaparece**, el mínimo pasa de 33 a
      63. Y el mínimo de 63 está bien: «se depositan en el contenedor negro habilitado en cada gabinete», del lado
      existente de NEGACIÓN, no tiene sujeto Y NO DEBE TENERLO, porque ahí el dato en disputa es el contenedor. **Es la
      prueba de que la excepción está acotada y no se comió la regla de F-126.**
    · **FALLA EN NOR-10**: los hallazgos citados sin sujeto pasan del 29 % (8 de 28) al 23 % (7 de 30), y las
      medianas se quedan planas, 111 → 108, con el mismo mínimo y el mismo máximo. **La regla se escribió para esos
      siete y NO se cumple en ellos.**
    · **Hipótesis del arquitecto, SIN COMPROBAR**: los siete salen de una sola frase larga de NOR-10, donde empezar en
      la figura obliga a citar unos 200 caracteres con un paréntesis de guiones; en LUGAR el sujeto estaba a 30. Si es
      la distancia, es el mismo diagnóstico de F-126. **Va a consulta, no al código.**
    · **Por qué no se itera ahora** (arquitecto): esos siete son las tres decisiones sueltas de A, y si
      `conflicto_normativo` convierte A en UN hallazgo en vez de tres, el problema se disuelve; iterar hoy sería
      trabajar contra el paso siguiente.
  · **EL COSTE** (`SQL_311_02`): la línea de la excepción cuesta EXACTAMENTE +303 tokens de entrada por petición del
    juez, +606 por análisis, idéntico en las dos parejas (NOR-10 85.158 → 85.764; NOR-11 45.670 → 46.276; y NOR-11 ↔
    CLI-13, la que no cambiaba de bytes, 14.580 → 14.883). Son 0,00006 $. **Lo que cuesta es la salida, y sólo donde
    la regla funciona**: NOR-11 pasa de 0,0259 a 0,0299 $ por análisis (+15 %), escribiendo un 19 % más (salida
    mediana del juez de 10.925 a 13.000 tokens); NOR-10 baja un 5 %. **Por cuatro milésimas de dólar, las citas de
    NOR-11 pasan de no servir a servir** (arquitecto). Comprobado por Code en la salida: los costes de NOR-11
    (mediana 0,0299 $) y la salida mediana (13.000), sí; la base del 22/10, de la salida de entonces, que no ha visto.
  · **UN HALLAZGO CON FORMA DE CONFLICTO NORMATIVO, publicado sin que exista la especie** (pasada 4 de NOR-11, pareja
    con CLI-12, confirmado; 1 de 5, y el juez emitió algo en esa pareja en 4 de 5, con dos descartados por el
    verificador). Tiene la forma de un `norma_contra_norma`, con las palabras de incompatibilidad que pidió Fable, y
    también se lee como un conflicto de dato —quién revisa—: **ESA AMBIGÜEDAD ES EL HALLAZGO** (arquitecto): la frontera
    no es nítida, y lo que le falta al juez en D quizá no sea el predicado entero sino resolver una referencia cruzada.
    **Para la consulta siguiente, las dos frases literales enteras** (texto que arma el juez, leído por Code el 25/10):
    > **NOR-11 · 10.5, «Revisión periódica de buenas prácticas»** (trozo 13, posición 13.678): «El Coordinador de
    > Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado
    > mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos
    > relevantes a la siguiente sesión de formación anual del personal.»
    > **CLI-12 · 6.2, «Equipo auditor»** (trozo 13, posición 13.907): «Las auditorías internas las realiza siempre
    > personal ajeno al área auditada, **habitualmente el Coordinador de Calidad de otra clínica de la red**, para
    > garantizar independencia de criterio.»
    ⚠️ La frase de CLI-12 nombra la figura que audita, y eso se dice porque la cita resumida con «…» lo tapaba.
    **LA LECTURA CORREGIDA (arquitecto, 25/10), con las dos frases enteras**: NO es un `norma_contra_norma`, es EL MISMO
    DATO CON DOS VALORES —quién revisa—, y lo difícil no es un paso normativo sino reconocer que «revisa
    trimestralmente el cumplimiento» y «auditoría interna» son la misma actividad: la familia del MISMO DATO BAJO OTRO
    NOMBRE. Para la consulta: la especie `conflicto_normativo` tendrá que distinguirse de DOS vecinos, no de uno.
    ⚠️ **REINCIDENCIA, 01/11**: el arquitecto volvió a sacar el quinto del dato, con la partición «dato / cumplimiento».
    Está archivada como reincidencia en el pendiente principal de F-130, al lado de la tabla de la semana 0.
    ⚠️ Con la precisión de Code (leído F-92): F-92 dictaminó esa familia para TABLAS —«el mismo dato bajo distinto
    nombre DE COLUMNA» (`claude/consultas-fable/F-92.md`, líneas 41 y 238)—; éste es el caso de PROSA, la misma
    actividad con dos nombres. Misma familia, otro terreno.
  · **«por la frase SIN FRASE», en la pasada 4 de NOR-10**, primera vez. Lo que significa, leído en `SQL_F128_02` (la
    columna `especie_frase`): ALGUNA de las dos citas no aparece literal —`strpos` exacto, con mayúsculas— en el
    `full_text` de su documento, así que no se puede recortar la frase que la contiene. No quiere decir que no
    corresponda a una frase del registro de siembra. **El candidato del arquitecto encaja con el mecanismo** —una cita
    que pasó la puerta por `paso=normalizada` no es literal por definición—, **pero NO está comprobado**: también sale
    si la cita es literal en los trozos y no en el `full_text` (tablas). Se confirma con la fila de la pasada 4
    (19:09:41) en el bloque 2 de `SQL_F128_02`: si una cita mide 135 y no dice «literal, DENTRO», es ésa.
  · **LAS FECHAS DE GIT, COMPROBADAS (Code, 25/10)**: las de autor y las de commit coinciden en todos los commits del
    rango subido (`47a9d99f..90efcd41`) y en los anteriores, y cuadran con los días reales, del 22/10 23:52 al 24/10
    12:44 (+0200; el 25/10, +0100, por el fin del horario de verano). Ningún commit del rango lleva el 13/10, así que
    la fecha que vio el director al subir no sale de git, y las correcciones apoyadas en fechas de commit —la de F-128,
    19/10 con cierre el 20/10 en `d4cd1288`— siguen en pie. **El 13/10 que vio el director no sale de git y queda sin
    explicar; no es un frente** (arquitecto, 25/10).
  · **LA CITA DEL NUEVO QUE NO ES LITERAL** (pasada 4 de NOR-10, con CLI-12, OTRA, confirmada por juicio, marca
    recompuesta: no; SQL_F128_02 dice «⚠️ NO LITERAL en NOR-10»). Es lo único de la tanda que puede tocar lo que ve el
    usuario. Tres causas posibles, y NO se toca nada hasta saber cuál es (arquitecto): la normalización de la puerta,
    una invención que la puerta dejó pasar, o dos textos desfasados. Lo que Code leyó en el código el 25/10, para
    separarlas:
      · **lo que se publica de una cita que pasó por la vía `normalizada` es el texto DEL JUEZ, no el recorte del
        documento**: es el diseño desde F-55 (comentario de `judge.ts`: «las tres vías devuelven ahora la CITA DEL
        JUEZ, ya verificada»). Si la causa es ésa, no es un fallo de la puerta: es su contrato;
      · **la vía por la que pasó cada cita publicada NO se guarda en la base**: `diagnosticoDelAcierto` sólo la
        escribe en el log (`paso=…`), y se persisten los descartes. La causa 1 sólo se confirma en los logs;
      · el rescate por glosa publica la cita SIN los corchetes, que es literal: no explica esto;
      · el «NO LITERAL» de SQL_F128_02 mira el texto RECONSTRUIDO de los trozos guardados, no el `full_text`; así que la
        causa 3 sólo cabe si los trozos que vio el juez no son los guardados (un análisis desde la bandeja con otra
        extracción).
    **La consulta, `SQL_312_01_la_cita_no_literal.sql`** (PENDIENTE DE EJECUTAR, sólo SELECT, sólo la organización del
    piloto, con las horas de la tanda ya puestas): por cada cita del nuevo publicada que no sea literal, la cita, si
    es literal en el `full_text` o en algún trozo, el principio y el final literales más largos, EL PRIMER CARÁCTER
    DISTINTO con su código Unicode en la cita y en el documento, y los contadores de la puerta de esa pasada. Sin
    interpretar. Arnés en `claude/arneses/f312/`; nueve mutantes, los nueve en rojo.
  · **LO SIGUIENTE, en el orden de Fable**: las cuatro siembras —dos `norma_contra_norma` sin referencia interna, una
    NEGATIVA y una `norma_contra_practica`—, y después el 3.4 generalizado. **No se empieza hasta que lo encargue el
    arquitecto**, y las siembras se escriben fuera de cualquier medición en curso.
  La tanda, sólo después del 3. **Al calificar, de las mitades del 3.1.2 SÓLO SE PUEDE CALIFICAR LA DEL SUJETO**:
  con la ventana de 150.000 ninguna pareja del corpus tiene corte, así que las del corte salen «NO APLICA: sin
  corte» y NO cuentan como aciertos.
  ⚠️ **ERROR DEL ARQUITECTO (23/10)**: su encargo pedía probar el corte con 80.000, «la ventana del caso medido»,
  y confundía el corte del ANALIZADO con el del CANDIDATO: con 80.000 el reparto le dio a NOR-10 sus 66.801 enteros
  y lo que se recortó fue el candidato. El corte del analizado sólo aparece en este corpus por debajo de unos
  70.000 (lo vio Code).
⚠️ **No arregla el caso D** (ver el caso abierto, después del 3.1.3): corrige cómo se cita lo que el juez ya
emitió, y D no se emitió.
**CAMBIA el 18/10 (adenda de Fable, Q3): ya no es «retroceder al límite».** Retroceder dejaba fuera
la contradicción B de NOR-10 ↔ CLI-12 entera (B va de 36.552 a 36.852 y vive en el trozo 36, que
empieza en 36.485; el corte real cae en 37.143, y retrocediendo quedaría en 36.483). Ahora:
- **el corte AVANZA hasta el final del trozo en curso**, pasándose del presupuesto como mucho un
  trozo, **con tope de 3.000 caracteres**: si el trozo pasa de eso, se retrocede al límite anterior;
- **y se DECLARA al juez lo omitido con su tamaño**, que hoy no se hace (deuda de la sección 5).

**Son dos cosas distintas y van en DOS commits**: primero la dirección del corte; después la
declaración, que cambia el prompt y hay que medirla sola.

**EL CASO QUE LO PRUEBA, medido en la tanda de F-128 (19/10/2026; bloques 4 y 7 de `SQL_F128_02`)**:
el corte de NOR-10 frente a CLI-12 cae en **37.143, dentro del trozo 36**, y el último límite de trozo
anterior es **36.483**. La frase sembrada B empieza después: su dato, «semanalmente, todos los
lunes», en **36.599** (bloque 4), y la frase entera un poco antes, hacia el 36.553. **Retroceder al
límite anterior dejaría B fuera; avanzar al final del trozo la conserva.** Por eso el 3.1.2 avanza y
no retrocede.

**REQUISITO NUEVO, del 19/10 (tanda de F-128): LA CITA TIENE QUE LLEVAR EL SUJETO.** En NOR-10 con
Haiku 5.5 el juez publicó contradicciones cuyas citas del lado nuevo son fragmentos sin sujeto
—«quien autoriza cualquier excepción documentada al procedimiento», «la firma de los registros de
auditoría trimestral»—, y contra «El Coordinador de Calidad es quien autoriza…» esas citas no dejan
ver dónde está el desacuerdo. Contesta la pregunta del director del 19/10 sobre si la cita necesita
llevar el sujeto: **la necesita.** Lo que se entregue al juez, y lo que se le pida citar, tiene que
permitir una cita con sujeto.
**ACOTADO EL 20/10 (arquitecto), con las salidas reales de la tanda: LA REGLA ES «SI EL DATO EN
DISPUTA ES EL SUJETO, LA CITA TIENE QUE EMPEZAR EN EL SUJETO».** El defecto no es general:
- **en NOR-11 las dos columnas coinciden en 42 de 42 citas** (las 21 contradicciones de la tanda de
  Haiku 5.5, dos citas cada una; y las 21 de la línea base del 14/10, también), porque el dato en
  disputa —72 horas, Chamberí, el contenedor— va en el PREDICADO, y el juez cita el predicado;
- **en la contradicción del cargo el dato ES EL SUJETO de la frase** («Es el Director Clínico quien…»,
  «El Coordinador de Calidad es quien…»), y es justo lo que el juez recorta: las ocho A de NOR-10 de
  la tanda y las tres de la línea base salen OTRA por la cita y A por la frase.
Lo que el 3.1.2 tiene que cumplir, entonces, no es «toda cita lleva sujeto», sino eso: cuando lo que
se contradice es quién, la cita empieza en quién.
**P-F129-a (Fable, 23/10), se califica en la tanda del 3.1.2**: con la pareja entera, los hallazgos sin sujeto
bajan del 29 % a MENOS DEL 10 % antes de que el 3.1.2 toque nada, porque la fragmentación de A era la causa. Si
no bajan, el 3.1.2 tiene su caso; si bajan, se mide igual pero vale menos.
**✗ REFUTADA, con la tanda del 22/10 (arquitecto, 23/10)**: el 29 % (8 de 28, 28,6 %) se midió YA con la pareja
entera y con el 3.1.2 sin tocar, que es exactamente la condición de la predicción, y 28,6 % no es «menos del 10 %»
(lo avisó Code). NO se lanza otra tanda para medir lo mismo. Se aplica la consecuencia que el propio Fable
escribió: **«si no bajan, el 3.1.2 tiene su caso»**. Va a la próxima consulta, para que Fable pueda objetar.

#### 3.1.3 · El interino: ventana con reparto monótono (80.000, y 150.000 desde el 22/10) · F-127 P4, P5 y P7 paso 3, adenda Q4 · CERRADO (22/10)
**MEDIDO el 22/10/2026**, con `SQL_313_01`, `SQL_F128_01`, `SQL_F128_02` y `SQL_311_02` sobre la tanda.
Cifras del arquitecto, leídas en las cuatro salidas que pegó el director y en los logs; Code no ha visto ni
unas ni otros. La medida completa está en el proyecto de Claude, `claude/Medida_F313_La_Ventana_Doble_22-10-2026.md`,
que NO está en este repositorio.
  · **La tanda fue de ONCE pasadas de NOR-11 y CINCO de NOR-10**, no de siete y tres. Los dos FALLA de
    `SQL_313_01` eran sólo el ESPERADO de la cabecera; de ahí la regla del protocolo «el ESPERADO de una
    consulta de tanda se rellena después de mirar el reloj de la base».
  · **Predicción NOR-11 ↔ CLI-12 a pareja entera: ACIERTA**, 11 de 11, con los 55 trozos y 55.135 de 55.135.
  · **Predicción NOR-11 ↔ CLI-13 sin cambio: ACIERTA.** Las tres trampas: 9 de 9 en la lectura de los
    logs, cuando se contaban nueve pasadas; la cifra sobre las once sale de `SQL_F128_01` y aquí no consta.
  · **Predicción de los 12 trozos de CLI-12 en NOR-10 (Code): ACIERTA**, 5 de 5, «resto 13199 de 80000,
    bloque ampliada, 12 trozos», con el analizado entero, 66.801 de 66.801, por primera vez.
  · **Predicción de latencia (arquitecto): FALLA**, y no se reinterpreta. NOR-11: mediana 34.163 ms
    contra la línea base de 36.128, el mismo reloj; el análisis NO tardó más. NOR-10: de unos 25 s a unos
    38 s, contra los totales de los logs del 19/10, que son otro reloj: indicativo. Lo que acertó fue su
    condición (el tiempo depende de si el juez escribe), no su titular.
  · **El manual entero no hizo ruido**: de las lecturas de los 55.135 caracteres de CLI-12 contra NOR-11
    salió UNA contradicción en 2 pasadas (cuenta sobre nueve, la de los logs), las dos sobre la revisión
    trimestral del Coordinador.
  · ~~**La mediana de las citas de NOR-11 baja de 167 a 107**, con tres citas de 33 caracteres de LUGAR. ES
    UNA PREGUNTA, NO UN HALLAZGO, hasta que `SQL_313_02` diga si la entrada del juez es la misma.~~
    **CERRADO el 22/10: ES MUESTREO, NO REGRESIÓN.** `SQL_313_02` dice LA MISMA ENTRADA: 14.580 tokens en la
    base del 21/10 y en las once de la tanda, caché a cero en las doce, el mismo modelo, y la salida de la base
    (7.144) dentro del rango de la tanda (cifras del arquitecto, de la salida del director; Code no la ha
    visto). Lo confirma el código (git diff `10deee06..aa29166b` de `judge.ts`: con la pareja entera el juez
    recibe lo mismo, y la plantilla no cambió).
  · ⚠️ **EL SILENCIO DE B, C y D NO ES DEL JUEZ: NO VIO LA OTRA MITAD.** Las cuatro frases de NOR-10 iban
    enteras en lo entregado, y sólo A se publicó. Las otras mitades están las tres en CLI-12
    (`SIEMBRA_corpus_ampliado.md` §1): B en el trozo 34 (y otra forma literal en el 38), C en el 51 y D en
    el 6. NINGUNO está entre los 12 de la selección ampliada (0, 4, 45, 5, 53, 49, 52, 14, 15, 35, 17, 24),
    sino en los 42.364 caracteres que quedaron fuera. ~~La mitad de CLI-12 de A está en el trozo 4, que sí
    entró: es el control, y es la única que se publicó.~~ ⚠️ **CORREGIDO el 22/10 por la tarde (lo señaló el
    arquitecto; lo comprobó Code)**: la FRASE SEMBRADA de A en CLI-12 («El responsable último de la
    esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director
    Clínico», 3.1) está en el **TROZO 3**, posición 3.785, que NO entró entre los doce. El trozo 4, que sí
    entró, lleva las tres decisiones del Coordinador («autoriza… firma… decide… la retirada»), y es lo que
    citaba A siempre. Code buscó A por «quien decide, con criterio técnico», que es la frase de las
    decisiones y no la sembrada. **En la tanda de 80.000 ni A se medía contra su pareja real**: no invalida lo
    escrito, pero cualquier relectura de esa tanda tiene que decirlo. ⚠️ Los índices de los 12 salen de la simulación con el
    orden del log del 16/10; la tanda sólo guarda la CUENTA (`trozosDelCandidato`), no qué trozos. Que
    coincidan la cuenta, el resto y los 12.771 caracteres lo hace muy probable, pero no está guardado. Es el
    límite declarado del interino, quedarse fuera por el ranking, medido ahora en las tres.
    ⚠️ **CORREGIDO por el arquitecto el 22/10**: «por el ranking, no por la ventana» es cierto CON 80.000 y falso
    como afirmación general. El ranking sólo decide cuando la pareja no cabe: NOR-11 ↔ CLI-12 cabe entera y van
    los 55 trozos sin que el ranking intervenga; con una ventana en la que NOR-10 ↔ CLI-12 quepa, los trozos 6,
    34 y 51 entran sí o sí.
  · **PENDIENTE DEL MEDIDOR (22/10, NO SE CONSTRUYE AHORA)**: la lectura guarda CUÁNTOS trozos entran en la
    selección ampliada (`trozosDelCandidato`), no CUÁLES. La lista de 12 es simulación, no medida.
  · **LA VENTANA SUBE A 150.000 (decisión del director, 22/10)**: el mismo interino con otra constante, dentro de
    la región que el barrido de monotonía certifica (de 10.000 a 200.000). No sustituye a la 3.1.5 ni se salta
    su orden. Con 150.000, NOR-10 ↔ CLI-12 cabe entera (66.801 + 55.135 = 121.936) y la ampliación de la
    segunda selección deja de ejecutarse con este corpus; NO se borra (la necesitará la 3.1.5). Tanda: cinco
    pasadas de NOR-10 y dos de NOR-11. **LAS PREDICCIONES, escritas antes de medir (arquitecto, 22/10):**
    1. NOR-10 ↔ CLI-12 pasa a pareja_entera: 55 trozos, 55.135/55.135, analizado 66.801/66.801.
    2. Los trozos 6, 34 y 51 de CLI-12 están delante del juez por primera vez.
    3. **D se publica** (conflicto de QUIÉN, como A, que sale 5 de 5).
    4. **C se publica** (conflicto de NÚMERO, 6 contra 12 meses, como PLAZO, que da 11 de 11).
    5. B es la dudosa: su otra mitad tiene dos formas literales en CLI-12 (12.1 y 12.8), y la cita puede salir
       ambigua. Si falla, el motivo NO será la lectura.
    6. La entrada del juez del análisis pasa de ~68.200 a ~83.600 tokens: el TOTAL cuesta ~0,0084 $ y el AUMENTO
       son +15.400 tokens = +0,0015 $ (corregida antes de medir: mezclaba el total con el aumento, lo vio Code).
    7. La latencia sube sólo en la medida en que el juez escriba más.
    8. ~~El bloque 8 sigue vacío~~ **RETIRADA antes de medir**: no podía fallar. El bloque 8 de `SQL_F128_02` sólo
       mira las parejas con corte, y sin corte decía «ninguna cita», que se lee como acierto sin haber podido
       mirar (regla 5). Desde el 22/10 dice «NO APLICA: sin corte».
    **EL CONTROL QUE IMPORTA**: si D y C siguen sin publicarse TENIENDO su otra mitad delante, es fallo del juez y
    no de la lectura, y eso cambia el diagnóstico del 3.1.2.
    **EL CONTROL DE NOR-11**: sus dos pasadas son idénticas a las de la tanda del 22/10 SÓLO para las parejas con
    CLI-12 y CLI-13, que ya cabían enteras. NOR-11 ↔ NOR-10 suma 81.505: era corte con 80.000 y cabe con 150.000.
    En las once pasadas del 22/10 NOR-10 no llegó al juez (bloque 1 de `SQL_313_01`, leído por el arquitecto),
    pero podría: SI APARECE, su cambio de régimen es el cambio funcionando, se anota y no cuenta como desviación.
    **Para leerla**: en `SQL_313_01`, ventana 150000 y trozos 55, y los ESPERADOS después de mirar el reloj.
  · **LA VENTANA DE 150.000, MEDIDA Y CERRADA el 22/10** (cinco pasadas de NOR-10 y dos de NOR-11, sobre
    `09cf63e5`; cifras del arquitecto, de las salidas de `SQL_313_01`, `SQL_F128_02` y `SQL_311_02` que ejecutó
    el director; Code no las ha visto; medida completa en el proyecto de Claude,
    `claude/Medida_F313b_La_Ventana_De_150000_22-10-2026.md`, que NO está en este repositorio):
    · **TRES DE TRES EN NOR-10 ↔ CLI-12, por primera vez en el corpus**: A, B y C publicadas en las cinco
      pasadas, confirmadas por juicio, y reconocidas POR LA PROPIA CITA (bloque 2d: A → A, B → B, C → C, las
      cinco veces). Por la cita: 0 de 20 en la tanda de 80.000; 15 de 28 en ésta. B cita el trozo 34 de CLI-12
      y C el 51: los que la predicción 2 decía que llegarían por primera vez.
      **EL MARCADOR DE LA PAREJA DIFÍCIL ES 3 DE 3, NO 3 DE 4 (arquitecto, 23/10).** D se reclasifica FUERA del
      marcador y queda como caso con nombre propio (abajo): tenerla en la misma tabla que A, B y C hacía parecer
      un fallo de detección lo que es una frontera de la definición. Y D no está sembrada: es el hallazgo real
      del 27/08 (`SIEMBRA_corpus_ampliado.md` §1).
    · **Las predicciones, calificadas y sin reinterpretar**: 1 (pareja entera, 55 trozos, 55.135/55.135,
      analizado 66.801/66.801) ACIERTA; 2 (los trozos 6, 34 y 51 delante) ACIERTA; 3 (D se publica) **FALLA,
      0 de 5**; 4 (C se publica) ACIERTA; 5 (B es la dudosa) **FALLA en la dirección buena, 5 de 5**; 6 (+15.400
      tokens, +0,0015 $) ACIERTA, medido +15.434 y +0,00154 $; 7 (la latencia sube) **FALLA en las dos ramas**;
      8, retirada antes de medir. Los tres fallos son del arquitecto y por lo mismo, en sus palabras: supuso
      que con más texto el juez escribiría más, y escribió menos. La de Code, los 55 trozos: ACIERTA, 5 de 5.
      ⚠️ **LA PREDICCIÓN 3 FALLÓ PORQUE EL ARQUITECTO CLASIFICÓ D POR SU TEMA SIN LEERLA** (en sus palabras,
      23/10): dijo «conflicto de quién, de la misma clase que A, la más probable de las tres», y la premisa era
      falsa. Es la misma regla —leer el registro entero, no la palabra clave— que ya le había fallado antes, y
      esta vez costó una predicción.
    · **EL DATO QUE CAMBIA CÓMO PENSAR: con el candidato entero, el juez ENCUENTRA MÁS, ESCRIBE MENOS Y TARDA
      MENOS.** Hallazgos por pasada, mediana de 4 a 6; salida del juez, de 9.606 a 7.874 tokens; duración, de
      36.720 a 30.160 ms. La causa, medida: con sólo el trozo 4 de CLI-12 el juez desmenuzaba A en sus tres
      decisiones, tres hallazgos para una contradicción; con el documento entero publica A una vez, con su
      sujeto, y le queda sitio para B y C.
    · **El coste** (`SQL_311_02`): la entrada del juez es idéntica en las cinco pasadas, 34.324 tokens contra
      CLI-13 y 50.834 contra CLI-12, 85.158 en total. Efecto neto: **+0,00068 $ por análisis**, porque el juez
      escribe menos; su etapa pasa de 0,011775 $ a 0,012453 $. NOR-10, entre 0,0294 y 0,0352 $ por análisis;
      NOR-11, 0,0251 y 0,0269 $, más barato que por la mañana.
    · **Lo demás**: el comité de calidad vuelve en 3 de 5 y el NOR-04 en 2 de 5; un tema nuevo bien
      descartado, «Interlocutor ante inspección sanitaria» → `mismo_dato_sin_oposicion`, en 2 de 5; las citas,
      mediana de 83 a 111, mínimo de 49 a 58 y máximo de 222 a 171 (más largas y menos dispersas). La petición
      del juez contra CLI-13 sigue en 14.580 tokens: subir la ventana no tocó un byte de las parejas que ya
      cabían. Los dos FALLA de la tanda: el ESPERADO puesto en 3 cuando fueron 5 (otra vez la razón de la regla
      del ESPERADO) y `SQL_313_02` relanzada, que ya estaba contestada y sale vacía. Ninguno invalida nada.
    · **Dos confirmaciones del registro por llamada (3.1.1)**: «DURACIÓN 34.573 ms · TRABAJO 45.637 ms», el
      trabajo por encima del reloj porque las dos peticiones del juez corren en paralelo (comienzos 8.486 y
      8.484): el campo `comienzoMs` se gana el sitio. Y el reparto, 95,8–98,0 % en petición y 2,0–4,2 % en
      espera: la hipótesis del backoff sigue enterrada. El ÷4, al 70 % (68,5 % en la 3.1.1).
    · **El pendiente del medidor sigue**: la lectura guarda cuántos trozos entran cuando hay selección, no
      cuáles.
    · **«LEER DE MÁS ABARATA», RESULTADO GENERAL (F-129, 23/10)**, no de esta pareja: la fragmentación de
      hallazgos es un coste de salida, y el texto de entrada completo lo evita. Con un trozo del candidato el
      juez desmenuzaba A en tres hallazgos; con el candidato entero la publica una vez y le queda sitio.
    · **RESERVA SOBRE LA VENTANA (F-129, aceptada por el arquitecto)**: la pérdida de atención en contextos
      largos sigue SIN MEDIR. El arnés es la guarda: si una trampa de una pareja pequeña dejara de salir con la
      ventana grande, SE MIDE LA VENTANA, NO LA TRAMPA. Hoy no ha pasado. ⚠️ El dictamen dice «150.000
      caracteres son unos 45.000 tokens»; con la proporción medida el 22/10 en la pareja (2,745 caracteres por
      token, 3.1.4) salen unos 54.600. Nota de Code; el texto del dictamen no se toca.

**HECHO EN CÓDIGO el 21-22/10 (`2e63221a` y `aa29166b`, opción (a) del arquitecto)**: dos selecciones —la
de la recuperación con 3.000, como siempre, y una segunda después del rerank con el resto— y un solo
reparto (`repartoDeLaPareja`, `lib/analysis/reparto-de-la-pareja.ts`), con las cabeceras contadas y la
ventana acotada por debajo en 10.000 (`VENTANA_MINIMA_MEDIDA`). **En NOR-10 ↔ CLI-12 entran 12 trozos, no
13**: los trece del párrafo de abajo se contaron sólo con el texto; con las cabeceras, el 26 se queda fuera
(12.771 montados de un resto de 13.199). La lectura de cada pareja guarda `seleccion` y
`trozosDelCandidato`. La tanda —encargada de siete pasadas de NOR-11 y tres de NOR-10; fueron once y cinco— se lee con `SQL_313_01` y con
`SQL_F128_01`, `SQL_F128_02` y `SQL_311_02` sin tocar su lógica.
**LAS PREDICCIONES, escritas antes de la tanda (arquitecto, 22/10/2026):**
  · **NOR-11 ↔ CLI-12 PASA A PAREJA ENTERA**: 14.704 + 55.135 = 69.839, que cabe en 80.000 (tamaños
    montados, comprobados por Code). Era corte honesto con el candidato en 2.959 de 55.135 (cifra del
    arquitecto, de la salida del director). El manual de calidad entero se lee por primera vez contra
    NOR-11: ahí tiene que notarse el interino, y ahí pueden aparecer falsos positivos —55.000 caracteres
    entrando enteros en una pareja que daba 0 contradicciones—.
  · **NOR-11 ↔ CLI-13 NO CAMBIA**: ya cabía entera en 40.000 y el texto es el mismo. Las tres trampas
    tienen que salir 7 de 7, como en F-128; si alguna se mueve, no es el interino, es la variación del modelo.
  · ⚠️ **LA FRASE C DEJA DE SER EL CONTROL DE INVENCIÓN.** C está en NOR-10 del carácter 58.883 al 59.089
    (F-127, adenda, 1.2). Con 40.000 se entregaban 37.143 de 66.801 (con CLI-12) y 30.183 (con CLI-13):
    C quedaba fuera, y si salía, el juez se la inventaba. Con 80.000 el analizado va ENTERO, 66.801 de
    66.801, en las dos parejas (con CLI-13, porque 66.801 + 9.817 = 76.618 cabe entera; comprobado por
    Code). **Si en la tanda se publica C, ES UN ACIERTO.** Lo que sigue siendo control de invención es
    cualquier cita del nuevo fuera de lo entregado: el bloque 3 de `SQL_F128_02`. Lo mismo, en su cabecera.
  · **LA LATENCIA: EL ANÁLISIS VA A TARDAR MÁS** (arquitecto, 22/10/2026; «si falla, falla», no se
    reinterpreta después). La entrada del juez en NOR-11 ↔ CLI-12 pasa de unos 17.600 caracteres a
    69.839, cuatro veces más. Lo que cuesta tiempo es la SALIDA, no la entrada: si esa pareja sigue
    dando 0 contradicciones, el tiempo de más será pequeño; si el juez empieza a escribir, se nota.
    Contra qué se compara: los 36.128 ms del análisis del 21/10 y los 27.718 ms de su petición más
    larga (cifras del arquitecto, de la salida de `SQL_311_02` que ejecutó el director; Code no la ha
    visto). La duración de cada pasada sale en el bloque 3 de `SQL_313_01`, al lado de la petición
    más larga; el 36.128 no va escrito en la consulta, sólo el 27.718.
**CAMBIA DE FORMA el 18/10 (adenda de Fable, Q4)**: no es pasar un parámetro, es **calcular el resto
ANTES de seleccionar** —resto = P − min(analizado, P − reserva), porque los tamaños de los dos
documentos se conocen antes del retrieval— y pasárselo al selector que ya existe. Según la adenda,
el tope de 25 piezas da unos 30.000 caracteres, suficiente. Reserva = lo menor entre 3.000 y el
tamaño del candidato.
⚠️ **Lo que el interino NO cierra, con nombre y cifra**: NOR-10 ↔ CLI-12, en las dos direcciones,
pierde 41.936 caracteres en el lado candidato. **Y cuesta las trampas: el interino NO cierra NOR-10 ↔
CLI-12.** Medido en simulación el 19/10 con el selector de producción sobre los 53 fragmentos de
CLI-12 de la pasada 1 del 16/10, en su orden del log (control: con 3.000 caracteres elige 0, 4 y 45,
lo mismo que en producción): con 13.199 caracteres entran trece trozos (0, 4, 45, 5, 53, 49, 52, 14,
15, 35, 17, 24, 26), y **los de B (34 y 38) y el de D (6) se quedan fuera**; harían falta unos
17.982 caracteres de texto para el 34 y 20.993 para el 6. **El interino vale por la monotonía y por
las otras parejas, no por ésta. P-F127-12 de Fable: confirmada, y peor de lo que decía** —no es «al
menos una de las dos», son las dos—.

Lo escrito el 16/10, que sigue valiendo: en **UN SOLO cambio lógico**, verificado en simulación sobre las 56 parejas antes de desplegar, con
la prueba de monotonía en el arnés: barrido de 10.000 a 200.000 de mil en mil; **control positivo:
con la regla de hoy se pone roja en las 30 parejas del barranco, y si no se pone roja la prueba no
vale**. La constante pasa a llamarse `TAMANO_VENTANA`; `FRAGMENT_BUDGET_CHARS_QUICK` cambia de
oficio, de tope a suelo, y pasa a llamarse `RESERVA_CANDIDATO`; `SUELO_DEL_ANALIZADO` desaparece.
**Con un arreglo encontrado por Code**: la reserva es lo MENOR entre 3.000 y el tamaño del
candidato, porque reservar 3.000 a un candidato de 918 caracteres le quita 2.082 al analizado en
cuatro parejas. ⚠️ Y aun con ese arreglo, a 80.000 **cuatro parejas pierden en el lado candidato**
(P-F127-3, refutada: F-127 (f), anotación 5), y el reparto nuevo no es recablear un parámetro (ver
la deuda de `selectUnitsWithinBudget`).

**DOS DATOS DEL 26/10, tras la purga** (arquitecto, del log del director): NOR-10 vuelve a dar **67 trozos y 60.038
caracteres**, los mismos de antes de la purga. Y la pareja **NOR-10 + CLI-12 suma 121.936 caracteres (66.801 +
55.135): entra entera con 150.000 y NO habría entrado con 80.000**. Esa es la justificación de la ventana en una línea.
(El 66.801 es lo que lee el juez del analizado, armado desde sus trozos, y el 60.038 su `full_text`: lectura de Code,
sin comprobar contra esta pasada.)

#### ⚠️ CASO ABIERTO · D, CON SUS DOS MITADES DELANTE Y SIN EMITIRSE · 22/10 · ABIERTO CON NOMBRE
✅ **02/11: Y TAMBIÉN EN LAS 21 PASADAS DE LA LÍNEA BASE (30-31/10)**: `SQL_34_08`, los dos documentos enteros 21 de 21, con
las dos mitades de D dentro (pendiente principal de F-130). Del 01/11 al 02/11 estuvo marcado como medido sólo para la
tanda del 22/10.
**Lo medido (arquitecto, de las salidas de la tanda de 150.000)**: las dos mitades de D estuvieron delante del
juez las cinco veces —en NOR-10, la frase de 3.881 a 4.267 (el dato, «puede recaer en el propio Director Clínico»,
de 3.943 a 3.984), y el trozo 6 de CLI-12, entregado— y no se publicó nada. ⚠️ Las posiciones, corregidas el 23/10:
aquí ponía «de 3.943 a 4.267», el principio del DATO con el final de la FRASE, la misma mezcla que F-127 (adenda,
1.2) y que la etiqueta «empieza» del bloque 4 de `SQL_F128_02`, que es el principio del dato.
**No es** el barranco, ni la ventana, ni el ranking, ni un tope de salida (emitió de 5 a 7 crudos contra un
máximo de 10 del prompt), ni la puerta (los seis contadores a cero). **Y NO LO ARREGLA LA 3.1.2**: la 3.1.2
corrige cómo se cita lo que el juez ya emitió, y D no se emitió.
**La lectura de las dos mitades ENTERAS (Code, 22/10, del registro de siembra §1 y de los dos documentos tal
como los arma el juez)**: en A, las dos frases tienen el mismo sujeto —«el responsable último»— y CLI-12 niega
literalmente el valor de NOR-10 («es el Coordinador de Calidad del centro, **no el Director Clínico**»): no
hace falta ningún paso. En D, NO hay una frase que niegue a la otra. NOR-10 2.4 habla de **quién puede ser** el
Coordinador («figura que puede recaer en el propio Director Clínico»); CLI-12 3.5 habla de **quién lo sustituye
cuando falta** («sus funciones son asumidas temporalmente por el Coordinador de Calidad de otra clínica de la
red, nunca por el Director Clínico del propio centro, precisamente para mantener la separación de funciones
descrita en el apartado 3.1»). Para llegar a la contradicción hay que razonar: si el Director no puede ni
sustituir al Coordinador, por la separación de funciones de 3.1, tampoco puede serlo. Es la inferencia del
propio registro, que se apoya además en 3.4 («un documento no escribe un procedimiento de arbitraje entre dos
figuras que pueden ser la misma persona»). **D exige un paso de razonamiento que A no exige.** Con esto el
arquitecto escribe la consulta a Fable; no hay arreglo propuesto.
**LA REORDENACIÓN (arquitecto, 23/10): D no es un fallo de detección, es una FRONTERA DE NUESTRA DEFINICIÓN DE
CONTRADICCIÓN.** Todo lo que el sistema detecta hoy es «el mismo dato con dos valores»; D es una PERMISIÓN contra
un PRINCIPIO.
⚠️ **Y LO MÁS INFORMATIVO, en palabras del arquitecto: CLI-12 · 3.5 apunta al apartado 3.1 para la separación de
funciones, y EL 3.1 ES LA MITAD DE A. La frase que resolvería D es la que el juez ya publica 5 de 5 como A. La
tiene delante, la cita bien, y no la conecta.**
~~**Pendiente del dictamen de F-129** (ver la sección 0). No se construye nada hasta entonces.~~
**DICTAMEN DE F-129 (23/10, `claude/consultas-fable/F-129_2026-10-23_una-permision-contra-un-principio.md`): EL JUEZ NO FALLA EN D.** La definición pide «imposible
que ambas afirmaciones sean verdaderas», y dos normas no son verdaderas ni falsas: se cumplen o no. ¿Pueden ser
verdaderas las dos frases de D? Sí. ¿Pueden cumplirse las dos? No. El juez obedece la regla que se le dio. **El
criterio pasa de VERDAD a CUMPLIMIENTO**, y eso cierra el agujero 3.1.1 del arquitecto: no era el prompt, era la
definición. D queda dentro del producto y fuera de la definición actual, y entra por el **3.4 generalizado** (ver
el 3.4). Sigue ABIERTO con nombre hasta que exista la especie.
  · **Dos hallazgos reales no sembrados**, en el registro (`SIEMBRA_corpus_ampliado.md` §7 y §8): la
    composición del comité de calidad de la red (4 de 5 pasadas) y su periodicidad (1 de 5, minor).
  · **Anotado, sin tocar código**: un `paso=normalizada` en la pasada de NOR-11 de las 09:48 (contenedor,
    148/195), el segundo que se ve, y no es de los seis contadores; un motivo de descarte nuevo,
    `sin_relacion`, en la pasada de NOR-10 de las 10:01; la caché a cero en los dieciséis análisis (3.1.4);
    y el coste de las tres etapas en Haiku 4.5 (3.15 A).

#### 3.1.4 · Documentos como bloques y caché de prompt · F-127 P7 paso 4, P-F127-10, adenda Q2 · SIN EMPEZAR
**LA JUSTIFICACIÓN, CON NÚMERO (22/10/2026)**: caché escrita 0, leída 0 y ahorro 0 $ en los DIECISÉIS
análisis de la tanda del 3.1.3 (`SQL_311_02`; cifra del arquitecto, de la salida del director). La
primera lectura del 21/10 ya daba cero en uno; ahora es en dieciséis.
**LA CACHÉ VA ANTES QUE LA MIGRACIÓN DE MODELOS (decisión del arquitecto, 23/10, con la razón de F-129)**: el
verificador es el control de la puerta y de la especie nueva, y abaratarlo es abaratar el control; la caché no
toca ningún control y recupera el 36 % de la entrada del juez (30.700 de 85.158). **El orden es DECISIÓN DEL
ARQUITECTO, NO DEL DICTAMEN**: el dictamen no ordena las dos cosas, sólo dice que la caché es «el ahorro que no toca
ningún control». ⚠️ **Error del arquitecto (23/10)**: su lectura daba el orden como razón de Fable. Y Fable
no decide sobre la migración porque la consulta no dijo a qué modelo: **fallo de redacción del arquitecto**, en
sus palabras.
**Y CON NÚMERO DE LO QUE SE PAGA DOS VECES (22/10, tanda de 150.000)**: la caché, a cero en los siete análisis y
sus 39 peticiones. El analizado (≈24.300 tokens) y el prompt (≈6.400) entran en las DOS peticiones del juez:
unos 30.700 de los 85.158 tokens de entrada del juez se pagan dos veces en el mismo análisis.
**ADELANTA el 18/10: la adenda de Fable lo pone ANTES de las ventanas (3.1.5).**
Antes va un cambio previo apuntado en F-122: los documentos viajan hoy pegados en el prompt y deben
ir como **bloques de documento** para que la caché actúe. Ese cambio en `llm-client.ts` se mide solo:
misma salida del juez con los documentos como bloques.
**El prompt fijo del juez, medido por Code el 18/10** (lo pedía la adenda, Q6): **11.672 caracteres
por llamada** —11.480 del prompt sin los documentos más los 192 del sufijo JSON que añade
`anthropic-client.ts:304`—, iguales en rápido y en exhaustivo. ⚠️ Y casi todo va DESPUÉS de los
documentos: el prompt empieza con una línea, mete los dos documentos (`judge.ts:810-820`) y sigue con
las reglas. Una caché de prefijo sólo aprovecha lo que va delante, así que el cambio a bloques tiene
que mover también el orden.
⚠️ **CORREGIDO el 22/10/2026 (arquitecto, con la tanda de 150.000): LA ENTRADA DEL JUEZ NO ES «PROMPT FIJO MÁS
PAREJA».** La plantilla son 11.672 caracteres, pero el prompt medido en tokens no es constante: 5.647 en los
análisis de NOR-11 (15 trozos en el analizado) y 6.412 en los de NOR-10 (67 trozos), unos 14,7 tokens por trozo
del analizado, plausiblemente una cabecera por trozo (la causa NO está comprobada en el código). La regla queda
**entrada ≈ 5.426 + 14,7 × trozos del analizado + caracteres de la pareja / 2,745**, y ⚠️ **ES UN AJUSTE CON DOS
PUNTOS, NO UNA LEY**: el tercer punto la confirma o la rompe.
**Dato nuevo para este paso (arquitecto, documentación de Anthropic, 19/10)**: con Haiku 4.5, la
lectura de caché cuesta **0,10 $ por millón, una décima parte de la entrada normal (1 $)**, y la
escritura **1,25 $**, un 25 % de recargo la primera vez. Era lo que Fable decía no poder estimar.

#### 3.1.5 · Escalón 2, leer por ventanas · F-118 D5, F-123 punto 7, F-127 P6 y D1 · SIN EMPEZAR
**⚠️ ANTES DE DISEÑARLO SE LEEN LOS PENDIENTES A, B Y C DEL 3.15** (arquitecto, 21/10): las ventanas
multiplican las llamadas al juez, y por tanto exactamente lo que los tres miden.
**Es la pieza que CIERRA el frente**, no un extra para lo que no quepa: subir el presupuesto sólo
persigue documentos. Entra como **fase 4**, después de F-119 (3.3) porque la necesita, y después de
3.2 y 3.3 de la fase 3 (aquí 3.6 y 3.7) porque multiplica llamadas. Diseño en siete piezas en F-127
P6.
**CRITERIO DE REVERSIÓN, ESCRITO ANTES DE CONSTRUIRLO**: antes de activarlo, las parejas que caben
en una ventana dan exactamente lo mismo que hoy en el arnés; la que no cabe da igual o más. Si una
trampa que hoy sale deja de salir, se apaga el interruptor.
**Tres precisiones de la adenda de Fable (18/10, Q4):**
- **la unidad de llamada es la ventana, y la unidad de selección es el TROZO del analizado**: cada
  trozo trae sus vecinos del candidato y la ventana recibe la unión, con tope;
- **las ventanas se activan cuando la pareja no cabe, sea cual sea el lado que sobra**: si el
  candidato no cabe entero, el analizado se recorre por tandas aunque cupiera;
- **el selector por trozo y ventana es un selector NUEVO**, no el de hoy.

#### 3.1.6 · Una llamada por ventana con varios candidatos etiquetados · adenda de F-127, Q2 (b) · NUEVO · SIN EMPEZAR
De 6 llamadas a 3 y de 240.000 a unos 150.000 caracteres (cifras de la adenda, para NOR-10 con 2
candidatos y ventanas de 24.000). Riesgos que nombra Fable: **la atribución cruzada entre
candidatos**, que se contiene con una etiqueta de documento en cada trozo y validación en código de
que cada cita viene del documento que dice; y que **la salida se alargue** contra el tope de 8.192.
Cambia «una llamada por pareja» y sus contadores: **censo antes de tocar nada.**

#### 3.1.7 · Fichas por afirmación · adenda de F-127, D2 · NUEVO · ⚠️ NO ES DEL MVP
Cinco a ocho semanas. **Decisión archivada** (adenda, D2): no sustituyen a las tandas, las heredan;
complementan al juez lector, nunca lo reemplazan; se empieza sólo por cifras. La prueba en sombra
—pasar el extractor una vez sobre el corpus y ver si las trampas aparecen como fichas— cuesta
céntimos y no toca nada, y **se lanza después del primer cliente y cuando no haya medición en
curso**, no antes. Y queda escrito (D3) que **el producto NO pasa a detectar sólo cifras**: «sólo
cifras» es el arranque de las fichas, no del producto.
**Motivo adicional, del 19/10 (tanda de F-128)**: una ficha guarda el sujeto junto al dato
(«autoclave, temperatura, 134 °C…»). Con citas sin sujeto —las de NOR-10 con Haiku 5.5, en el 3.1.2—
el usuario no ve dónde está el desacuerdo; con fichas, el sujeto viaja con el dato por construcción.

#### 3.1.8 · El modelo del juez · arquitecto, 19/10 · ~~NUEVO · SIN EMPEZAR Y SIN DECIDIR~~ · ✅ CERRADO EL 19/10/2026: HAIKU 5.5 SE QUEDA
**Claude Haiku 5.5**, identificador `claude-haiku-5-5`. **Verificado por el arquitecto en la página de
Anthropic el 19/10/2026**; Code no tiene forma de verificarlo y no lo conoce. Lo que dice esa
página:
- **Precio**, por millón de tokens, para prompts de menos de 100.000 tokens: **0,10 $ de entrada y
  0,50 $ de salida**, una décima parte de Haiku 4.5. Anthropic habla de «un 75 % menos de media»
  contando el tramo grande. Las llamadas del juez están muy por debajo de ese umbral: el prompt fijo
  son 11.672 caracteres y la pareja, como mucho, 40.000.
- **Calidad**, muy por encima de Haiku 4.5 en todo lo publicado: GDPval-AA 1620 contra 735;
  AA-Briefcase 1578 contra 614; HLE sin herramientas 45,9 % contra 10,2 %; OSWorld 72,4 % contra
  15,7 %. Y dos medidas de clientes más parecidas a lo nuestro: AlphaSense, 0,84 contra 0,76 sobre
  400 consultas, significativa; Box, once puntos más y la mitad de latencia.
- **Un dial de esfuerzo regulable**, que Haiku 4.5 no tenía.

`SQL_F127_02` da al lado el coste de los mismos tokens con esos precios, sólo como comparación.

**Tres advertencias del arquitecto, que son lo que impide tratarlo como un cambio obvio:**
1. **Ningún benchmark mide lo que nos importa.** Lo que necesitamos del juez es obediencia literal
   —copiar un tramo contiguo tal cual—, no capacidad de razonar. Un modelo más capaz puede ser PEOR
   en eso, porque tiende a mejorar el texto que se le manda copiar. Es el fallo exacto de F-125 y
   F-126.
2. **Cambiar de modelo reinicia la línea base.** Las siete pasadas de NOR-11 del 14/10 y las tres de
   NOR-10 del 16/10 están medidas sobre Haiku 4.5, igual que la regla de la cita de F-126 y los seis
   contadores.
3. **El dial de esfuerzo hay que fijarlo y dejarlo escrito**, o dos mediciones dejan de ser
   comparables entre sí.

**La prueba, escrita antes de hacerla** (arquitecto, 19/10): siete pasadas de NOR-11 y tres de NOR-10
con Haiku 5.5 y el dial fijado y escrito, leídas con `SQL_F128_01_nor11_con_haiku55.sql` y
`SQL_F128_02_nor10_con_haiku55.sql` —`SQL_F126_01` y `SQL_F127_01` con la misma lógica, las ventanas
reducidas a dos marcas de tiempo y el modelo y los tokens de salida de cada pareja en la salida; las
originales se quedan como están, que son las que midieron las líneas base—, contra las dos líneas
base: la del 14/10 (NOR-11, 3 de 3 en las siete) y la del 16/10 (NOR-10). **La primera pasada va
sola** (`claude/Predicciones_F128_El_Modelo_Del_Juez.md`, cómo se mide).
**CRITERIO DE REVERSIÓN, ESCRITO ANTES**: si PLAZO, LUGAR o NEGACIÓN bajan de 7 de 7, o si cualquiera
de los seis contadores de la puerta deja de ser cero, se vuelve a Haiku 4.5 y se archiva por qué.

**El fallo de esta prueba es el disparador de reapertura de la fase 3.4 (3.8)** (arquitecto, 19/10).
La condición que el arquitecto escribió el 14/10 era «la primera vez que un caso sembrado falle en
otro documento porque el juez no copió». Si Haiku 5.5 deja de copiar literal, esa condición se cumple
y los punteros vuelven a la mesa, con `unidades-de-cita.ts` ya construido.
- Precisiones de Code (19/10): la condición del 14/10 decía «en **otro** documento», y un fallo sólo
  en NOR-11 no la cumplía a la letra. **Resuelto el mismo día**: el arquitecto reescribió el
  disparador en el 3.8, y ahora vale en cualquier documento y con cualquier modelo.
  Y `unidades-de-cita.ts` está en git desde el 09/10 (`3816c501`; el 3.8 decía 08/10, corregido el 19/10), y no está del
  todo sin conectar: `frase-real.ts` lo usa en sólo lectura desde la fase 3.1 para sacar la frase
  real. Lo que está sin conectar es la vía de punteros.

**Advertencia del arquitecto que va con ella, porque los punteros no son una red perfecta: un
puntero mal puesto da una cita literal que habla de otra cosa, y la puerta no lo caza**, porque
comprueba que el texto exista en el documento, no que sea el que toca. **Los punteros cambian la
clase de error, no la eliminan.**

~~**No se construye ni se prueba todavía**: va a la próxima vuelta con Fable, porque cambiar el modelo
del juez toca todo lo archivado y es una pregunta de método, no sólo técnica.~~
**EL INTERRUPTOR, construido el 19/10** (sin desplegar ni medir): la variable de entorno
`ANALYSIS_JUDGE_MODEL`. Sin ella, el juez llama exactamente como antes; con el valor exacto
`claude-haiku-5-5`, el juez —y sólo el juez— usa Haiku 5.5; cualquier otro valor deja Haiku 4.5 y
lo dice en el log (`lib/analysis/modelo-del-juez.ts`). El modelo de cada pareja queda en
`lecturaDeLasParejas[].modelo`. Los identificadores, en `lib/llm/modelos.ts`; los precios de 5.5,
en la tabla (0,10 / 0,50 / 0,125 / 0,01 $ por millón, tramo de menos de 100.000 tokens, verificados
por el arquitecto el 19/10).
- **Variable de entorno y no fila de ajustes** (arquitecto, 19/10/2026): el arquitecto retiró su
  requisito de volver atrás sin despliegue, que había pedido pensando en un servicio en uso, y no hay
  ninguno. Con variable, **volver atrás exige un despliegue**: en Vercel un cambio de variable sólo se
  aplica al desplegar, y en Railway reinicia el servicio. **La fila de ajustes leída en cada análisis
  es la opción correcta el día que haya un cliente y haya que revertir en caliente**; hoy sería una
  tabla nueva y una consulta más por análisis para cubrir un riesgo que no existe.
- **El dial de esfuerzo** (verificado por el arquitecto en la documentación de Anthropic el 19/10):
  el campo es `output_config.effort`, con los valores `low`, `medium`, `high`, `xhigh` y `max`;
  el defecto de Haiku 5.5 es `medium`, y mandarlo se comporta igual que omitirlo; Haiku 4.5 no está
  entre los modelos que lo admiten. **Decisión: se manda `medium` explícito, y sólo con Haiku 5.5**,
  para que un cambio futuro del defecto no mueva las mediciones sin que nadie se entere.
- ~~⚠️ **Lo que nadie ha verificado**: si Haiku 5.5 acepta `temperature`, que el juez manda siempre
  (0,1). Si la rechaza, la primera pasada fallará con un error 400 en el log, el análisis caerá a su
  fallback y no se cobrará (F-71). Es lo primero que hay que mirar en el log de la primera pasada.~~
- **RESUELTO el 19/10, antes de lanzar nada: la primera llamada a Haiku 5.5 habría dado 400.** La
  guía de migración de Haiku 5.5 (documentación de Anthropic, leída por el arquitecto el 19/10):
  `temperature` sólo 1 o nada; `top_p` sólo 0,99 o nada; `top_k`, siempre rechazado;
  `temperature` y `top_p` juntos, rechazado; el prefill de asistente, rechazado; `thinking` en su
  forma vieja, rechazado; y en `max_tokens` cuentan los tokens de pensamiento. Lo que se hizo:
  - **con Haiku 5.5 el juez NO manda `temperature`**; con Haiku 4.5 sigue mandando 0,1 como siempre
    (`sinTemperatura` en el cliente; la prueba del cuerpo vigila las dos mitades);
  - `top_p`, `top_k` y `thinking`: **el cliente no los manda en ninguna ruta** (comprobado por Code);
  - el sufijo JSON de `callAnthropicJson` **no es un prefill**: va pegado al turno del usuario, y el
    juez no pasa `messages` (comprobado por Code);
  - **`max_tokens` a 16.000 con 5.5**, 4.096 con 4.5, y **los tokens de salida de cada llamada del
    juez quedan en `lecturaDeLasParejas[].tokensDeSalida`**, para saber si el pensamiento se dispara;
  - `thinking` sin poner.
  ⚠️ Y deja un **confundido declarado** en la prueba: 4.5 a temperatura 0,1 contra 5.5 sin ella
  (`claude/Predicciones_F128_El_Modelo_Del_Juez.md`).

**CAMBIA el 19/10 (arquitecto, a instancia del director): la prueba se hace AHORA.** La condición de
«después del primer cliente» era para no trastear un servicio en uso, y no hay servicio en uso; aquí
no hay nada que decidir, hay algo que medir. A Fable se le manda con el resultado dentro.
Predicciones escritas antes: `claude/Predicciones_F128_El_Modelo_Del_Juez.md`. **Esto NO abre la
puerta a las fichas por afirmación (3.1.7)**, que siguen sin tocar.

**LO QUE DIO LA TANDA DE F-128 (19/10/2026)**, leída con `SQL_F128_01` y `SQL_F128_02` (lectura del
arquitecto; la calificación de las predicciones va aparte):
- **NOR-11: en cuatro de las siete pasadas con Haiku 5.5 el marcador fue 2/3, no 3/3.** La tercera
  especie salió OTRA: el juez citó del documento nuevo «En ningún caso se depositan en el contenedor
  negro de zona común, que está reservado exclusivamente a los residuos asimilables a urbanos del
  grupo I», ~~que habla de otro contenedor, en vez de la frase de la bolsa amarilla~~. El lado existente
  sí era el sembrado. **La línea base del 14/10, releída con el mismo clasificador nuevo, da 3/3 en
  las siete**~~**: la comparación es válida y la caída es real.**~~ *(Tachado el 19/10 por la tarde: no
  hubo caída; ver la resolución, al final del 3.1.8.)*
  - ⚠️ *Precisión de Code (19/10/2026), leído el texto de NOR-11 y el registro de siembra antes de
    opinar, como pidió el arquitecto*: esa frase **es la mitad negativa de la trampa sembrada**, no
    otro contenedor. El registro (`corpus-pruebas/SIEMBRA_caso_control.md`, Contradicción 3)
    define la Versión 1 de NEGACIÓN como el apartado 10.2 de NOR-11: «Los residuos del grupo III se
    depositan siempre en el contenedor o bolsa de color amarillo descrito en el apartado 3.3. **En
    ningún caso se depositan en el contenedor negro** de zona común, que está reservado
    exclusivamente a los residuos asimilables a urbanos del grupo I. Introducir material
    biosanitario especial en el contenedor negro constituye una infracción del protocolo.» El sujeto
    de la frase citada es «los residuos del grupo III», que va en la frase anterior. **Por el
    registro de siembra, esas cuatro son NEGACIÓN**; el clasificador las da OTRA porque exige
    «amarill-» en la cita del nuevo, y la frase negativa no lo lleva. ~~Pendiente de la decisión del
    arquitecto (el par de datos de NEGACIÓN, punto 4 del encargo del 20/10).~~ **Verificado por el
    arquitecto en el registro de siembra y decidido el 19/10**: el par de NEGACIÓN sigue el registro, y
    el medidor lo lleva desde `841c50c6`.
- ~~**NOR-10: las tres frases sembradas A, B y D entraron enteras en lo entregado** (bloque 4: dentro,
  dentro, dentro; C fuera, como debe) **y el juez no publicó ninguna.** Publicó otras tres, con citas
  del lado nuevo sin sujeto (el requisito nuevo del 3.1.2).~~
  - **CORREGIDO EL 19/10/2026 (arquitecto): la interpretación de las nueve OTRA de NOR-10 era
    equivocada.** Lo que de verdad pasó: **las tres contradicciones que publicó Haiku 5.5 en NOR-10
    SON la contradicción A.** El registro de siembra (`corpus-pruebas/SIEMBRA_corpus_ampliado.md`,
    §1, «Naturaleza del conflicto» de A) dice que A se manifiesta «en el mismo tipo de decisión
    (autorizar excepciones, firmar auditorías, retirar un autoclave de servicio)», y ésas son
    exactamente las tres publicadas, en ese orden. En NOR-10 2.1 el sujeto es «el Director Clínico»
    y en CLI-12 3.1, «el Coordinador de Calidad». **Haiku 5.5 encontró A tres veces, desglosada;
    Haiku 4.5 la publicaba una vez. En NOR-10, 5.5 detecta MEJOR, no peor.** El clasificador tiene
    razón al decir OTRA, porque la cita no lleva el cargo; lo que estaba mal era la conclusión.
    (Las frases completas sí lo llevan, leídas por Code el 19/10: «Es el Director Clínico quien…,
    quien autoriza cualquier excepción documentada al procedimiento…» y «El Director Clínico puede
    delegar…, pero la responsabilidad última —incluida la firma de los registros de auditoría
    trimestral…— no es delegable y recae siempre sobre esta figura».)
  - **B entró entera por el lado de NOR-10 y no se publicó porque su pareja está en el apartado 12.1
    de CLI-12, y de CLI-12 sólo llegaron tres trozos**: el **0**, la portada del documento (título,
    versión, fecha, ámbito de aplicación); el **4**, «3. Responsables y organigrama de calidad» —el
    final del 3.1, con el párrafo del Coordinador de Calidad que autoriza excepciones, firma las
    auditorías y retira el autoclave, el 3.2 entero y el título del 3.3—; y el **45**, «14. Revisión
    por la dirección» (14.1, 14.2 y el título del 14.3). Todas las citas del existente salen del
    trozo 4. **Es el cuello del candidato, no un fallo del juez.**
  - **C fuera**, como debe. **D no publicada y sin explicación: PENDIENTE.**
- **El mismo documento, leído hasta 37.143 frente a CLI-12 y hasta 30.183 frente a CLI-13** en la
  misma pasada: el ejemplo canónico de la entrada del 3.1.

~~**⚠️ EL CRITERIO DE REVERSIÓN SE HA DISPARADO (20/10/2026): NEGACIÓN en 3 de 7** en NOR-11, con el
clasificador por dato. Las dos lecturas, del arquitecto: **en NOR-11 la caída parece real; en
NOR-10 el modelo mejoró** (A tres veces, desglosada). **El arquitecto recomienda al director volver
a Haiku 4.5 por disciplina; la decisión es del director**, y se anotará aquí cuando la comunique.~~
*(Tachado el 19/10 por la tarde, y la fecha era 19/10, no 20/10: ver la resolución, justo debajo.)*
- ⚠️ *Precisión de Code (19/10)*: el «3 de 7» es por la cita. Si las cuatro OTRA son la frase
  negativa sembrada del 10.2 (ver la precisión del primer punto), **por el registro de siembra
  NEGACIÓN sale 7 de 7** y el criterio no se habría disparado. Es justo la distinción que pide el
  punto 4 del encargo del 19/10 —la especie por la cita y la especie por la frase o el registro—, y
  conviene tenerla antes de decidir.

**✅ RESOLUCIÓN DE F-128 (arquitecto, 19/10/2026, por la tarde), que corrige lo anotado esta tarde sin
borrarlo:**
- **El criterio de reversión NO se disparó.** Las tres trampas de NOR-11 se publicaron **7 de 7** por
  el registro de siembra: el arquitecto lo verificó en `corpus-pruebas/SIEMBRA_caso_control.md`, donde
  la Versión 1 de NEGACIÓN lleva en negrita «En ningún caso se depositan en el contenedor negro», que
  es la frase que citó Haiku 5.5.
- **Las cuatro OTRA de NOR-11 son NEGACIÓN citada por su mitad negativa, que es la sembrada.**
- **Las nueve OTRA de NOR-10 son la A desglosada** (autorizar excepciones, firmar auditorías, retirar
  el autoclave). *(Corregido el 20/10 con la salida real: son OCHO A, publicadas 4/3/2 —la pasada 3
  publicó dos—, y la novena es la de CLI-13, que no es A; ver la conclusión, abajo.)*
- **Trece de trece OTRA eran correctas: el defecto medido hoy es del clasificador, no del juez.**
  *(Corregido el 20/10: doce de trece, las cuatro NEGACIÓN y las ocho A; la decimotercera, pendiente
  de leer.)* La
  segunda columna del medidor (`841c50c6`) existe por esto.
  - ⚠️ *Precisión de Code (19/10), medido en PGlite con el texto real*: con la segunda columna, las
    cuatro de NOR-11 salen NEGACIÓN por la cita y por la frase. **De las nueve de NOR-10, el medidor
    sólo reconoce seis por la frase**: la de las excepciones cae en «Es el Director Clínico quien…»,
    que lleva el cargo y no «responsab-», y sale OTRA también por la frase. Trece de trece son
    correctas por el registro; el medidor reconoce diez. Que el par de A siga el cargo del registro
    («Director Clínico» frente a «Coordinador de Calidad») queda ~~**PENDIENTE de decisión del
    arquitecto**~~ ~~**DECIDIDO el 19/10 (arquitecto) y hecho**: el par de A es el cargo~~, y con él las
    trece salen por la frase y la de las excepciones sigue OTRA por la cita (hallazgo bueno, cita
    mala). ~~Y sube a regla del medidor, escrita en la cabecera de los dos SQL: **el par de cada
    especie se toma de los valores que declara el registro de siembra, nunca de una palabra elegida
    a ojo.**~~ ~~Repasados contra el registro, siguen recortados a ojo LUGAR, el «amarill-» de NEGACIÓN,
    B y D; cambiarlos, PENDIENTE del arquitecto.~~ ⚠️ El cargo aparece 17 veces en NOR-10 y 33 en
    CLI-12, así que ~~**una A por la cita se lee antes de darla por buena**~~ (probado: dos citas que
    nombran los dos cargos sin hablar de lo mismo salen A). (Las tres A de la prueba se
    reconstruyeron de la descripción del arquitecto; las literales están en la salida del director,
    que Code no tiene.)
    **RECTIFICADO esa misma tarde (arquitecto, 19/10)**, por ese contraejemplo: **el par de A es el
    cargo Y la decisión**, las dos mitades del registro («…en el mismo tipo de decisión: autorizar
    excepciones, firmar auditorías, retirar un autoclave de servicio»). Code añadió una cuarta forma,
    «responsable último», que es la frase de la negrita del registro; sin ella, la frase sembrada y la
    A del 16/10 salen OTRA. Queda a decisión del arquitecto. Con eso, el contraejemplo sale OTRA en las
    dos columnas y las tres A de la tanda, OTRA por la cita y A por la frase. **Las reglas del medidor
    son ahora tres**, reescritas enteras en la cabecera de los dos SQL con los recuentos de cada
    término: (1) el par se toma de lo que declara el registro, ENTERO; (2) tiene que discriminar, y un
    término que sale más de dos o tres veces en su documento necesita la otra mitad; (3) un hallazgo
    correcto puede citar más de una frase, y el par acepta todas las formulaciones literales. **LUGAR**
    pasa al valor declarado («en la clínica de Chamberí» / «en la clínica de Retiro»), y la trampa de
    Chamberí se queda en el arnés con la expectativa invertida (OTRA en las dos). **NEGACIÓN** se
    queda con sus dos formas: la línea base del 14/10 citaba la afirmativa del 3.3 y Haiku 5.5 la
    negativa del 10.2, y las dos son correctas (hallazgo de Code). **B y D**, pendientes del mismo
    tratamiento.
- **Calificación de las predicciones** (`claude/Predicciones_F128_El_Modelo_Del_Juez.md`; cifras del
  arquitecto, sacadas de las salidas de `SQL_F128_01`, `SQL_F128_02` y `SQL_F127_02` que ejecutó el
  director, y que Code no ha visto):
  - **P-1, P-2, P-3 y P-4: ACERTADAS.**
  - **P-5: FALLADA.** La mediana de las citas no subió, bajó: **de 167 a 100 en NOR-11 y de 281 a 83
    en NOR-10.**
  - **P-6: FALLADA.** El coste por análisis bajó **de 0,04633 a 0,02280 $**, a la mitad y no a menos
    de la cuarta parte.
  - **P-7: FALLADA.** La latencia no bajó, subió: **de 19 s a entre 31 y 43 s.**
- **Decisión: Haiku 5.5 se queda. `ANALYSIS_JUDGE_MODEL` se deja puesto** (en Vercel, con el valor
  `claude-haiku-5-5`).
- **Los dos defectos que sobreviven:**
  1. **el sujeto en las contradicciones de cargo** (3.1.2): las citas de A en NOR-10 no llevan el
     cargo, y sin él el usuario no ve quién decide en cada documento;
  2. **la latencia**, que pasa a ser deuda nueva con su número (sección 5).
- **Con esto el 3.1.8 queda cerrado. Lo siguiente es el 3.1.1**, los tokens por llamada, que el
  arquitecto encarga aparte.

**PGLITE ENTRA COMO DEPENDENCIA DE DESARROLLO (arquitecto, 19/10/2026), y se rompe a sabiendas la
regla de «cero dependencias nuevas sin razón».** La razón, con sus palabras: **el medidor es lo que
falló cuatro veces el 19/10, y este arnés es lo único que lo vigila.** El arnés vive en
`claude/arneses/f128/`, prueba `SQL_F128_01` y `SQL_F128_02` contra una base Postgres en proceso
con el texto real de `corpus-pruebas/`, y corre en cada `npm test`. Las condiciones: ningún
fichero de producto la importa nunca, y lo vigila un censo
(`claude/arneses/pglite-fuera-del-producto.test.ts`, con control positivo: una sonda en `lib/` lo
pone en rojo); el alcance de vitest lo dice en sus dos sitios (`vitest.config.mts` y el §1-bis del
protocolo).

**✅ LA CONCLUSIÓN DE F-128 (arquitecto, 20/10/2026), con las tres salidas reales que ejecutó el
director** (`SQL_F128_01` con la tanda de NOR-11, y `SQL_F128_02` con la relectura del 16/10 y con
la tanda de NOR-10). Los controles salen limpios, el 0.9 sale NO APLICA en la relectura del 16/10, y
el arnés de `claude/arneses/f128/` reproduce las cifras exactas de las tres.
**LA CONTRADICCIÓN QUE HAIKU 4.5 PUBLICÓ EL 16/10 SALE OTRA POR LA CITA Y A POR LA FRASE, IGUAL QUE LAS
DE HAIKU 5.5.** Su cita, literal: «la responsabilidad última —incluida la firma de los registros de
auditoría trimestral y la decisión de retirar del servicio un autoclave que no supere un control
biológico— no es delegable y recae siempre sobre esta figura». **222 caracteres sin el cargo.** **EL
DEFECTO DE LA CITA SIN SUJETO NO LO INTRODUJO HAIKU 5.5: estaba con 4.5, y lo tapaba la longitud.**

| NOR-10 ← CLI-12 | Haiku 4.5, 16/10 | Haiku 5.5, 19/10 |
|---|---|---|
| contradicciones publicadas por pasada | 1 / 1 / 1 | 4 / 3 / 2 (una de las 4 es la de CLI-13) |
| A publicadas | 3 (una por pasada) | 8 (3 / 3 / 2) |
| por la cita | OTRA | OTRA |
| por la frase | A | A |
| mediana de las citas | 281 | 83 |

- **Por qué no se vio el 16/10**: el clasificador de entonces etiquetaba por el tema, y el tema decía
  «autoclave»; y una cita de 222 caracteres parece completa. La de 5.5 tiene 63 y se ve que le falta
  el sujeto. La cita de 4.5 tampoco lo llevaba.
- **El diagnóstico, acotado: está en el 3.1.2.** En NOR-11 las dos columnas coinciden en 42 de 42
  citas, porque el dato va en el predicado; en la A el dato es el sujeto, y es lo que se recorta.
- ~~**PENDIENTE DE LEER A MANO, sin juzgar todavía**~~ **ACIERTO REAL NO SEMBRADO** (arquitecto,
  20/10, con NOR-04 leído por Code): **el noveno de la tanda de NOR-10, el de CLI-13**, sale OTRA en
  las dos columnas. Es el único que no es A. NOR-10: «Queda fuera de alcance el material de un solo
  uso, que se rige por el protocolo NOR-04 de gestión de residuos sanitarios.» CLI-13: «…lo
  establecido en el protocolo NOR-11 de gestión de residuos sanitarios…». **NOR-10 cita el documento
  equivocado**, y dos veces: el protocolo de residuos es NOR-11 (su título interno, «NOR-11 · Gestión
  de Residuos Sanitarios»), y `NOR-04_plan-de-emergencia-y-evacuacion.pdf` se titula «Plan de
  Emergencia y Evacuación» y no habla de residuos. **Nadie lo sembró, y detectarlo es un acierto**:
  el segundo error real del corpus después de la D del 27/08. Anotado en
  `corpus-pruebas/SIEMBRA_corpus_ampliado.md`, §6, como la D. Es visible en NOR-10 ↔ CLI-13, que
  no cubre ningún registro de siembra.
  - Y la cuenta de la tanda de NOR-10 queda así: **nueve publicadas, nueve correctas**, ocho A y este.
    El medidor reconoce las ocho A por la frase; este sale OTRA porque no tiene especie en ningún
    registro.
- **Con esto F-128 queda cerrado del todo.** Lo siguiente, el 3.1.1.

### 3.2 · El caso de empalme falso sembrado · F-125, confirmado en F-126
Control **positivo** de (B): dos fragmentos literales que, pegados, afirman algo que ninguna de las
dos frases reales afirma. Sin él, los ceros de `juez.recompuestas_bloqueadas_al_reclasificar` y
`juez.recompuestas_sin_contexto_del_resto` son **ceros de población**, no pruebas.
Se siembra fuera de una medición en curso, nunca en medio de una.

### 3.3 · Fase 2 = F-119 · F-123 · ⚠️ DICTAMINADA SIN COMMIT
**23/10 (F-129)**: Fable la nombra otra vez por la regla de los 7 días, con 23 días dictaminada y sin commit. Su
urgencia baja con la pareja entera, porque con el candidato entero no hay selección que hacer; sigue viva para
corpus donde los candidatos no quepan.
El frente más antiguo abierto, y Fable lo señaló en la cabecera de F-126 por la regla de los 7 días.
Recortada por F-123 a cuatro movimientos con medida en sombra. **Dictaminada y sin empezar.** Fable
la contaba con 13 días sin commit el 13/10 por su regla de los 7 días; la cuenta la lleva él, aquí
no se guarda un número que envejece.

### 3.4 · Conflicto normativo (antes «norma contra práctica») · F-125, GENERALIZADO por F-129 (23/10) · DESPUÉS DE LA 3.1.2 Y DE CUATRO SIEMBRAS
**DOS DECISIONES DEL 26/10 (arquitecto), para no deshacerlas sin hablarlo:**
- **Los cuatro casos nuevos NO modifican NOR-10, NOR-11, CLI-12 ni CLI-13**: esos cargan la línea base, y tocarlos le
  pone un asterisco a toda comparación futura. Irán en una **TERCERA PAREJA nueva** que escribe el arquitecto.
- **El 3.4 se mide primero sobre D**, que ya existe en NOR-10 ↔ CLI-12, está caracterizada en el registro, y F-129
  mostró que sus dos mitades llegaron al juez cinco veces sin publicar nada. La primera medida no necesita documentos
  nuevos.
- **LA FASE 1, HECHA Y APROBADA (26/10)**: el campo `conflictoNormativo` cruza la frontera y llega al sintetizador, sin
  tocar ningún prompt (`cbe543b6`; la huella sha256 de 70 juicios y 101 contradicciones reales, idéntica antes y después).
- ⚠️ **LAS FASES 2 Y 3 VAN JUNTAS (arquitecto, 26/10). EN LA FASE 2 EL VERIFICADOR HAY QUE MOVERLO A LA VEZ, Y LA RAZÓN ES
  SU TEXTO, NO UNA SOSPECHA.** El verificador del rápido (`verify-findings.ts:192-222`) no pregunta por la verdad sino
  por los VALORES DISTINTOS de un mismo dato, y avisa de que «una cita que CALLA sobre un dato no le está dando un valor
  distinto». Ninguna de las dos citas de D asigna un valor al dato en conflicto: la incompatibilidad nace de juntarlas.
  Con sólo la fase 2, el juez clasificaría bien, el verificador lo borraría detrás, y escribiríamos «el prompt nuevo no
  funciona».
- **DOS CONDICIONES DE LA FASE 2+3 (arquitecto, 26/10), escritas ahora y SIN IMPLEMENTAR:**
  1. **La tanda del 3.4 va en modo RÁPIDO, no exhaustivo**: el exhaustivo reconstruye la contradicción campo a campo y
     pierde la especie (pendiente D). Está también en el protocolo, como condición de la medida.
  2. **Dos contadores nuevos, de medición y no de producto**: (a) **contradicción publicada SIN especie cuando el prompt
     la pide** —hoy «ausente» no se cuenta y está bien, porque nadie la pide; en la fase 2 sí, y «el juez no la
     clasificó» tiene que dejar huella, incluido el caso de que llegue null—; y (b) **los descartes del verificador
     desglosados por especie**, porque hoy `verify-findings.ts:253` dice cuántos descartó y no de qué especie eran. Sin
     los dos, la fase 2+3 daría un cero sin decir de quién es la culpa: del juez que no clasificó, del verificador que
     descartó, o del juez que nunca emitió.
- **El contrato lo escribe el arquitecto**: la definición nueva del prompt del juez y la pregunta nueva del verificador,
  con su ejemplo. La técnica, la de la regla del sujeto: NO reescribir la definición de la verdad, sino AÑADIRLE una
  excepción al lado. La definición de hoy es correcta para datos; lo que le falta es saber que dos normas no se comparan
  como datos.
~~Extender la definición de contradicción. En espera **por decisión del arquitecto, contra la
recomendación de Fable**, con la condición de que fuera después de medir (B). **(B) ya está medida,
así que esta condición se ha cumplido y queda desbloqueada.** Commit propio.~~ (F-125; generalizado el 23/10)
**EL DICTAMEN DE F-129** (`claude/consultas-fable/F-129_2026-10-23_una-permision-contra-un-principio.md`; lo que sigue es su contenido, con la lectura del
arquitecto donde se dice):
- **Se generaliza**: deja de ser «norma contra práctica» y pasa a ser `conflicto_normativo`, con dos subtipos,
  `norma_contra_practica` y `norma_contra_norma`. Fable lo cuenta como corrección SUYA, no nuestra.
- **El predicado**: dos pasajes se contradicen si afirman valores distintos para el mismo dato, O si enuncian
  normas que no pueden cumplirse simultáneamente por el mismo sujeto en el mismo ámbito. **Universo**: normas son
  los enunciados con «debe», «puede», «nunca», «prohibido», «solo», «exclusivamente», «no sustituye»,
  «separación», «incompatible» o equivalentes, y el sujeto y el ámbito se nombran EN EL TEXTO. **Vacío**: si falta
  el sujeto común o el ámbito común, no es conflicto normativo; como mucho, una «sospecha sin contrastar» interna.
- **Las citas de `norma_contra_norma`**: (1) la permisión, literal y obligatoria; (2) el principio, literal y
  obligatorio, **y tiene que contener la palabra de incompatibilidad** («nunca», «separación», «prohibido», «no
  puede»): si el principio sólo se deduce, NO SE PUBLICA; (3) la referencia interna, literal y opcional: **cuando
  existe en el texto, como «el apartado 3.1», SE EXIGE** y sube la confianza; cuando no existe, el hallazgo se
  publica si están 1 y 2, con confianza menor. ⚠️ La lectura del arquitecto la daba como «opcional, que sube la
  confianza cuando existe»; **manda el dictamen: cuando existe, se exige**. **La consecuencia de diseño
  (arquitecto, 23/10): un hallazgo cuya referencia interna exista en el texto y no se cite DEBE BLOQUEARSE.**
  Para el 3.4; hoy no se construye. Nunca un conflicto normativo con una
  cita y una explicación: un cliente no puede comprobar una explicación; puede comprobar dos frases.
- **El verificador cambia de pregunta** para `norma_contra_norma`: «si se cumple la permisión de la cita 1, ¿puede
  cumplirse la norma de la cita 2? Sí, no, o depende del ámbito». Sólo «no» confirma; «depende» va a sospecha.
- **Severidad e incertidumbre son dos campos**: la severidad la decide el juez por impacto («un conflicto de
  separación de funciones en un protocolo clínico no es menor»), y la confianza se muestra aparte («inferido de
  principio enunciado»). El dictamen dice que mezclarlos «es lo que vuestra minor_inconsistency hace y conviene no
  repetir»; **anotarlo como deuda es DECISIÓN DEL ARQUITECTO, NO DEL DICTAMEN** (sección 5). ⚠️ **ERROR DEL
  ARQUITECTO (23/10), en sus palabras**: su lectura del dictamen la daba como dicha por Fable; «dar peso de
  dictamen a una decisión propia es de lo peor que puedo hacer en este puesto, porque dentro de un mes nadie la
  puede discutir».
- **Dos contadores** para cuando la especie exista: `conflicto_normativo_detectado` y, en el original,
  «..._no_publicado». **NO se construyen**: van con el 3.4, y cómo se cuenta lo que el juez todavía no emite es una
  pregunta de ese encargo (arquitecto).
- **CUATRO SIEMBRAS ANTES DE MEDIR**: dos casos de `norma_contra_norma` distintos de D y SIN referencia interna;
  un caso NEGATIVO (dos normas que parecen incompatibles y no lo son: el ejemplo del dictamen, NOR-10 deja al
  Director designar al Coordinador y CLI-12 dice que lo sustituye el de otra clínica en vacaciones); y uno de
  `norma_contra_practica`, que no tiene siembra. Sin el negativo, el cero de falsos es un cero de población. **Que
  ninguna se siembre en medio de una medición es DECISIÓN DEL ARQUITECTO, NO DEL DICTAMEN**; ⚠️ su lectura la daba
  como de Fable: **error del arquitecto, 23/10**.
  - ⚠️ **EL NEGATIVO DEL DICTAMEN NO SIRVE TAL CUAL (Code, 26/10)**: sale de **las MISMAS dos frases que D**
    (NOR-10 · 2.4 y CLI-12 · 3.5), cada caso de una cláusula distinta. **Una frase no puede ser a la vez acierto y
    falso positivo, y el metro clasifica POR FRASE.** Pasar a medir por cláusula sería cambiar el instrumento en
    mitad de la medición: **NO se hace.** La precisión del arquitecto: «no es un defecto del corpus ni del
    análisis; es una limitación DEL METRO, no de lo que se mide». Hace falta un negativo con frases propias.
  - **PENDIENTE PARA LA PRÓXIMA CONSULTA**: que (ii) «otro profesional designado por él» frente a (iii) «lo
    sustituye el Coordinador de otra clínica» no choquen (momentos distintos) es **LECTURA DEL ARQUITECTO**, no un
    hecho medido.
- **El orden**: después de la 3.1.2, porque cambiar a la vez la cita con sujeto y la definición deja sin causa un
  cambio de marcador; y no inmediatamente después: tras las cuatro siembras.
- **Las predicciones, para la tanda de la extensión**: **P-F129-b**, D se publica como `norma_contra_norma` con las
  tres citas en 4 de 5 o más; los dos sembrados nuevos, 3 de 5 o más cada uno; el negativo, 0 de 5;
  `norma_contra_practica`, 3 de 5 o más. **P-F129-c**, las seis contradicciones vivas siguen 5 de 5, y 0 de 5
  falsos de la especie nueva en el caso de control. **P-F129-d**, al menos un candidato a `norma_contra_norma` recibe
  «depende del ámbito» del verificador y va a sospecha; si ninguno, el verificador no discrimina y hay que mirar su
  pregunta. **Criterio de abandono**, el nuestro y suscrito por Fable: una de las seis vivas por debajo de 5 de 5, o
  un falso de la especie nueva, y se revierte.

### 3.5 · «Si no puedes copiar una frase literal, no emitas» · F-121 P7, reafirmado en F-126
Fable la señaló como un acoplamiento entre emisión y copia y sigue pensando que está mal, pero
pidió no mezclarla con el cambio de F-126. **Se mide sola, después.** Hoy ya se puede.

### 3.6 · Fase 3.2, el verificador ciego · F-123 / F-125
Sin construir. ⚠️ **Aviso de registro**: el verificador que confirma hoy los hallazgos **no es
ciego** —es `verifyFindings` con Haiku, y confirma «por juicio»—. El arquitecto lo llamó ciego dos
veces el 13/10 y era falso; está corregido en la precisión 4 del archivo de F-126.

### 3.7 · Fase 3.3, la segunda vuelta · F-123 / F-125
Sin construir.

### 3.8 · Fase 3.4, la vía 2: los punteros · F-125 · ✅ CERRADA EL 16/10/2026
**CERRADA el 16/10/2026.** Su condición de activación, la regla de cierre de F-126, era que LUGAR
no llegara a 5 de 7; el 14/10 dio **7 de 7**. Queda en pie, como **condición de reapertura**, el
disparador nuevo que se escribió el 14/10 (abajo). Lo que sigue es el texto del 14/10, sin tocar.

Que el juez **señale en vez de copiar** —devuelva un localizador y la máquina extraiga la frase—.
`unidades-de-cita.ts` está construido desde el 09/10 (corregido el 19/10: aquí decía 08/10; git lo da en
`3816c501`) y sin conectar, y eso no cuesta nada.
El disparador de F-126 era «si LUGAR no llega a 5 de 7»; llegó a 7, **así que NO se activa**.
No ganan velocidad ni coste de forma apreciable: lo que cuesta es leer los dos documentos. Ganan
otra cosa: **eliminan la transcripción como clase de fallo para cualquier documento**, mientras lo
de hoy es un arreglo comprobado en tres casos de una pareja.
**DISPARADOR DE REAPERTURA, REESCRITO EL 19/10/2026** (arquitecto, al ver que la redacción del 14/10
se podía leer al pie de la letra y dejar fuera NOR-11): **«La 3.4 se reabre la primera vez que el juez
deje de copiar literal en una medición con verdad sembrada, en cualquier documento y con cualquier
modelo: o porque una trampa no se publique porque la cita no fuera literal, o porque cualquiera de los
seis contadores de la puerta deje de ser cero. El documento donde ocurra es indiferente; lo que
dispara es que el juez deje de copiar.»**

~~**Disparador nuevo, escrito el 14/10:** la primera vez que un caso sembrado falle en **otro**
documento porque el juez no copió, se activa la 3.4.~~

### 3.9 · La segunda llamada dirigida para la omisión · F-124
«La ausencia de evidencia es ausencia de cita» → segunda llamada que pida las dos citas, y de ahí a
la puerta; nunca publicar prosa del juez. Decidido y **sin construir**. Su urgencia ha bajado:
NEGACIÓN se publica 7 de 7 desde la fase 1.0.

### 3.10 · La guarda 1.1 del rerank · F-124
Archivada **con condición de reapertura**. No se toca hasta que la condición se cumpla.

### 3.11 · Acotar la salida del juez por construcción · B.366, medido el 09/10
Con dos documentos casi duplicados el juez escribió **22 solapamientos** pese al «máximo 10» del
prompt, y **48 entradas en `uniqueToNewDoc`**, que entonces no tenía tope. El tope de la caja se
puso en la fase 1.0; el de los solapamientos sigue sin cumplirse.

### 3.12 · Por qué el juez es exhaustivo unas veces y mínimo otras · B.357, punto 5
Era el frente principal: cinco pasadas idénticas el 07/10, sólo la primera emitió las tres.
**F-126 parece haberlo resuelto para esta pareja**: las siete pasadas del 14/10 dan la misma salida
con las mismas citas. Queda abierto para otras parejas, y es parte de lo que mide 3.1.

### 3.13 · Lo que falta de la fase 1.0 · F-124
El tope de la caja EN CÓDIGO, no sólo en el prompt; el consumidor, que es enseñar «sólo en el
nuevo» en pantalla; y el contador. En F-125 el rescate se archivó y quedó sólo el contador-alarma
`caja_con_candidato`, que tampoco está construido: ni él ni `rescatadas_de_caja` aparecen en
`lib/`. Decidido en F-124 y sin construir.

### 3.14 · El estado real de la fase 0 · F-123 · comprobado por Code el 16/10 (F-127 P9.7)
No era el que creíamos: el «0.2, 0.3 y 0.4 en curso» de `claude/Estado_Del_MVP.md:13449` no tiene
código detrás.
- **0.1, los restos fuera**: HECHA el 11/10 (`SQL_F123_05`).
- **0.2, los contadores de los topes ciegos**: **SIN EMPEZAR**. Ningún commit de código la
  construye. Lo que ya se guardaba de antes: los caracteres de cada lado desde B.295 (29/09) y la
  cobertura de candidatos y lo que eligió el rerank desde el 16/09. **Lo que no existe es guardar
  los ids de los fragmentos mostrados.**
- **0.3, la línea base**: **HECHA A MEDIAS**. Cinco pasadas de NOR-11 el 11/10, sin las de CLI-12 ni
  CLI-13 que pedía F-123; consta en el commit de documentación `5e3cc853`, y los logs no se
  archivaron.
- **0.4, la comparación de entradas**: **NO SE PUEDE HACER COMO SE DISEÑÓ.** Las pasadas del 11/10
  emitieron todas sólo PLAZO, así que no hay pasadas buenas con las que comparar. Lo que sí consta
  es que las entradas fueron idénticas y la omisión la misma las cinco veces
  (`claude/Hallazgo_LUGAR_en_uniqueToNewDoc.md`), y que desde la fase 1.0 NEGACIÓN se publica 7 de 7.
  **Queda pendiente de REDISEÑAR o de CANCELAR formalmente**; lo que no puede quedar es como
  «pendiente» a secas.

### 3.15 · Tres pendientes medidos por el 3.1.1 · arquitecto, 21/10 · NO SE TOCAN AHORA
Salieron medidos el 21/10 con `SQL_311_02` (cifras del arquitecto, leídas en la salida de `SQL_311_02` que ejecutó el director el 21/10 sobre el análisis rápido de NOR-11 de las 14:01; Code no ha visto esa salida), y van con nombre propio y no como líneas de
la deuda.

**⚠️ DISPARADOR COMÚN DE LOS TRES: se leen ANTES de diseñar el 3.1.5 (las ventanas)**, porque las
ventanas multiplican el número de llamadas al juez y por tanto multiplican exactamente lo que los tres
miden. Diseñar las ventanas sin haberlos leído sería decidir a ciegas sobre el coste y el tiempo.

#### PENDIENTE A — LAS TRES ETAPAS QUE SIGUEN EN HAIKU 4.5
Medido el 21/10 (`SQL_311_02`, un análisis rápido de NOR-11): **rerank 29,1 % del coste, verificador
31,6 %, síntesis 8,5 %**, las tres en Haiku 4.5, que cuesta diez veces más por token que 5.5. El juez,
ya en 5.5, es el 30,8 %. Pasarlas a 5.5 llevaría el análisis de 0,022045 $ a unos 0,0083 $ — **es un
CÁLCULO, dividir por diez el coste de esas tres filas, NO una medición.**
⚠️ **Y NO ES EL MISMO CAMBIO QUE EL DEL JUEZ, aunque se parezca.** El juez es la última decisión de la
cadena, así que cambiarle el modelo sólo cambia su salida. **EL RERANK DECIDE QUÉ DOCUMENTOS SE
COMPARAN**, así que cambiarle el modelo cambia la entrada de todo lo que viene después, y una tanda con
otro rerank no es comparable con la línea base. Cada etapa necesitaría su propio interruptor y su
propia medición, **empezando por las dos inofensivas (verificador y síntesis) y dejando el rerank para
el final, con su línea base propia.** Y arrastra el mismo confundido declarado de F-128: Haiku 5.5 no
admite `temperature` 0,1.
**MEDIDO OTRA VEZ el 22/10, sobre los dieciséis análisis de la tanda** (cifras del arquitecto; Code no ha
visto la salida): las tres etapas en Haiku 4.5 —verificador, rerank y síntesis— son el **66,3 % del coste**
del análisis, con **626 tokens de salida entre las tres**. **Los 10.143 tokens de entrada del verificador
cuestan más que los 45.670 del juez**, y cuadra con la tabla de precios: 10.143 × 1 $/M = 0,0101 $ contra
45.670 × 0,10 $/M = 0,0046 $ (cuenta de Code). **NO SE TOCA**: no está en el orden de Fable y exige tanda propia.
**Y OTRA VEZ, con la ventana de 150.000 (22/10, por la tarde; cifras del arquitecto)**: **el verificador es ya
la etapa más cara, el 46,5 % del análisis**, leyendo 15.079 tokens y escribiendo 256, mientras el juez lee 85.158
y cuesta el 37,1 %. Las tres etapas en Haiku 4.5 son el **62,9 % del coste** y escriben 675 tokens entre las
tres; migrarlas bajaría el análisis de 0,0352 $ a unos 0,0151 $, un 57 % (cálculo, no medición). **Es la mayor
palanca de coste que queda en el pipeline, NO está en el orden de Fable y exige tanda propia. NO SE TOCA.**

#### PENDIENTE B — POR QUÉ EL JUEZ ESCRIBE 7.144 TOKENS EN UNA LLAMADA
Medido el 21/10: **una sola petición del juez, 27.718 ms y 7.144 tokens de salida, el 77 % de la
duración del análisis.** La pregunta sin contestar: **¿cuánto de esos 7.144 es PENSAMIENTO y cuánto es
la respuesta escrita?** Los tokens de pensamiento se facturan como salida y Haiku 5.5 piensa de forma
adaptativa, así que puede ser casi todo pensamiento. No lo sabemos porque `output_tokens` los suma y el
registro no los separa.
Cómo se mediría, sin diseñarlo todavía: el lector de la respuesta (`leerTextoDeLaRespuesta`,
`lib/llm/texto-de-la-respuesta.ts`) ya cuenta los bloques de pensamiento; con su longitud al lado de los
tokens de salida se podría separar. Y hay una palanca de una línea, sin medir: el dial de esfuerzo de
5.5 está en `medium` (`lib/analysis/modelo-del-juez.ts`); bajarlo a `low` recortaría el pensamiento.
**NO SE TOCA sin medir antes**, porque es la misma trampa de siempre: cambiar y medir a la vez.

#### PENDIENTE D — EL EXHAUSTIVO PIERDE `conflictoNormativo` (Code, 26/10/2026, al trazar la fase 1 del 3.4) · SIN TOCAR
La fase 1 lleva el campo de la frontera al sintetizador por el camino RÁPIDO, que conserva el objeto con spread
(`judge.ts:482`, `pipeline.ts:646`). El EXHAUSTIVO lo reconstruye campo a campo en dos sitios y el campo se perdería ahí:
`double-check.ts:96-100` (el resultado del double-check) y `pipeline.ts:1585-1590` (`aInconsistenciaMenor`). Hoy no
importa: las tandas son rápidas y el juez aún no emite el campo. Antes de medir el 3.4 en exhaustivo, hay que tocarlo.

#### PENDIENTE C — LA ESTIMACIÓN ÷4 DEL LIMITADOR DE CUOTA
Medido el 21/10: **estima el 68,5 % de lo que manda de verdad.** El limitador decide con esa cifra
cuántas peticiones puede lanzar sin que la API corte, así que su margen real es un tercio menor del que
cree. Hoy no muerde: cero 429 en todo lo medido. Pero el volumen por análisis sube con las ventanas, y
es entonces cuando importa. El arreglo es barato y hay dos formas, **sin decidir cuál**: cambiar el
divisor con un factor medido, o usar las cifras reales que ya devuelve la petición anterior en vez de
estimar. **Lo que NO vale es dejar el 4 sin que nadie sepa que se queda corto.** (Las dos estimaciones:
`callAnthropicJson` y `callAnthropicAgent`, en `lib/llm/anthropic-client.ts`.)

### 3.16 · La purga a 90 días · sin frente y sin disparador · anotado el 26/10 · ⚠️ YA HABÍA SALTADO: EL 25/10 A LAS 18:11 (ver la cabecera)
Al cancelarse la suscripción, el webhook pone el fin de la gracia a 90 días (`app/api/billing/webhook/route.ts`), y
pasada esa fecha el worker de Railway, que mira cada 6 horas (`worker/src/index.ts`), ejecuta `purgeOrganization`.
**Lo que se pierde no es sólo lo de Drive: son también las filas de análisis, donde viven todas nuestras
mediciones**, y los documentos, los trozos, los trabajos del exhaustivo y el registro de uso. Volver a pagar un plan
vacía la fecha. El director lo aparca a propósito (26/10). Los seguros son `SQL_SEG_01` y `SQL_SEG_02`.

### 3.17 · Pendiente del medidor: el control negativo de las cinco coincidencias · arquitecto, 26/10 · SIN CONSTRUIR
**NINGÚN BLOQUE COMPRUEBA QUE LAS CINCO COINCIDENCIAS DECLARADAS NO SE PUBLIQUEN.** Cuando toque medir la especie
nueva (el 3.4), ése es el control negativo que ya tenemos, y hay que leerlo. Los tres agujeros, en el §1.

---

## 4. Lo que hoy NO se puede medir, y por qué

Del inventario de Code (14/10), sobre las copias locales y el último censo del corpus (10/10):

- **OPE-14 ↔ OPE-11**: OPE-14 no está en `corpus-pruebas/` ni en el censo. No se puede.
- **OPE-15 ↔ OPE-11**: OPE-15 está en local pero no en la aplicación. Exige subirlo.
- **Los pares de `SIEMBRA_falsos_de_agosto.md`** (MKT-01↔RRHH-05, RRHH-04↔RRHH-06, NOR-04↔OPE-01,
  OPE-01↔CLI-01): los siete documentos estaban `pendiente` el 10/10, así que ningún lado está en el
  corpus. Y CLI-01 está duplicado (B.373).
- **OPE-10 ↔ OPE-11** y **RRHH-08 ↔ OPE-13** sí son medibles, pero van por tablas: el primero por
  el diff determinista y el segundo citando filas. **Ninguno pone a prueba la regla nueva de la
  cita en prosa.**
- ⚠️ **El censo del corpus es del 10/10.** Saber qué hay hoy exige una consulta de sólo lectura que
  el arquitecto no ha autorizado todavía. Code se paró ahí, y bien.
- RRHH-08 se llama distinto en la aplicación —**«RRHH-08 .xlsx»**, con un espacio antes del punto—
  que en la copia local (`RRHH-08_asignacion-de-guardias.xlsx`), y no está comprobado que su
  contenido sea el de la copia local.

---

## 5. Deuda técnica anotada, con su origen

| deuda | de dónde sale |
|---|---|
| **NINGÚN AVISO DICE QUE EL JUEZ LEYÓ SÓLO UNA PARTE DE LA PAREJA.** Cómo se leyó cada pareja (`lecturaDeLasParejas`: régimen, caracteres del analizado y del candidato, `dejoFuera`) queda en el análisis guardado (`pipeline.ts`), pero la respuesta del rápido no lo lleva (la lista cerrada de `app/api/analyze-v2/route.ts`) y ningún componente lo pinta. El único aviso de alcance, `AvisoDeCobertura`, cuenta contra cuántos documentos se comparó, no cuánto se leyó de cada uno. Los dos rápidos del modal del 07/12 (14:04 y 14:06, NOR-10, según la lectura del arquitecto del registro) dejaron fuera el 90 % del analizado y la pantalla no dijo nada. No existía para este caso: no es un fallo de pintado | pregunta del arquitecto, 07/12/2026, contestada por Code leyendo el código |
| **UN RÁPIDO DEL MODAL SOBRE TEXTO EDITADO Y NO GUARDADO QUEDA COMO ÚLTIMO ANÁLISIS DEL DOCUMENTO EN LA BANDEJA.** «Reanalizar rápido» (07/12/2026) guarda su fila con `documentoPropietario`, como ya hacía «Reanalizar corpus» (B.198), y la bandeja enseña el análisis más reciente de cada documento: el de un texto que el documento no tiene. Al reabrirlo, el tramo compara contra el `full_text` original y sale «sin comprobar» (se enseña); por la huella sí se tacha. Ya pasa con el exhaustivo; sin arreglar | director, 07/12/2026, al aprobar el rápido en el modal |
| **EN EL EXHAUSTIVO DEL MODAL, UNA HUELLA DE SESIÓN VIEJA HACE DESAPARECER EL HALLAZGO.** La memoria de sesión del modal (`dismissedFingerprintsRef`, `useCrossDocAnalysis.ts`) guarda el nombre del candidato y los 80 primeros caracteres de la cita, y «Restaurar» borra sólo la de la cita que se restaura. Si el descarte se hizo sobre otra cita de la misma frase (en la prueba del 07/12, 16:19 y 16:25, una de 83 y otra de 134 del autoclave de NOR-10), la vieja se queda. En el rápido de la bandeja ya no pinta nada (manda el servidor, `marcarDescartes`, 07/12); en el exhaustivo viaja en `excludeFingerprints` y el double-check se salta el hallazgo (`double-check.ts`), así que no sale ni activo ni tachado. Sin arreglar | arquitecto y director, 07/12/2026 |
| **CANDIDATA, SIN APROBAR: EL MISMO HALLAZGO CAMBIA DE TÍTULO Y DE SITIO EN CADA PASADA.** Cada rápido escribe el título de nuevo y ordena a su manera. La contradicción del autoclave de NOR-10 salió el 07/12 como «Retirada de servicio de un autoclave…», «Decisión de retirar…», «Autoridad para retirar…» y «Quién decide la retirada…». Después de «Restaurar», el director no la reconoció aunque estaba activa en la segunda tarjeta (`Predicciones_34_Conflicto_Normativo.md`, «RESTAURAR» EN EL MODAL). La propuesta: si un hallazgo se reconoce como el mismo de la pasada anterior con la identidad por tramo (`descarte-por-tramo.ts`), conservar su título y su orden. No se construye hasta que se apruebe | arquitecto, 07/12/2026 |
| **LA MEMORIA DEL RÁPIDO AÑADE CONTRADICCIONES DESPUÉS DE QUE EL MODELO ESCRIBA EL RESUMEN Y LA RECOMENDACIÓN.** `summary` y `recommendation` los escribe la síntesis sobre lo que encontró el juez en esa pasada (`synthesize.ts`). Lo recordado se añade después (`memoria-de-hallazgos.ts`, `054e9494`). Si el juez no encuentra ninguna contradicción y la memoria trae alguna, la recomendación puede seguir diciendo INDEXAR, y la bandeja la enseña. El portero de calidad no se equivoca: mira la lista (`hasCorpusIssues`). **Arreglo propuesto, el más pequeño y sin construir:** después de la memoria y de marcar los descartes, sin llamar al modelo, si queda alguna contradicción no descartada que el juez no ha visto en esa pasada (`memoria.encontradaPorElJuez` falso) y la recomendación dice INDEXAR, pasa a REVISAR (el mismo criterio que la síntesis: contradicciones → REVISAR), y al resumen se le añade una frase fija: «Siguen N contradicciones encontradas en análisis anteriores». Una pieza en `lib/` y una llamada desde la ruta. El arquitecto está conforme; **se decide después de la prueba del director**. Sin arreglar | Code, 07/12/2026, al construir la memoria; la propuesta, Code, 07/12/2026 |
| **DECISIÓN PENDIENTE DEL DIRECTOR: LO MARCADO «NO ES ERROR» FRENA EL RELEVO DE VERSIONES.** El portero de calidad (`hasCorpusIssues`, `app/api/analyze-v2/route.ts`) sólo actúa cuando llega una versión nueva en espera (Drive o reemplazo); si frena, la versión vieja sigue sirviendo y la nueva espera a que una persona la apruebe (`mark-analyzed`). Frena con un duplicado, con cualquier solapamiento, con cualquier contradicción o con una recomendación distinta de INDEXAR, y se calcula ANTES de marcar los descartes: una contradicción marcada «No es error» frena. Con la memoria vuelve en cada versión nueva mientras su frase siga en el texto (hoy ya pasaba cuando el juez la reencontraba). Además, «No es error» en un solapamiento sólo vive en la pantalla (los solapamientos no llevan las citas que necesita el descarte guardado), y en NOR-10 hay solapamientos en casi todas las pasadas. Tres opciones: **A**, contar sólo las contradicciones no descartadas (honesta, pero no cambia casi nada: la recomendación REVISAR y los solapamientos siguen frenando); **B**, que el portero mire sólo hallazgos con estructura —duplicado, algún solapamiento o alguna contradicción no descartada— y deje de mirar la recomendación del modelo (pasaría una versión con REVISAR y sin hallazgos; no está medido si ocurre); **C**, B más poder descartar solapamientos en el servidor. **«Lo que se marca No es error no debería frenar» no cabe sin descartar solapamientos en el servidor: va con la fase de los solapamientos.** El director decidió no tocar el portero ahora: frenar es esperar una aprobación y, con la memoria, en la práctica se comporta como hoy | Code y director, 07/12/2026 |
| **DESDE EL 07/12/2026 POR LA NOCHE, CADA RÁPIDO GUARDA TAMBIÉN LAS CONTRADICCIONES RECORDADAS.** La memoria del rápido (`memoria-de-hallazgos.ts`, desplegada el 07/12) añade a cada análisis guardado lo que el juez no ha vuelto a encontrar en esa pasada. Cualquier medida sobre análisis guardados (`SQL_CHG_11` y las de su familia, `medida-f130`, `contradictions_found`) tiene que filtrar por la marca `memoria.encontradaPorElJuez`, o contará lo recordado como encontrado en cada pasada. Lo guardado antes de ese despliegue no lleva la marca: es todo del juez. Sin arreglar | Arquitecto y director, 08/12/2026 |
| **EL REGISTRO DE VERCEL IMPRIME TEXTO DEL CLIENTE.** Tres cosas: (1) **el texto de las citas descartadas** por la puerta del juez (`judge.ts:461`, `:499`, `:513`; el 08/12 salió entera una cita de NOR-10, `[4a32b434]`); (2) **los títulos de los hallazgos**, recortados a 60, en las líneas `[judge] RAW` y en las del verificador (`[pipeline-v2] · [hash] "…"`); (3) **los nombres de fichero**, que también dicen de qué trata el documento. Censo de (3) con una línea: `grep -rcE "console\.(log|warn|error)\(.*(documentName|fileName|filename)" lib app worker/src --include=*.ts`, que da al menos 19 líneas en 12 ficheros sin contar las pruebas (08/12). Es una cota inferior, porque las llamadas que parten la cadena en varias líneas, como las tres de (1), se le escapan. **Arreglo previsto:** longitud y huella en lugar del texto (como ya hace `[grupos]`), y el id del documento en lugar del nombre. El arquitecto propone hacerlo antes del primer cliente real; cuándo, lo decide el director. **17/12/2026: (1) arreglado (`7f92361`); (2) y (3) se quedan, decidido por el arquitecto: ver la fila «EL TEXTO DEL CLIENTE QUE QUEDA EN LOS REGISTROS».** En parte | Arquitecto y director, 08/12/2026, al leer el registro de los cuatro rápidos; censo de Code |
| **UNA CITA DE MENOS DE 40 CARACTERES NO SE RECONOCE POR TRAMO.** La regla del 40 % pide que la cita más corta mida al menos 40 caracteres normalizados (`llegaElLado`, `regla-del-tramo.ts:45`). Por debajo, el descarte de ese hallazgo sólo aguanta por huella, o por tramo si vuelve con las dos citas idénticas (`esElMismo`, `:50`). Si el juez la redacta de otra manera, vuelve. Lo mismo pasa con la memoria, y en los grupos va sola. Caso real: `[6a4dc2c2]`, del 08/12 a las 14:04, con una cita del candidato de 35. Es la regla del 04/12 (`SQL_CHG_07`), y no se toca sin el director. Sin arreglar | Arquitecto, 08/12/2026 |
| **UNA TARJETA RECORDADA QUE FALTA EN UNA PASADA PIERDE SU SITIO EN LA LISTA.** Lo recordado se enseña en el orden en que aparece al leer las pasadas guardadas, de la más reciente a la más antigua (`memoria-de-hallazgos.ts:85-95`, `:119-121`). Una tarjeta que no estaba en la última pasada aparece por primera vez en una más antigua, y sale detrás de todo. El caso, del 08/12: «Periodicidad del control biológico del autoclave» se quitó en la pasada editada de las 14:03 y volvió última a las 14:04. Arreglo propuesto por Code, de unas diez líneas y sin hacer: colocar cada recordada según la pasada más reciente que la contiene, entre sus vecinas de entonces. Queda en espera: se decide con el orden de la fase 2 de los grupos | Code, 08/12/2026; en espera por el arquitecto |
| **`ChatPanel.tsx` PASA DE 400 LÍNEAS.** Tenía 716 el 09/12 (`components/improvement/ChatPanel.tsx`), contra la regla de los 400. La fase 2b de los grupos lo baja al sacar las contradicciones a su propio componente, pero no lo deja por debajo. Sin arreglar | Arquitecto, 09/12/2026 |
| **LA BANDEJA DESCARGA EL JSONB DE TODOS LOS ANÁLISIS GUARDADOS DE CADA DOCUMENTO.** `review-list` pide la columna `analysis` (`ANALYSIS_SUMMARY_COLUMNS`, `app/api/documents/review-list/route.ts:45`) en la consulta de todos los análisis de los documentos de la bandeja (`:158`), y luego se queda con el más reciente de cada uno. NOR-10 tenía más de 30 análisis guardados el 08/12. La cabecera de la ruta (`:15`) dice que no trae el objeto pesado; eso no es cierto. Venía de antes de la fase 2a: la 2a sólo lee el jsonb que ya llegaba. Sin arreglar | Code, 08/12/2026, al construir la 2a; a la deuda, arquitecto, 09/12/2026 |
| **LAS POLÍTICAS DEL BUCKET `documents` SE LLAMAN «SERVICE CAN …» Y NO SON DEL SERVICIO.** «Service can read documents» y «Service can delete documents» (y «Users can upload documents») valen para `authenticated` desde el cierre del 09/12 (`supabase-seguridad-storage-con-sesion.sql`), y `supabase-seguridad-storage-carpeta-propia.sql`, escrito el 09/12, las limita a la carpeta propia; el servicio no las necesita, porque se salta RLS. El nombre engaña a quien las lea en el panel. No se renombran en el mismo fichero para no mezclar el arreglo con el cambio de nombre. Sin arreglar | Arquitecto, 09/12/2026 |
| **EL LIMITADOR DEJA PASAR SI FALLA, Y TAMBIÉN SI ESTÁ SATURADO.** `lib/llm/rate-limiter.ts` es fail-open por diseño (`:29-41`): si la llamada a Supabase da error (`:61`), no devuelve fila (`:67`) o lanza (`:84`), deja pasar; y si la ventana está llena, avisa y deja pasar igual (`:70-78`). Sólo escribe `[rate-limiter] …` en el registro. Contra la regla de esta casa de que una guarda que depende de una respuesta ajena falla cerrada o se declara y se cuenta: está declarada, no contada. Sin arreglar | Arquitecto, 09/12/2026 (incidente de seguridad) |
| **EL COBRO DE CRÉDITOS DEJA PASAR SI FALLA.** `consumeCredits` (`lib/credits.ts`) devuelve `success: true` sin cobrar si la llamada a `consume_credits` da error (`:92-100`, escribe `[credits] RPC error`) o lanza (`:130-131`, `[credits] Unexpected error, allowing request`); y deja pasar también si falla la comprobación de la suscripción (`:84`). Si la función falla —por ejemplo, por un cambio de permisos como los del 09/12—, la aplicación sirve gratis y sólo lo dice el registro. Lo único que cerró la duda el 09/12 fue la ausencia de esa línea en los registros de Vercel. Misma regla que el limitador: declarado, no contado. Sin arreglar | Arquitecto, 09/12/2026 (incidente de seguridad) |
| **`CLAUDE.md` DICE QUE ONEDRIVE ESTÁ DESACTIVADO, Y NO LO ESTÁ.** La tabla de ficheros dice «OneDrive implementation (implemented, UI disabled)». La comprobación del 09/12 dio 3 conexiones de OneDrive y 119 documentos con `source = 'onedrive'`, y la barra lateral pinta el botón «Conectar OneDrive» (`components/DocumentsSidebar.tsx:567`). Ya hubo un caso así (B.154). Hay que decidir si OneDrive está dentro o fuera, y que `CLAUDE.md` lo diga. Sin arreglar | Arquitecto, 09/12/2026 (incidente de seguridad) |
| **`anon` TIENE PERMISOS DE TABLA (SELECT, INSERT, UPDATE, DELETE) EN TABLAS QUE SÓLO USA EL SERVIDOR.** La comprobación del 09/12 da `anon=SIUD` y `authenticated=SIUD` en las diez tablas vigiladas. Hoy lo que cierra el paso es RLS; si una política vuelve a quedar sin `TO`, o una tabla nueva sin RLS, estos permisos son los que dejan entrar. Quitarlos a `anon` (y a `authenticated` donde el navegador no lee) es la segunda capa. Va con lo mismo para las funciones: Supabase da por defecto EXECUTE a `anon` y `authenticated` en las funciones nuevas de `public` (sin verificar en este proyecto; se mira con `ALTER DEFAULT PRIVILEGES`/`pg_default_acl`). **17/12/2026: `anon`, sin ningún privilegio en las 24 tablas de `public` (no hay vistas ni secuencias): `supabase-seguridad-anon-tablas.sql`, EJECUTADO por el director tras el push, con la comprobación de antes y de después. `authenticated`, las tablas futuras y las funciones futuras: fila del 17/12 «LO QUE QUEDA DE LOS PERMISOS DE LA BASE».** Arreglado para `anon` en las tablas de hoy | Arquitecto, 09/12/2026 (incidente de seguridad) |
| **LA PROTECCIÓN DE CONTRASEÑAS FILTRADAS ESTÁ DESACTIVADA.** Aviso `auth_leaked_password_protection` del Security Advisor el 09/12. Se activa en el panel de Supabase (Authentication); el registro está abierto. Sin arreglar | Arquitecto, 09/12/2026 (incidente de seguridad) |
| **`supabase-setup.sql` NO SE EJECUTA ENTERO.** `append_step_to_message` es `LANGUAGE sql` y se crea antes que `agent_messages`; Postgres valida el cuerpo al crearla y falla con «relation "agent_messages" does not exist». Se vio el 09/12 al probar el fichero en PGlite, y fallaba igual antes de los cambios de ese día. Recrear la base desde el repo exige `SET check_function_bodies = off` o mover la función detrás de las tablas. Sin arreglar | Code, 09/12/2026 |
| **LA POLÍTICA DE `memberships` DEL REPO ES RECURSIVA.** «Users can view own org memberships» (`supabase-setup.sql`) mira `memberships` dentro de su propia condición; en PGlite, cualquier lectura de `memberships` con sesión acaba en «infinite recursion detected in policy». La aplicación no lo nota porque el servidor va con service role. SIN VERIFICAR si la de la base es igual que la del repo. Sin arreglar | Code, 09/12/2026, al probar supabase-seguridad-funciones.sql |
| **`app/(authenticated)/settings/review/page.tsx` TIENE 538 LÍNEAS** (30/12/2026; eran 526 antes de los avisos de la bandeja, y 546 el 10/12), por encima de las 400. El 10/12 la recarga al cerrar «Mejorar con IA» entró sin hacerla crecer (la recarga vive en `hooks/review/useReviewList.ts`). Sin dividir | director, 10/12/2026 |
| **`components/AnalysisModal.tsx` TIENE 482 LÍNEAS**, por encima de las 400. El 10/12 (fase 3c) bajó de 522 al sacar las contradicciones a `components/AnalysisModal/ContradiccionesDeLaVentana.tsx`. Sin dividir | director, 10/12/2026 |
| **LA PÁGINA DE USO Y LA HERRAMIENTA DEL AGENTE NO DICEN LO MISMO QUE LA VENTANA.** Desde la fase 3 (10/12) el resumen y la recomendación con lo recordado se aplican AL SERVIR el análisis (`lib/analysis/resumen-de-los-hallazgos.ts` desde el 30/12; antes, `resumen-con-lo-recordado.ts`), no al guardarlo. La página de uso (`app/api/usage/analytics/route.ts`, `components/usage/QualityTab.tsx`) y la herramienta del agente (`lib/agent/tools/usage-stats.ts`) leen las columnas `recommendation` y `contradictions_found`: la recomendación de la síntesis, y puntos (lo descartado incluido) en vez de problemas. Sin arreglar | arquitecto, 10/12/2026 |
| **DÓNDE LA PANTALLA TODAVÍA PUEDE SER MÁS OPTIMISTA QUE LA PUERTA** (`lib/analysis/resumen-de-los-hallazgos.ts`). (1) Los avisos de estilo: frenan que el chat añada solo, y la recomendación sigue en INDEXAR. (2) Las contradicciones descartadas: la puerta las cuenta y la pantalla no. (3) Un duplicado que no es exacto y sin solapamientos: sale REVISAR, pero el resumen es el del modelo. (4) Las inconsistencias menores del exhaustivo no entran en la frase; la recomendación ya es REVISAR. Las contradicciones «posible» no entran: hoy no las publica ningún análisis (`lib/analysis/pipeline.ts:966` y `:1059`) | Arquitecto, 29/12/2026, 13:27, punto 3; Code, 30/12/2026 |
| **DECISIÓN ABIERTA DEL DIRECTOR: ¿DEBE CADUCAR LO QUE EL JUEZ NO VUELVE A VER?** No es un fallo. La memoria del rápido lee las contradicciones de las 50 pasadas más recientes tal como se guardaron, recordadas incluidas (`leerMemoria`, `lib/analysis/memoria-de-hallazgos.ts:176-184`), y cada pasada vuelve a guardar lo recordado. Así que lo recordado no sale nunca por el tope de 50: sólo si sus citas dejan de estar en los textos o su candidato sale del corpus. Los casos: «Definición de trazabilidad», que el juez encontró una sola vez (02/11) y sigue en NOR-10 sin ninguna pasada del juez entre las 50 (`SQL_CHG_13`, 10/12); y en NOR-11, [f150308f], «Fecha que figura en la etiqueta del contenedor», confirmada una vez de dos intentos sobre la etiqueta (el 10/12 a las 14:08; a las 14:02 el verificador descartó [dbe83210] por `mismo_dato_sin_oposicion`), y desde entonces recordada. Encaja con la regla del director del 07/12 («lo encontrado no se pierde»). Se mira con la tanda de NOR-11 delante. Sin decidir | arquitecto y Code, 10/12/2026 |
| **AL CERRAR «MEJORAR CON IA» LA BANDEJA PUEDE PEDIR LA LISTA ANTES DE QUE SE GUARDE EL DESCARTE.** El descarte y la restauración salen sin esperar respuesta (`void fetch`, `components/improvement/useCrossDocAnalysis.ts`; la entrada «LA PANTALLA TACHA EL DESCARTE SIN MIRAR LA RESPUESTA»), y el cierre pide `review-list` en el acto. Si el usuario cierra antes de que conteste `/api/findings/dismiss`, la fila enseña la cifra de antes hasta la siguiente recarga. El cierre de la cabecera pasa por un `window.confirm` (`components/ImprovementModal.tsx:469-477`), que da tiempo (el de «aplanado», `:814`, no); no se ha visto pasar. Esperar a los envíos pendientes es la misma pieza que ahorrarse la petición cuando no se descartó nada: que el modal le diga a la bandeja qué envió. Sin hacer | Code, 10/12/2026 |
| **LA MEMORIA NO CORRE EN LA SUBIDA DEL CHAT.** Se lee por el documento propietario (`analysis_results.document_id`), y la subida desde el chat no tiene documento hasta que se indexa: su análisis es del fichero. En el modal de la bandeja sí corre. Sin arreglar | Code, 07/12/2026 |
| **LOS DOS CONTADORES `memoria.quitados_*` CUENTAN CITAS EXACTAS, NO HALLAZGOS.** Lo que se quita no se puede ubicar en el texto de ahora, así que no se le puede aplicar la regla del 40 % para juntarlo con sus otras citas. Antes de la memoria, un hallazgo se guardaba con varias citas (C2 con 14 títulos, `SQL_CHG_11`), y al quitarlo cuenta una vez por cita. Con la tarjeta estable, cada hallazgo se guarda igual en cada pasada y el problema se apaga solo. Sin arreglar | Code, 07/12/2026 |
| **ENTRE LO RECORDADO NO HAY CIERRE.** Cada recordado se compara con los que ya se quedaron, en orden, y uno nuevo del juez se junta con el primer recordado que es «el mismo». Una cadena A–B–C, con A y C sin solaparse, puede dejar dos tarjetas donde `SQL_CHG_11` vería una. No hay ningún caso medido | Code, 07/12/2026 |
| ⚠️ **DESHACER UN DESCARTE RECONOCIDO POR TRAMO NO LO DESHACE.** **ARREGLADO el 07/12/2026, sin ver aún en producción**: el hallazgo tachado trae las huellas de todos los descartes que lo reconocen y «restaurar» las devuelve para borrarlas (`903c3384` backend, `054cbc96` frontend). Lo que sigue es la fila como se escribió. El botón «restaurar» de la zona de descartados (`components/improvement/ChatPanel.tsx:564-573`) llama a `dismissProblem`, que manda `dismissed: false` con las citas DEL HALLAZGO DE HOY (`components/improvement/useCrossDocAnalysis.ts`); el servidor calcula la huella de esas citas y borra esa (`app/api/findings/dismiss/route.ts:87-104`). Si el hallazgo se tachó por tramo, su huella es otra que la del descarte guardado: no se borra nada, la ruta contesta `success: true`, la pantalla lo destacha, y en el siguiente análisis vuelve a salir tachado. Lo encontró Code el 07/12 al contestar si se puede deshacer, leyendo el código; no se ha provocado en producción. En producción desde el paso 6 (al responder un rápido de la bandeja y al reabrirlo) | Code, 07/12/2026, antes de construir el rápido en el modal |
| **EL RASTRO DE CADA RECONOCIMIENTO POR TRAMO SÓLO VIVE EN EL REGISTRO DE VERCEL.** Qué descarte reconoció qué hallazgo y con qué dos porcentajes (`lineaDelReconocimiento`, `lib/analysis/marcar-descartes-del-rapido.ts`) no se guarda en ninguna tabla: `pipeline_counters` sólo admite números de un vocabulario cerrado, y no se inventó una tabla (director, paso 6). Caduca con la retención del registro. Al reabrir, tampoco los contadores tienen fila donde ir | paso 6 de los descartes por tramo, 07/12/2026; anotado por el arquitecto tras la prueba del director |
| **LA REAPERTURA CON TRAMO ESTÁ VISTA SÓLO PARA NOR-10.** Al reabrir un rápido, el tramo compara contra el `full_text` de hoy y exige que su huella sea la de la posición guardada. El 07/12 cuadró en NOR-10 (`sin_comprobar=0`, `por_tramo=1`); en otro documento con el `full_text` distinto del texto analizado, todo saldría «sin comprobar» y se enseñaría sin tachar. Sin medir en el resto | prueba del director, 07/12/2026 |
| **EL MISMO ERROR CITADO CON OTRA FRASE SE ENSEÑA.** La regla del 40 % reconoce el mismo tramo citado de otra forma, no el mismo error dicho con otra frase: el par de «quién decide» comparte en el candidato el 7,0 % (12 de 171; `claude/Predicciones_34_Conflicto_Normativo.md`) y sale distinto. Ante la duda se enseña, a propósito. Cuánto pasa lo dirán `descartes.tramo_por_debajo` y `descartes.reconocidos_por_tramo` | regla del director del paso 6; anotado por el arquitecto, 07/12/2026 |
| ⚠️ **EL EXHAUSTIVO SE HA QUEDADO ATRÁS DEL RÁPIDO, Y UN «0 CONTRADICCIONES» DE «MEJORAR CON IA» NO DICE QUE NO LAS HAYA.** El 07/12/2026 el exhaustivo de NOR-10 (08:35, worker) dio 0 contradicciones y 1 solapamiento leyendo **3 fragmentos** de CLI-12 (2.626 de 3.000 caracteres, registro del worker archivado en `Predicciones_34_Conflicto_Normativo.md`); el rápido de unos minutos antes, **5 contradicciones y 5 solapamientos con la pareja entera**. El exhaustivo no lee `ANALYSIS_PAREJA_ENTERA` (`judge.ts:1291-1293`), su presupuesto por candidato en Railway es 3.000 y su juez es Haiku 4.5 (arriba, la puerta del exhaustivo). **Sin arreglar: el exhaustivo no es el foco hasta cerrar el rápido.** Idea del director, **CANDIDATA Y SIN APROBAR**: que «Mejorar con IA» pueda reanalizar con el rápido | director, 07/12/2026 |
| **UNA PRUEBA DEL PASO 2 SIMULA SUPABASE, Y EL ALCANCE DE VITEST LO PROHÍBE.** `lib/analysis/posicion-de-las-citas.test.ts` (06/12, `3ae9876b`) prueba `conLaPosicionDeLasCitas` con un cliente de Supabase de mentira (`from('documents').select(..).in(..)`, y otro que lanza). `vitest.config.mts`: «Supabase y Pinecone siguen fuera, simulados o no». Los pasos 5 y 6 (07/12) no lo repiten: la decisión va separada de la lectura, que se inyecta como una función. **Sin arreglar** | Code, 07/12/2026, al releer el alcance para el paso 5 |
| **LA PANTALLA TACHA EL DESCARTE SIN MIRAR LA RESPUESTA.** El modal lo marca en el acto y llama a `/api/findings/dismiss` con `void fetch(...).catch(() => {})` (`components/improvement/useCrossDocAnalysis.ts:277`, `:306`): si el servidor contesta 500 (`app/api/findings/dismiss/route.ts`, «No se pudo registrar el descarte»), el usuario lo ve tachado durante la sesión y al recargar ha vuelto, sin ningún aviso. Desde el paso 5 (07/12) un rechazo de la base por las cuatro reglas o la clave ajena ya no da 500 (se guarda sólo la huella); el 500 queda para cuando ni eso se puede escribir. **Sin arreglar** | Code, 06/12/2026 (pregunta b del arquitecto); a la deuda por el director el 07/12 |
| **LA PURGA DE UNA ORGANIZACIÓN NO BORRA SUS DESCARTES.** `purgeOrganization` (`lib/purge-org.ts`) borra vectores, ficheros, documentos, consultas del chat, análisis, trabajos, `usage_logs`, `feedback`, compras, `billing_events`, invitaciones, conexiones de Drive, pertenencias y usuarios, y no toca `finding_dismissals` (ni la nombra; tampoco `deleteDocument`). Hoy cada fila es una huella sha256 sin texto, así que lo que queda es basura sin contenido del cliente. Las filas con citas del paso 3 se van solas con sus documentos (clave ajena con borrado en cascada, `supabase-descartes-por-tramo.sql`); las de huella sola, no. Sin verificar si las 75 de la organización purgada el 25/10 (B.332) siguen en la tabla: `SQL_CHG_08` sólo miró la organización del piloto | Code, 06/12/2026, al contestar la pregunta a del arquitecto |
| **SIN VERIFICAR: EL RESCATE DE ESTRUCTURA DEL MODAL DE LA BANDEJA (B.177) PUEDE NO ACTIVARSE NUNCA EN LOS DOCUMENTOS CON SECCIONES PARTIDAS.** **ARREGLADO el 07/12/2026, sin ver aún en producción** (`fde89158`): la guarda compara con el `full_text` del documento (`estructuraDeLaBandeja`), y la prueba sobre NOR-10 del corpus enseña que la guarda vieja decía «editado» sin editar. Lo que sigue es la fila como se escribió. La guarda compara el hash del texto del editor con el de los trozos guardados unidos con `joinSegments` (`app/api/analyze-v2/route.ts:430-450`, `puedeUsarLaEstructura`, `lib/analysis/estructura-del-modal.ts:31-43`). Pero `subdivideSection` pega el título de la sección delante de cada pedazo (`lib/chunking.ts:464-474`), y los pedazos de una subdivisión se solapan. Los trozos unidos no serían entonces el texto del documento, y la guarda diría «editado» siempre. `SQL_CHG_08` midió 5 documentos con trozos de prosa que no están en su `full_text` (NOR-10, CLI-12, CLI-13, NOR-11, CLI-01). **No se ha probado ni se persigue ahora** (director, 06/12) | Code, 06/12/2026, al leer `SQL_CHG_08`; anotado por el director |
| ⚠️ **EL CRITERIO DE REANÁLISIS TOCA EL COBRO, Y UNA MISMA LISTA CONTESTA DOS PREGUNTAS.** El worker decide que un exhaustivo es un reanálisis si la lista de descartes de sesión no va vacía (`worker/src/index.ts:285`, `job.exclude_fingerprints !== '[]'`), y un reanálisis con menos de 2 contradicciones devuelve 20 créditos (`:301-308`). Hasta el 11/05/2026 esa lista se llenaba sola con lo que rechazaba Sonnet (la entrada de abajo); desde entonces sólo se llena si el usuario descarta. **Quien corrige y reanaliza en «Mejorar con IA» sin descartar nada paga 30 (o el precio variable de su plan), no 10.** El código hace lo que dice `CLAUDE.md` al pie de la letra («non-empty `excludeFingerprints`»); si es lo que se quiere no está escrito en ningún sitio. **Pendiente de decisión del director: es precio. No se toca hasta entonces** | Code, 05/12/2026, al seguir la entrada de abajo; anotado por el director |
| **`components/improvement/useCrossDocAnalysis.ts:202-208`, CÓDIGO MUERTO desde `a2b4c619` (11/05/2026).** Mete en la memoria de sesión toda discrepancia que vuelve como «posible». Desde ese commit el exhaustivo publica en `discrepancies` sólo las de «alta» (`lib/analysis/pipeline.ts:1443`, `:1536`), y las menores van a `minorInconsistencies` sin `confidence` (`aInconsistenciaMenor`, `:1594-1603`); el «posible» sólo lo fabrica el double-check (`double-check.ts:241`, `:389`, `:408`), al que sólo llama `pipeline.ts:1407`. **No esconde nada**: en la memoria de sesión sólo entra lo que descarta el usuario (`:258`). Lo que sí cambió al morir es el cobro (la entrada de arriba). Sin arreglar | Code, 05/12/2026 (pregunta del arquitecto: si escondía hallazgos solo) |
| **Lo descartado DESAPARECE del exhaustivo sin rastro en pantalla.** Un descarte (de sesión o permanente) se salta a Sonnet y vuelve como «posible» sin severidad (`double-check.ts:222-241`), que no entra en `discrepancies` ni en `minorInconsistencies` (`pipeline.ts:1443-1446`); el rápido, en cambio, lo pinta tachado (`app/api/analyze-v2/route.ts:783-791`). Lo cuenta `exhaustivo.huella_ya_descartada`, pero ningún componente pinta `discardedFindings` (cero resultados en `components/`, 05/12). **Va con la fase del contador** (paso 7 del plan de descartes por tramo): en el bucle del modal, que es exhaustivo, un falso «es el mismo» taparía un hallazgo entero | Code, 05/12/2026; anotado por el director |
| ⚠️⚠️ **PRIORIDAD ALTA (arquitecto, 04/12/2026): UN CORTE POR `max_tokens` A MITAD DEL JSON ES UN FALSO NEGATIVO SILENCIOSO.** Hay dos caminos, y sólo uno avisa. **(A) Cortado en el razonamiento, sin bloque de texto**: `callAnthropicTextWithTokens` lanza «Empty text response from Anthropic» (`lib/llm/anthropic-client.ts:240`), el juez cae en su `catch` y lo anota (`lib/analysis/judge.ts:1065-1067`, `recordStageFailure`), `markIncompleteAnalysis` pone REVISAR y su resumen (`lib/analysis/synthesize.ts:24-45`), el rápido devuelve los créditos (`app/api/analyze-v2/route.ts:629-635`) y la pantalla pinta el aviso rojo «Análisis incompleto» (`components/AnalysisModal.tsx:196`, `components/improvement/ChatPanel.tsx:269`, `messages/es.json:183-184`). Es lo que pasó con `high` el 04/12, **confirmado en el dato** (`SQL_CHG_06`, 04/12 18:57: fallo de etapa «judge», «Empty text response from Anthropic»; el único en 128 análisis). **(B) Cortado a mitad del JSON**: `tryParseJson` (`lib/llm/anthropic-client.ts:360-370`) lo repara o se queda con el último objeto cerrado y lo devuelve SIN ERROR (`:419`): no hay fallo de etapa, no hay aviso, no hay reembolso, y lo que venía detrás del corte desaparece. **Comprobado ejecutándolo el 04/12** con el modelo simulado (herramienta del scratchpad, no en el repo): una respuesta cortada dentro de la tercera contradicción devuelve las dos primeras; cortada dentro de los solapamientos, devuelve las contradicciones y ningún solapamiento. **Ninguna guarda mira el motivo de parada en el análisis**: sólo el agente (`lib/agent/runner-conv.ts:656-679`); el registro por llamada lo guarda desde el 04/12 (`65d37aa5`), sin lector en el producto. **Con `medium` no ha pasado nunca** (`SQL_CHG_06`: 0 cortadas en 257 respuestas desde el 26/10), **pero el margen no está en la pareja grande**: la salida máxima, 14.003 de 16.000 (el 87,5 %), la dio un par de tarifarios `.xlsx` (OPE-10 ↔ OPE-11) con 13.743 de entrada, mientras NOR-10 ↔ CLI-12, la pareja más grande posible hoy (54.095), nunca ha pasado de 9.932. Lo que escribe el juez lo marca lo que tiene que contar, no el tamaño, y una tabla con muchas filas distintas es el caso en que el corte podría pillarlo escribiendo el JSON: el camino (B) (inferencia de Code, no medida). **Un dato más (arquitecto, 10/12):** en la tanda de NOR-11, la salida del juez con CLI-13 llegó a **11.232 tokens** en la pasada de las 14:00, en una pareja de sólo 14.704 y 9.817 caracteres, con `end_turn` (`SQL_CHG_13`, bloque 5): el 70 % del tope de 16.000 sin una tabla grande. **No se arregla hasta que decida el director** | arquitecto, 04/12, al pedir qué ve el usuario cuando el juez se queda sin tokens; camino trazado y comprobado por Code |
| ⚠️ **Guardar los bloques de razonamiento del juez en las rutas de medida.** El lector de la respuesta (`lib/llm/texto-de-la-respuesta.ts`) cuenta los bloques `thinking` / `redacted_thinking` y los descarta: no van a la base ni al log. Nos deja ciegos justo donde se vería el «difícil de ver». No se toca hasta que se encargue | F-130, paso 0c de Fable (arquitecto, 12/11/2026) |
| **El hueco de la regla 3 del tramo literal, CON SU FICHA** (`lib/analysis/tramo-de-cita.ts:164`): una cita con un ancla literal suficiente y un resto corto (la vez 7 de `m1`: ancla de 92 caracteres, resto «en», de 2) sale `resto_insuficiente` y muere, porque la regla está hecha para empalmes de dos tramos. **La ficha, de Fable** (respuesta rápida del 12/11, punto 4b): **(1) UMBRAL:** el ancla literal mide 40 caracteres normalizados o más Y cubre al menos el 85 % de la cita (la vez 7 cumple: 92 de 94); **(2) QUÉ SE VERIFICA:** SIEMPRE el tramo publicado, la frase real del documento, NUNCA la cita original — un resto de dos caracteres puede ser «en» o puede ser «no», y si la copia cambió el sentido, la frase real no sostiene el hallazgo y el verificador lo tira; **(3)** ⚠️ no se toca hasta medirlo contra los controles de citas inventadas: aflojar la puerta es por donde entran los falsos | F-130, la vez 7 de `m1` (arquitecto y Fable, 12/11/2026) |
| `pipeline.ts` pasa de 1.515 líneas y hay que partirlo, en su propio commit | fase 3.1, excepción consciente del 13/10 |
| `lib/analysis/counters.ts` pasa de 400 líneas: 406 desde la opción C (11/12/2026), que añadió `descartes.por_cita_corta` y `memoria.fundidos_por_cita_corta` con sus comentarios (antes, 398). No se divide ahora; en su propio commit | opción C, arquitecto (11/12/2026) |
| Un titular de menos de 25 caracteres se pega a la frase que titula, y la «frase real» sale con «## 6. Retirada» delante | fase 3.1, commit 2 |
| El solape entre trozos: una frase puede estar en dos trozos y el tramo se atribuye a la copia donde cae | fase 3.1 |
| `normalize()` no quita las comillas tipográficas, ni `¿` ni `¡` | B.317 |
| Dos vectores sin documento en el namespace | B.375 |
| CLI-01 duplicado | B.373 |
| **`getDocumentChunks` NO DISTINGUE UN FALLO DE UNA AUSENCIA**: devuelve `[]` cuando la consulta falla (lo registra en consola y no lanza; `lib/read-chunks.ts:65-100`), y `[]` también significa «este documento no tiene trozos». Es la regla del tipo que no puede expresar el fallo: quien lo llama no puede saber cuál de las dos pasó. La herramienta temporal de F-130 lo reporta explícitamente, pero **el fallo está en el producto y sobrevive al borrado de esa carpeta** | Code, 28/10, al escribir `app/api/admin/medida-f130/`; anotado por el arquitecto |
| Defecto real de código sin evidencia de que haya ocurrido | B.374 |
| `formatos-con-tablas.test.ts` es inestable por tiempo de disco | conocida |
| Avisos de Next.js «Unsupported metadata viewport» | vistos el 14/10, inocuos |
| El SQL escrito antes del 13/10 no contempla `paso='recompuesta'` | F-126, commit 10 |
| `estado: 'cruza'` puede venir de una unión recompuesta, no sólo de una cita que cruza trozos | fase 3.1, commit 8 |
| El régimen que se llama «corte honesto» NO declara al juez el texto que le ha omitido. El prompt (`judge.ts:810-820`) mete el texto entre comillas triples con el nombre del documento y nada más; lo omitido queda sólo en la lectura guardada, y el aviso del log (`:1119`) sólo sale con la tijera vieja. F-118:323 ya había previsto declararlo. **El nombre promete algo que el código no hace** | F-127 P9.2, comprobado por Code el 16/10 |
| El prompt del juez no dice nada sobre texto truncado o incompleto. Lo único parecido es «OMISIÓN SIGNIFICATIVA» (`judge.ts:876`), que habla del contenido, no del recorte | F-127 P9.4 |
| `selectUnitsWithinBudget` acepta el presupuesto por parámetro (`retrieval.ts:1090-1100`, desde F-73) pero corre en `retrieval.ts:502`, ANTES del juez, cuando «lo que sobra» de la pareja todavía no se sabe, y sólo con los trozos que devolvió Pinecone, con el tope de 25 piezas. **El reparto nuevo no es recablear un parámetro: es mover dónde se decide** | F-127 P9.3 |
| HAY UN SEGUNDO ÷4 sin medir, en ~~`lib/llm/anthropic-client.ts:322`~~ **`callAnthropicJson` y `callAnthropicAgent`** (`lib/llm/anthropic-client.ts`; líneas 371 y 462 el 21/10/2026, sólo como ayuda: la 322 ya no era ninguna de las dos): estima los tokens de entrada como la longitud del payload entre 4. Con 3.1.1 hecho se puede comprobar cuánto se equivoca; es el objetivo escrito del paso 5 | F-127, lectura de Code del 16/10 |
| La latencia por llamada no se mide en ningún sitio | F-127 P9.1 |
| **LAS DOS PRUEBAS LENTAS DE LA SUITE (`formatos-con-tablas` y `corpus-del-examen`): LA LENTITUD ES DE LA PRIMERA PASADA EN FRÍO, Y ES IGUAL EN UN ÁRBOL DE ANTES DE ESTA SEMANA.** Medido por Code dos veces, las dos pruebas solas, tres vueltas alternando `67dad20a` (20/10, antes del 3.1.1) y el árbol del día. 25/10: vuelta 1, viejo 46,0 s (`formatos` 22,5 s) y hoy 40,2 s (`corpus` 30,8 s, rojo por tiempo); vueltas 2 y 3, unos 4 s en los dos. 25/10 por la noche, con el gate en verde: vuelta 1, viejo 23,6 s (`formatos` 13,9 s) y hoy 16,7 s (`corpus` 11,0 s), los dos en verde; vueltas 2 y 3, unos 3,5 s en los dos. **En caliente no hay diferencia entre los dos árboles; en frío, los dos son lentos, y no siempre en la misma prueba.** ✅ **CERRADO (arquitecto, 25/10): ES LA MÁQUINA**, no nada añadido esta semana; la causa exacta —caché de disco, antivirus u otra— SIN MEDIR. **Y la conclusión del arquitecto: un tope medido en caliente es el tope equivocado para la primera pasada de un fichero.** No se toca nada más; el disparador sigue siendo el rojo | medido por Code, 25/10 |
| **LA VARIACIÓN DEL TIEMPO DE LOS ARNESES SIGUE AHÍ, POR DEBAJO DE LOS TOPES, Y SU CAUSA NO ESTÁ ENTENDIDA.** Con tres hilos (`e298608f`), el gate dio 112 y 34 s en dos pasadas seguidas sin cambiar nada; solos, los arneses han ido de 38 a 147 s esta semana según la pasada y los hilos, y el censo que no usa PGlite tardó 0,3 s solo y hasta 63 s en paralelo. **No es un frente** (arquitecto, 23/10): es deuda, porque la causa —la máquina, el arranque en frío de PGlite, otra cosa— no está medida. Si vuelve a cruzar un tope, se mide antes de tocar | medido por Code, 22-23/10 |
| **`minor_inconsistency` MEZCLA SEVERIDAD E INCERTIDUMBRE EN UN SOLO CAMPO.** El dictamen de F-129 separa las dos cosas para la especie nueva —la severidad, por impacto; la confianza, aparte y mostrada («inferido de principio enunciado»)— y dice que mezclarlas «es lo que vuestra minor_inconsistency hace y conviene no repetir». Hoy un hallazgo menor por matiz y uno dudoso por falta de pruebas se ven igual. **No se toca** (arquitecto, 23/10) | F-129, 23/10 |
| **LOS ARNESES DE PGLITE TARDAN DE 41 A 122 s SEGÚN LA PASADA, EN VERDE.** El 22/10, con siete ficheros en paralelo, el primer caso de tres de ellos cruzó su tope de 60 s (113 s medidos) porque levantaban una base por caso; se arregló con una base por fichero, sin subir topes. Desde entonces todas las pasadas salen en verde, pero el tiempo varía de 41 a 122 s, y el censo `pglite-fuera-del-producto`, que no usa PGlite, tarda 0,3 s solo y hasta 63 s en paralelo, por hambre de CPU. ~~**Aparcado (arquitecto, 23/10): en verde y lento no es motivo para abrir el frente.** **Disparador: la primera vez que el gate se ponga ROJO por tiempo**, se toca `vitest.config.mts` (pasar el censo al proyecto de la suite, o limitar los hilos de los arneses) y se acabó~~ **✅ SALTÓ Y SE CERRÓ el 23/10**: el gate se puso rojo por tiempo (la preparación del arnés de `SQL_311_02`, 120 s) y `npm test` lanza ahora los arneses con `--maxWorkers=3` (en `package.json`, no en `vitest.config.mts`: es una opción de la orden). Medido y razonado en el protocolo | medido por Code el 22/10 y el 23/10 |
| **NADIE HA DECIDIDO QUÉ DEL JSONB DEL ANÁLISIS LLEGA AL NAVEGADOR.** Los dos endpoints de la bandeja, `app/api/analysis-results/[id]` y `app/api/documents/[id]/analysis`, devuelven el objeto `analysis` ENTERO; sólo la respuesta de `analyze-v2` lleva una lista cerrada de campos. Dos ejemplos de lo que ya viaja sin que nadie lo decidiera: (1) **el recorte del documento**: `lecturaDeLasParejas` le dice al cliente, en números, que de su documento de 66.801 caracteres el juez sólo leyó 37.143 y dejó fuera el resto; (2) **nuestros reintentos**: desde el 21/10, `llamadasAlModelo` añade las latencias, las esperas, los intentos y los estados HTTP de cada petición al modelo —un 429 nuestro, contado al cliente—. Ninguno lleva contenido y sólo los ve quien ya puede abrir ese análisis, así que **no se toca ahora** (arquitecto, 21/10). **Disparador: antes del primer cliente de pago** hay que decidir qué campos del jsonb salen al navegador y poner una lista cerrada en esos dos endpoints, como ya la tiene `analyze-v2` | lo cazó Code al abrir los consumidores del paso 4 del 3.1.1, 21/10 |
| **El censo de secretos del 21/10 dio CERO CLAVES en todo el historial, y eso NO es una garantía mayor de la que es.** Recorrió por patrón de credencial los diffs de los 1.758 commits (`git log --all -p`, 350.658 líneas, ficheros ya borrados incluidos) y los 1.758 mensajes, con control positivo (claves fabricadas de cada servicio, todas cazadas). **Lo que NO cubre:** (1) **los binarios** —`.docx`, `.pdf`, `.xlsx` del corpus—, porque sólo lee texto; (2) **el patrón genérico** (un valor literal asignado a un nombre con API_KEY, SECRET, TOKEN…) **sólo salta con valores de 20 caracteres o más**: una contraseña corta asignada a mano no la caza; (3) sólo mira lo que llega por ramas y etiquetas, no el reflog local, que es lo mismo que se publica. Tras el censo, el `.gitignore` cubre además los `.env` sin «.local», los `*.key` y los JSON de cuentas de servicio | censo de Code del 21/10, a pregunta del arquitecto |
| **De abril a agosto de 2026 el repositorio no tuvo `.gitignore`**: el primer commit es del 03/04/2026 (`8039ad95`) y el `.gitignore` nace el 19/08/2026 (`0f11e7c9`, «Añade .gitignore estándar de Next.js»). En esa ventana se tocaron 287 ficheros distintos y ninguno tiene nombre de entorno ni de credencial. **Por qué estamos tranquilos, y no es por el nombre de los ficheros**: el censo del 21/10 busca por PATRÓN de credencial en todos los diffs del historial, así que una clave pegada en cualquier fichero, se llamara como se llamara, habría salido; no salió ninguna. Con los límites de la entrada anterior | censo de Code del 21/10 |
| **`worker/package.json` declara `@anthropic-ai/sdk` y nadie lo importa.** El worker llama al modelo por el cliente propio (`lib/llm/anthropic-client.ts`, a través de `lib/analysis/pipeline.ts`); el censo por capacidad del 3.1.1 (`anthropic-ai/sdk` y `new Anthropic` en `worker/src`, `lib` y `app`) no encuentra ningún uso. Una dependencia que no se usa es superficie de ataque y peso de instalación por nada (arquitecto, 21/10). **Sin tocar** | visto por Code el 21/10 en el censo del 3.1.1 |
| **`lib/llm/anthropic-client.ts` tiene 518 líneas**, por encima del límite de 400 (481 antes del 3.1.1). **NO se parte ahora** (arquitecto, 21/10), y la razón: partir el cliente mientras se instrumenta invalidaría las seis referencias byte a byte de `lib/llm/cuerpo-byte-a-byte.test.ts`, que son lo que hace seguro el 3.1.1. **Disparador: después del paso 4**, cuando el registro esté guardándose y la prueba de cuerpo se pueda recapturar contra una versión estable | 3.1.1, paso 2 |
| **El tope del rerank en el exhaustivo: el código dice 25 y `CLAUDE.md` decía 10.** Los hechos, sin juzgarlos: `MAX_SELECTED_EXHAUSTIVE` (`lib/analysis/rerank.ts`) nació con 10 en `b5606c69` (04/05/2026, «Update rerank.ts») y pasó a **25** en `63cad1bd` (08/05/2026 12:04, «Increase MAX_SELECTED_EXHAUSTIVE limit to 25»): una línea, sin razón escrita, sin tocar documentación, dentro de una ráfaga de cuatro commits en tres minutos (12:03-12:05) el día que nació el worker de Railway. `CLAUDE.md` nació con el «10» en `e1895bfa` (19/05/2026), **once días después**, así que fue incorrecto desde el primer día (corregido el 21/10 para que no afirme un número; el valor intencionado sigue sin decidir). Y la casa sí lo sabía: `claude/Estado_Del_MVP.md` §5.40 (B.241) documenta el 25 desde el 16/09, y `:4297` registra un exhaustivo con 9 seleccionados. **Lo que queda sin decidir es si el valor que queremos es 25 o 10, y no se decide hoy.** **Disparador para retomarlo: la primera medición de un análisis exhaustivo con el registro por llamada del 3.1.1**, que dirá cuántas llamadas al juez hizo; no se ejecuta `SQL_A2A4_compuerta` ni se prepara otro recuento | historia de git sacada por Code el 21/10, a pregunta del arquitecto |
| **NINGÚN RECUENTO DE ESPECIES ANTERIOR AL 19/10/2026 ES DE FIAR.** Cinco de los siete pares estaban elegidos a ojo —LUGAR, NEGACIÓN, A, B y D— y producían tanto falsos fallos como falsos aciertos; y antes del 19/10 el clasificador, además, etiquetaba por tema. **Cuando se reabra F-119, o cualquier fase vieja, hay que releer sus análisis con el medidor de hoy antes de usar sus números.** Lo que dejaba pasar cada uno, medido por Code el 19/10 en PGlite con citas literales del texto del corpus (no contado en producción): **LUGAR** «chamberí» / «retiro» (3 y 3 apariciones) casaba la cabecera «Chamberí · Salamanca · Retiro», y por la frase «Si trabajas en Chamberí o Salamanca…», que acaba en «el personal de Retiro», salía LUGAR: falso acierto. **NEGACIÓN** con sólo «amarill-» dejaba en OTRA la negativa sembrada del 10.2: falso fallo, cuatro en la tanda. **A** con «responsab-» dejaba en OTRA también por la frase la de las excepciones (falso fallo) y daba A a una D citada por la segunda frase de NOR-10 2.4 contra el 3.5 (falso acierto); y con el cargo solo (`bae7ec0d`, unas horas), dos citas que nombran los dos cargos sin hablar de lo mismo salían A (falso acierto). **B** «semanal» (11) o «lunes» / «mensual» (14) daba B al test semanal de la cubeta contra los resultados que se consolidan mensualmente: falso acierto. **D** «recaer» / «nunca» (2) daba D a «puede recaer…» contra «nunca como mecanismo de control individual»: falso acierto | repaso de los pares contra el registro, 19/10; regla del medidor del arquitecto |
| **La latencia del análisis con el juez en Haiku 5.5: entre 31 y 43 s, frente a 19 s con Haiku 4.5.** La predicción era la contraria (P-7, fallada). Sin el 3.1.1 no se sabe cuánto es del juez y cuánto del resto, ni si pesa el pensamiento: los tokens de salida de cada pareja sí se guardan (`lecturaDeLasParejas[].tokensDeSalida`) | tanda de F-128, 19/10; cifras del arquitecto |
| `lib/pinecone/corpus-del-examen.test.ts` se suma a `formatos-con-tablas.test.ts` como prueba sensible al disco: se pasó de tiempo (15 s) en una vuelta y pasó entera en la siguiente | vista el 16/10 |
| **El salto de «Mejora con IA» coge la PRIMERA aparición de la cita, y con citas cortas puede ser la equivocada.** `goToProblem` (`components/ImprovementModal.tsx:318-336`) busca la cita del nuevo en el texto del editor con `findTolerant` (`lib/texto/localizar-cita.ts`) y selecciona la primera que encuentra: una cita literal, contigua, verificada y aceptada por la puerta puede llevar al párrafo equivocado si se repite. Es el mismo error que el arquitecto señaló de los punteros el 19/10: literal pero hablando de otra cosa. Lo mide el bloque 2c de `SQL_F128_01` y `SQL_F128_02`. **Si la medición dice que pasa, el arreglo no es alargar la cita: es que el hallazgo lleve la POSICIÓN y no sólo el texto** | lectura de Code del 19/10, a pregunta del arquitecto; medida con la tanda de F-128 |
| **El presupuesto del selector cuenta sólo el texto; las cabeceras de cada fragmento, unos 55 caracteres por trozo, van aparte.** Con trece trozos el bloque real se pasa unos 700 caracteres de lo que se le dio. El reparto del 3.1.3 tiene que contarlas o la ventana se desborda. Es el mismo vicio que se está arreglando: un presupuesto que no cuenta todo lo que entrega | simulación de P-F127-12, 19/10 |
| ⚠️ **PRIORIDAD ALTA (arquitecto, 10/11/2026): UNA CONDICIÓN QUE HACE FALTA PARA INTERPRETAR UNA MEDICIÓN SE GUARDA CON LA MEDICIÓN, NO SE CONSULTA DESPUÉS. EL ENTORNO NO TIENE MEMORIA, Y ALGUNAS DE SUS VARIABLES NO SE DEJAN LEER.** El mismo día pasó dos veces, y el arreglo de las dos es el mismo: que cada ejecución registre sus propias condiciones en el momento, en vez de preguntárselas al entorno más tarde. **Caso 1, el modelo que respondió** (era una entrada propia; queda aquí dentro): el campo `modelo` del registro por llamada es el que se PIDE (`app/api/admin/medida-f130/preguntar-al-juez.ts:30`, `lib/llm/anthropic-client.ts:164-166`). No se guardan ni el `model` que devuelve la API ni el identificador de la petición. Así, «¿cambió el modelo servido entre dos días?» no tiene dato, y es lo que pasó con los 36 y 22 de 42 del 06/11 y el 09/11. **Arreglo: guardar el `model` de la respuesta y el identificador de la petición.** **Caso 2, el interruptor del rápido**: `ANALYSIS_PAREJA_ENTERA` está marcada como «sensitive» en Vercel y su valor no se puede volver a leer, ni en el panel ni por CLI. Hoy se sabe sólo qué régimen APLICÓ cada rápido (`lecturaDeLasParejas[].regimen`, que lo registra por pareja: es la forma buena), y eso se lee con `SQL_34_12`. Lo que no queda guardado es el valor de la variable, ni de las demás de las que depende una medición (`ANALYSIS_JUDGE_MODEL`, `ANALYSIS_EXHAUSTIVE_BUDGET_CHARS`…). **Arreglo: que cada análisis y cada tanda registren las variables de configuración que usaron, con su valor efectivo.** ⚠️ **LA REGLA DECIDIÓ EL MISMO DÍA QUÉ PREGUNTA TENÍA RESPUESTA** (10/11): el régimen se guarda por pareja con cada medición, y `SQL_34_12` lo recuperó (encendido en los 118 rápidos, del 26/10 al 03/11). El `model` no se guarda, y no hay forma de recuperarlo. No es teoría: es la diferencia entre las dos preguntas que se hicieron ese día. **Caso 3, la respuesta cruda del juez** (Fable y arquitecto, 11/11): el JSON que el juez devuelve por pareja sólo se imprime en el log (`judge.ts`, `[judge] RAW …`), y la base guarda el juicio DESPUÉS de la puerta y del verificador. Por eso «en 17 de las 18 pasadas sin D el juez no la escribió» salió por eliminación y es una INFERENCIA. **Arreglo: guardar el crudo del juez por pareja; entonces el próximo análisis ya no necesita eliminación.** Ya pagado, el 11/11: la huella del prompt enviado (`LecturaDeLaPareja.huellaDelPrompt`). **Disparador: después de la tanda del 10/11 (ya cerrada), con su propio despliegue y fuera de tanda; lo arranca el director.** El 06/11 y el 09/11 no tienen el `model`, así que el campo empieza a pagar en el cuarto punto | Code, 10/11, al comparar los dos registros (caso 1); arquitecto y director, 10/11, al no poder leer la variable en el panel (caso 2) |
| **PEDIR UN FORMATO AL FINAL ADELGAZA LA PROSA DE ALREDEDOR, Y NADIE AVISA.** Medido el 10/11 en F-130: con dos líneas de formato al final del prompt (`d2`), el juez deja de escribir el veredicto de la pregunta 2 en la prosa. Hay **19 «NADA en la 2» de 42 en `d2`, frente a 5 de 42 en `d`**, con el mismo lector de prosa (`herramientas/causa_indecidibles_prosa.test.ts`, en el scratchpad). Hasta el formato del encabezado cambia. **Consecuencia en el producto**: el juez emite JSON por instrucción, y sus hallazgos llevan prosa que el usuario lee. **Si algún día se le añade una exigencia de formato, hay que esperar que la prosa de alrededor se adelgace, y nadie avisará.** **Disparador: cualquier cambio en las instrucciones de formato del prompt del juez**, que irá acompañado de una medición de la prosa antes y después | arquitecto y Code, 10/11, F-130 (`claude/Predicciones_34_Conflicto_Normativo.md`) |
| ⚠️ **NUEVE LLAMADAS DEL PRODUCTO ENVÍAN `temperature`, Y LA VERSIÓN `2026-10-21` DE LA API LAS RECHAZARÍA TODAS CON UN 400.** Hoy enviamos `anthropic-version: 2023-06-01` (`lib/llm/anthropic-client.ts:148` y `:478`), donde se acepta. Según la referencia de la API (copia local de Claude Code: tabla de pensamiento y `shared/model-migration.md:61-63`; consultada el 02/12/2026), con `2026-10-21` «a Messages request sending `temperature`, `top_p` or `top_k` returns a 400 on every model». **Condiciona cualquier subida de versión.** Censo por capacidad (todas las llamadas que construyen una petición, `grep` de `callLLM*`/`callAnthropic*` en `lib`, `app` y `worker/src`, 02/12): **(1)** rerank, 0,1, `lib/analysis/rerank.ts:99`; **(2)** verificador, 0,1, `lib/analysis/verify-findings.ts:320-322`; **(3)** síntesis, 0,2, `lib/analysis/synthesize.ts:274`; **(4)** double-check (sólo exhaustivo), 0,1, `lib/analysis/double-check.ts:361-363`; **(5)** estilo, 0, `lib/analysis/style-check.ts:200-203`; **(6)** chat, reescritura de la pregunta, 0, `lib/rag.ts:147-152`; **(7)** chat, respuesta, 0,3, `lib/rag.ts:46` y `:376-381`; **(8)** mejora, 0,2, `app/api/improve/route.ts:365-370`; **(9)** agente, 0, `lib/llm/anthropic-client.ts:467-470`. **Y dos que no cuentan hoy pero entran el día que cambien:** el juez la envía a 0,1 si `ANALYSIS_JUDGE_MODEL` no es `claude-haiku-5-5` (`lib/analysis/modelo-del-juez.ts:31`, también en las rutas de medida de `app/api/admin/medida-f130/`), y `buildPayload` pone `temperature = 0` por defecto a toda llamada que no diga `sinTemperatura` (`lib/llm/anthropic-client.ts:115` y `:121`): una llamada nueva la enviaría sin escribirla. **No se arregla ahora** (arquitecto, 02/12). **Disparador: antes de subir `anthropic-version`** | Code, 02/12/2026, al consultar la referencia de la API para F-130; anotado por el arquitecto |
| **EL JUEZ DEL PRODUCTO DEVUELVE JSON PEDIDO POR INSTRUCCIÓN, NO POR UN ESQUEMA QUE IMPONGA LA API.** El prompt termina con «Responde con este JSON (sin bloques de código, sin texto adicional)» (`lib/analysis/judge.ts:927`), el cliente añade un sufijo de «sólo JSON» (`lib/llm/anthropic-client.ts:373`), y `tryParseJson` sanea y repara el JSON cortado (`:302-357`). No se usan herramientas ni un formato de respuesta forzado. **Un formato pedido y no forzado es un formato que algún día no llegará, y el reparador existe porque ya ha pasado.** Es la misma familia que el formato en prosa del medidor de F-130, un paso más arriba. **No se toca hoy** (arquitecto, 09/11) | Code, 09/11, al contestar si el producto lee prosa o JSON |
| **LA TARJETA QUE SE QUEDA PUEDE CAMBIAR MÁS DE UNA VEZ SIN QUE CAMBIE NADA FUERA.** La memoria del rápido (`recordar`, `memoria-de-hallazgos.ts`) vuelve a guardar en cada pasada la que se queda, que no sale nunca de la ventana; las variantes viejas sí salen, y al salir cambian las coincidencias de las que quedan, así que puede ganar otra. El caso mínimo, de cuatro tarjetas: a casa con c, c con b y b con d (largos c > a > d > b, a la más vieja). Hoy se quedan a y d; cuando b sale de la ventana se quedan c y d, y el texto de a pasa a ser el de c. Con tres tarjetas no ocurre (0 casos en 400.000 grafos al azar). Desde «un problema no se parte solo» el cambio no parte el problema, pero el título y las citas de la tarjeta sí cambian. **No se arregla ahora: es de la fase 1, el identificador.** | Code, 11/12/2026 (punto 3 del encargo de las 13:28); el arquitecto lo manda a la deuda el 11/12 por la tarde |
| **LA LECTURA DE LOS TEXTOS PARA EL ÁRBITRO REPITE LA DE LA PANTALLA.** `leerTextosOLanzar` (`descartes-para-el-arbitro.ts`) hace la misma consulta que `leerTextosActuales` (`marcar-descartes-del-rapido.ts`), sólo que lanza si la base devuelve error en vez de devolver un mapa vacío. Dos copias de la misma lectura se pueden separar sin que nadie lo note. La cura natural: una sola lectura que lance, y que la pantalla la envuelva para callar su fallo. | Fase 2 del identificador, commit 4 (Code, 14/12/2026); a la deuda por el arquitecto (14/12, 18:25). |
| **`app/api/analyze-v2/route.ts` TIENE 976 LÍNEAS Y `lib/analysis/counters.ts` 414, CON UN TOPE DE 400.** La ruta tenía 962 antes del cableado del árbitro, que le añadió 14; el catálogo de contadores tenía 410 y los contadores del árbitro ya van en un fichero aparte (`contadores-del-arbitro.ts`), con tres líneas en el catálogo. ⚠️ El informe de Code del 14/12 dijo «976 y ahora 15 más» y «413»: el 976 ya llevaba las líneas nuevas, y de ahí salió el 991 del arquitecto. Medido con `wc -l` el 14/12 a las 18:21. | Fase 2, commit 4 (14/12/2026); a la deuda por el arquitecto (14/12, 18:25). |
| **SI EL CAMINO ENCENDIDO DEL ÁRBITRO LANZA, ESA PASADA PUBLICA LO DE APAGADO, QUE DESHACE LO JUNTADO.** `recordarSinTumbar` (`memoria-de-hallazgos.ts`) calcula primero lo de apagado y, si el árbitro lanza, publica eso con `arbitro.fallo = 1`. Lo de apagado pasa por `deshacerLoJuntado`, así que una lista que estaba en 10 vuelve a 12 en esa pasada, y a 10 en la siguiente (lo decidido se lee de toda la ventana, sin llamadas). Se ve en `arbitro.fallo`. En esta versión se queda así (arquitecto). | Arquitecto, 14/12/2026, 18:25, sobre la fase 2. |
| ⚠️ **PRIORIDAD ALTA, ANTES DEL PRIMER CLIENTE REAL: EL TEXTO DEL CLIENTE QUE QUEDA EN LOS REGISTROS.** El 17/12 se quitó lo grave: el token y el correo de la invitación, el correo al aceptar, el nombre de la organización, la pregunta del chat y su reescritura, la respuesta ilegible del modelo, el bloque de reemplazo, las citas descartadas del juez y los errores que arrastraban la fila, la firma o el cuerpo de Stripe (por `errorParaElRegistro`). Se queda, decidido por el arquitecto: **61 líneas con nombres de documento**; **22 líneas de «tema»** (18 en `pipeline.ts` y 4 en `double-check.ts`; 60 caracteres del título que escribe el modelo, y las leen nuestras tandas); **el cuerpo de error de la API de Anthropic** (`lib/llm/anthropic-client.ts:206`, que también se guarda en la base); y **unas 230 líneas con el mensaje de un error**, casi todas de PostgREST. **REGLA DESDE EL 17/12: NINGUNA LÍNEA NUEVA ESCRIBE NOMBRES DE DOCUMENTO, CORREOS NI TEXTO.** La guarda de hoy (`lib/observability/registros-sin-texto.test.ts`) cubre sólo los sitios conocidos. **La guarda general, propuesta y sin construir:** un test que recorra `app`, `lib` y `worker/src` y falle si una línea de registro interpola identificadores que suelen llevar texto (`question`, `email`, `token`, `full_text`, `content`, `documentName`, `topic`…) o pasa un error entero como argumento; las líneas de hoy, en una lista de excepciones que sólo puede encoger. Sin arreglar | Arquitecto, 17/12/2026, 09:45 |
| ⚠️ **PRIORIDAD ALTA, ANTES DEL PRIMER CLIENTE REAL: LA PURGA BORRA POR USUARIO, NO POR ORGANIZACIÓN.** `purgeOrganization` (`lib/purge-org.ts`) toma los usuarios miembros (`:72-78`) y por cada uno borra la carpeta del almacén `${userId}/` (`:88-97`), el `feedback` y las `drive_connections` por `user_id` (`:139`, `:173`) y el usuario de Auth (`:187-193`). Si ese usuario está en otra organización, se lleva sus ficheros, sus conexiones de Drive y su cuenta en las dos. **Arreglo que ve Code, sin construir:** borrar por `org_id` lo que lo tiene (`drive_connections` y `feedback` lo llevan, `supabase-setup.sql:350` y `:372`), y los ficheros por las rutas que la organización tiene guardadas, con las subidas nuevas bajo una carpeta de la organización; y el usuario de Auth, sólo si al terminar no le queda ninguna pertenencia. Sin arreglar | Code, 17/12/2026, al preparar el ensayo como usuario nuevo; a la deuda, arquitecto, 09:45 |
| ⚠️ **PRIORIDAD ALTA, ANTES DEL PRIMER CLIENTE REAL: SIETE RUTAS CAMBIAN TODA LA ORGANIZACIÓN SIN EXIGIR ADMIN.** Cualquier miembro puede llamarlas, y todas tienen botón en pantallas que ve cualquier miembro. **Conectar Drive** (`/api/drive`): «Google Drive» y «OneDrive» de la barra lateral del chat (`components/DocumentsSidebar.tsx:556`, `:567`), sincroniza la raíz entera de la cuenta conectada en el corpus de todos. **Sincronizar** (`/api/drive/sync`, POST): el botón de sincronizar de la barra lateral (`:588`), y solo tras conectar (`app/(authenticated)/chat/page.tsx:94`); el GET sólo lee el estado. **Desconectar** (`/api/drive/disconnect`): «Desconectar» de la barra lateral (`:625`), que avisa de que «se eliminarán todos los documentos sincronizados». **Borrar un documento** (`/api/documents` DELETE): la papelera de cada documento subido a mano en la barra lateral (`:303`) y «Quitar del corpus» → «Confirmar borrado» de la bandeja de revisión (`components/AnalysisModal/ReviewActions.tsx`). **mark-analyzed**: «Marcar como analizado» y «Activar esta versión» de la bandeja. **discard-staged**: «Descartar versión nueva» de la bandeja. La bandeja (`/settings/review`) la enlaza la barra lateral a cualquiera con documentos pendientes (`DocumentsSidebar.tsx:426`). **upload-lock** (`/api/org/upload-lock`): el cerrojo de subidas del chat (`hooks/chat/useUploadLock.ts`); sólo quien lo puso puede quitarlo (`app/api/org/upload-lock/route.ts:136`), y caduca a los 60 minutos. **Qué necesita un miembro que no es admin en el uso normal, según el modelo de hoy (todos suben y revisan):** subir y borrar lo suyo, revisar en la bandeja y el cerrojo. Conectar, sincronizar y desconectar Drive afectan al corpus de todos y son de administración. Lo decide el director. Sin arreglar | Code, 17/12/2026 (censo de las rutas); a la deuda, arquitecto, 09:45 |
| **CRÉDITOS: `reindexar` Y `reindexar-lote` NO COBRAN.** Las dos rutas de la pantalla Corpus (`app/api/admin/reindexar`, `reindexar-lote`) vuelven a trocear y embeber en Pinecone sin pasar por `consumeCredits`. Son de producto (no van por la puerta de la casa). Sin arreglar | Code, 17/12/2026; a la deuda, arquitecto, 09:45 |
| **CRÉDITOS Y OBSERVABILIDAD: LO QUE CUESTA EL ÁRBITRO NO QUEDA EN NINGÚN REGISTRO (leído en el código).** En el rápido, la ruta escribe `llm_usage` (`persistLLMUsage`, `app/api/analyze-v2/route.ts`) antes de llamar al árbitro, y el registro por petición (`llamadasAlModelo`) se cierra al acabar el pipeline (`lib/analysis/pipeline.ts`). Quedan sus contadores (`arbitro.llamadas`, `arbitro.ms`), pero no sus tokens ni su coste: el coste de un rápido con árbitro sale corto. Al bloque de créditos. Sin arreglar | Code, 31/12/2026, 01:04; arquitecto, 31/12/2026, 01:07, punto 4 |
| ⚠️ **CRÉDITOS, SE REVISA ANTES DEL PRIMER CLIENTE REAL: CADA TANDA DE LA COLA CUESTA 5 CRÉDITOS, Y LA TANDA VACÍA TAMBIÉN 5 (decisión del director, 31/12/2026, 01:33: opción A).** Se revisa con datos de un corpus más grande y con los costes que faltan: el árbitro, Pinecone y Vercel. **Candidata para entonces, sin construir:** la E, 5 la primera tanda y 3 cada una de las siguientes. **Descartados:** un mínimo de parecido para entrar en la cola, porque las contradicciones con TIC-01 salieron tarde (en la última tanda de NOR-10 y en la segunda de los geranios) y se perderían; y las tandas de 10, que alargan cada petición, con 120 segundos de tope y una tanda de 5 de NOR-10 medida en 73 | Director, 31/12/2026, 01:33; arquitecto, 01:34, punto 1 |
| **CRÉDITOS Y OBSERVABILIDAD: EL COSTE REGISTRADO NO APLICA EL TRAMO CARO DE HAIKU 5.5.** Hasta 100.000 tokens de entrada cuesta 0,10 / 0,50 $ por millón. Por encima, TODA la petición va a 0,50 / 2,50, con la escritura de caché a 0,625 y la lectura a 0,05; para el límite cuentan también los tokens de caché (documentación de Anthropic, leída el 31/12/2026). `lib/observability/llm-pricing.ts` lleva sólo el tramo barato, así que una petición por encima quedaría registrada a la quinta parte. **Hoy no se conoce ninguna:** la mayor archivada del juez del rápido es NOR-10 ↔ CLI-12, 54.095 tokens; con la ventana de 150.000 caracteres llena y esa misma proporción salen unos 65.000, y unos 81.000 si además continúa tras un corte. **Sin medir:** un texto muy denso (tablas de números, otro alfabeto), que pasaría de 100.000 con menos de 1,7 caracteres por token; lo medido es 2,6. **El exhaustivo:** su juez lee el documento analizado entero, sin ventana. Hoy Railway usa Haiku 4.5, que no tiene tramos; si se le pone Haiku 5.5, pasaría con documentos de unos 240.000 caracteres. **Lo que hace falta:** que el precio se elija por petición, con todos sus tokens de entrada, y no sobre la suma del análisis. Sin arreglar | Arquitecto, 31/12/2026, 01:34, punto 3; Code |
| **PARA EL ENSAYO COMO CLIENTE NUEVO: MEDIR UN TEXTO DENSO.** Analizar en rápido un tarifario en Excel, con muchas tablas de números, y mirar los tokens de entrada de cada petición del juez y sus caracteres por token. Es la medida que falta en la fila de arriba: lo medido es prosa, a 2,6 caracteres por token, y con la ventana de 150.000 llena se pasaría de 100.000 tokens por debajo de 1,7. Sin hacer | Arquitecto, 31/12/2026, 01:41, punto 2 |
| **LISTA DEL MVP: GOOGLE DRIVE NO DEJA ELEGIR CARPETA Y, AL CONECTAR, TRAE EL DRIVE ENTERO SIN PREGUNTAR.** Ninguna pantalla manda la carpeta (`hooks/chat/useDrive.ts`, `handleSyncDrive`); la conexión nace en la raíz (`app/api/drive/callback/route.ts`) y el chat sincroniza solo al volver de Google (`app/(authenticated)/chat/page.tsx`). Lo mismo que ya estaba apuntado de OneDrive (16/12). Sin arreglar | Arquitecto, 23/12/2026, 16:45 |
| ⚠️ **LISTA DEL MVP, ANTES DEL PRIMER CLIENTE CON GOOGLE DRIVE: CON EL PERMISO CADUCADO, EL USUARIO SE QUEDA ATASCADO (leído en el código, no probado).** Va junto a elegir carpeta (la fila de arriba) y a publicar la aplicación de Google. Si el proveedor no renueva el permiso, `GET /api/drive/sync` contesta `connected: false`, y la barra lateral enseña los botones de conectar y esconde «Sincronizar» y «Desconectar» (`components/DocumentsSidebar.tsx`). Al pulsar conectar, `/api/drive` lo rechaza porque la conexión sigue guardada (`lib/drive/permiso-para-conectar.ts`), con el error en crudo en una página en blanco, y manda desconectar con un botón que ya no se ve. **El daño:** la única salida que se le nombra, desconectar, borra del corpus todos los documentos de esa nube, con sus vectores, sus trozos, las versiones en espera y los descartes; las filas de sus análisis no se borran (`analysis_results.document_id` no es clave ajena), pero se quedan sin documento desde el que abrirlas. **OneDrive, igual:** es el mismo código. Con la página abierta de antes, «Sincronizar» contesta «Error renovando token de acceso» y no toca nada. **Arreglo que ve Code, sin construir:** ofrecer «Volver a conectar» y aceptar sólo la misma cuenta; con otra, la sincronización que arranca sola al conectar borraría los documentos | Arquitecto, 30/12/2026, 10:58, punto 4; Code |
| ✅ **CERRADA el 31/12/2026: `SQL_COLA_07` da 0 parejas de un texto en uso en las dos organizaciones.** Lo que decía: **ANTES DE DEJAR LA COLA ENCENDIDA: LOS ANÁLISIS Y LAS PAREJAS DE VERSIONES EN ESPERA ANTERIORES AL ARREGLO NO SON FIABLES.** Se leyeron con el texto de la versión vieja y se apuntaron con la huella de la nueva (`44043be`, 21/08/2026, hasta `lib/analysis/trozos-del-revisado.ts`). La cola los da por comparados: «Seguir comparando» sobre una de esas versiones podría activarla sin haberla leído. Se reconocen los que llevan `portero.version_cambiada` y no llevan `trozos.*`; los anteriores al 23/12 no llevan ninguno de los dos, y por contadores no se distinguen de un pendiente. **Lo que toca antes de encender (sin escribir todavía):** una consulta de sólo lectura que cuente, en las dos organizaciones del director, esos análisis y esas parejas. Con la cifra delante se decide si se invalidan | Arquitecto, 23/12/2026, 19:26, 3h, y 20:28, punto 3 |
| ⚠️ **ANTES DE DEJAR LA COLA ENCENDIDA: EL RESUMEN CON DOCUMENTOS POR COMPARAR Y SIN HALLAZGOS.** Puede decir «puede indexarse sin conflicto» —el texto fijo de la tanda vacía, `lib/analysis/synthesize.ts`, o el del modelo— aunque queden documentos con indicios por comparar. La recomendación ya no sale como INDEXAR. Con la cola apagada no pasa. **ARREGLADO el 31/12/2026 en local, sin subir ni ver en pantalla:** con documentos por comparar sale una frase fija y no se enseña «Información nueva» (`fraseSinTerminar`, `lib/analysis/resumen-de-los-hallazgos.ts`) | Arquitecto, 30/12/2026, 00:26, punto 3e, y 31/12/2026, 00:33, punto 3b; Code |
| **OTROS LECTORES DE LA VERSIÓN ACTIVA CON UNA EN ESPERA (censo del 23/12).** (1) Al reabrir un análisis y al contar los problemas de la bandeja, los descartes por tramo comparan con el `full_text` ACTIVO (`marcar-analisis-guardado.ts`, `problemas-de-la-bandeja.ts`, por `leerTextosActuales`). La huella no coincide, así que lo descartado sólo por tramo vuelve a salir sin tachar: enseña de más, nunca de menos. (2) La ventana de mejora abierta desde la bandeja no manda el documento en revisión: analiza bien el texto recibido, pero busca la estructura en la versión activa, no le vale, y pierde las celdas de las tablas, en el rápido y en el exhaustivo. (3) Si falla la lectura de `document_staged`, o la versión se descarta entre leer el texto y pulsar, la ruta cree que no hay ninguna en espera y lee los trozos activos. Lo mismo un pendiente que Drive sobrescribe en ese hueco. Sin arreglar. (1) y (3) se quedan en la deuda: ninguno activa nada | Code, 23/12/2026; arquitecto, 20:28, punto 2 |
| **LO QUE QUEDA DE LAS MAYÚSCULAS.** La sincronización ya las distingue (`lib/drive/huellas-de-las-versiones.ts`): de «5 mW» a «5 MW» sale una versión nueva. Quedan dos límites. (1) Un cambio sólo de espacios o de saltos de más sigue sin actualizar el texto del corpus. (2) Al activar, «¿es la versión que se analizó?» (`esLaVersionAnalizada`) no mira las mayúsculas: si mientras se analiza llega otra que sólo cambia en eso, se activaría con el análisis de la anterior | Arquitecto, 29/12/2026, 17:24, punto 2; Code, 29/12/2026 |
| **SI LA SINCRONIZACIÓN FALLA A MEDIAS CON UNA VERSIÓN EN ESPERA.** Al sustituirla, los vectores del texto nuevo se suben (`app/api/drive/sync/route.ts:351`) antes que la fila (`:390`). Si falla en medio, la fila antigua queda con los vectores del texto nuevo hasta la siguiente sincronización, y si alguien la activa antes, el texto y los vectores no coinciden. Leído, no visto. Sin arreglar | Code, 29/12/2026, 18:17; arquitecto, 23:36, punto 4 |
| **EL HUECO DE SEGUNDOS: LA SINCRONIZACIÓN Y UNA ACTIVACIÓN A LA VEZ (leído en el código, no probado).** Mientras `swapDocumentVectors` cambia los vectores uno a uno y aún no ha escrito la fila del documento, una sincronización puede (1) RETIRAR esa versión (`lib/drive/retirar-version-en-espera.ts`) y borrar los vectores que van a servirse, o (2) SUSTITUIRLA, y escribir otro texto en la misma generación. En los dos casos el documento quedaría activo sin sus vectores o con los de otro texto. Si la fila del documento ya está escrita, la retirada lo ve y no borra nada | Code y arquitecto, 29/12/2026, 17:02, punto 4 |
| **EL MISMO HUECO, CON EL DESCARTE O LA RETIRADA (leído en el código, no probado).** Entre el borrado de la fila en espera y el de sus vectores y trozos (`lib/drive/borrar-restos-de-la-version.ts`), otra sincronización puede volver a versionar con el MISMO número de generación. Entonces se borrarían los vectores y los trozos recién subidos: la versión nueva quedaría en espera sin ellos, y al activarla el chat no la encontraría (`swapDocumentVectors` sólo cambia los vectores que hay, y no avisa si no hay ninguno). Con los vectores ya podía pasar; con los trozos, desde el 30/12. Lo cura otra sincronización sólo si el texto cambia otra vez | Arquitecto, 30/12/2026, 00:26, punto 2; Code |
| **EL EXHAUSTIVO RECIÉN TERMINADO PUEDE ENSEÑAR Y CONTAR LO DESCARTADO (leído en el código, no probado).** `app/api/analysis-jobs/[id]/route.ts` sirve el resultado sin pasar por el marcado (`marcarAnalisisGuardado`). Dos casos: las contradicciones confirmadas por estructura, que no pasan por el double-check, y lo que se descarte mientras el trabajo está en marcha. La ventana y la frase del resumen cuentan lo mismo; al volver a abrir el análisis salen tachadas y no cuentan. La cura: marcarlo también en esa ruta. El exhaustivo está aparcado para el MVP | Arquitecto, 30/12/2026, 10:21, punto 2; Code |
| **LOS AVISOS DEL ACCESO A LA BANDEJA, SÓLO EN ESPAÑOL.** «N sin analizar» y «N versiones nuevas por revisar» (`components/texto-del-acceso-a-la-bandeja.ts`) no pasan por `messages/`; «Bandeja de revisión», sí | arquitecto, 30/12/2026, 18:04 |
| **UN REINDEXADO A MEDIAS SE ENSEÑA COMO «VERSIÓN NUEVA» (leído en el código, no probado).** Si `lib/documents/reparar.ts` escribe la fila en espera y la conmutación falla, la bandeja y la barra lateral la cuentan las dos, aunque el texto sea el mismo. Si además estaba sin analizar, las dos lo tratan como versión nueva desde el cambio de la barra (arquitecto, 30/12, 18:11, punto 3) | Code, 30/12/2026, al comprobar el punto 2 del arquitecto de las 18:04 |
| ⚠️ **ANTES DEL PRÓXIMO CAMBIO DEL TROCEADOR Y ANTES DEL PRIMER CLIENTE REAL (obligatorio): EL REINDEXADO PUEDE BORRAR O PISAR LO QUE NO DEBE.** El botón «Reparar» está a la vista de un administrador (`app/(authenticated)/settings/corpus/page.tsx`). Cuatro cosas sin hacer: (1) parar si no se puede leer la versión en espera (`getStagedForDocument` devuelve «no hay» ante un error, `lib/document-staged.ts`) y tomar la generación activa de la fila ya leída (`getActiveGeneration` devuelve 1 ante un error, `lib/read-chunks.ts`); (2) volver a leer las dos justo antes de escribir; (3) limpiar sólo la generación activa + 1; (5) si falla el borrado de los trozos, no insertar los nuevos y contarlo como fallo, también en la sincronización. El punto 4 —descarte y retirada con la misma función— está hecho el 30/12 | Code, 29/12/2026, 23:52; arquitecto, 30/12/2026, 00:26, punto 2 |
| ⚠️ **PRIORIDAD ALTA, ANTES DEL PRIMER CLIENTE REAL: LO QUE QUEDA DE LOS PERMISOS DE LA BASE, Y RECUPERAR UN EXCLUIDO.** (1) **`authenticated`** conserva los privilegios de tabla que se le quitan a `anon` (`supabase-seguridad-anon-tablas.sql`); sólo lo frena RLS, y la aplicación no lo usa contra tablas (el navegador, con sesión, sólo toca Auth y Storage). Recomendación de Code: quitárselos con un SQL aparte cuando `anon` lleve un día cerrado sin incidencias. (2) **Las tablas futuras** nacen con los privilegios por defecto de Supabase: el bloque 3 de `supabase-seguridad-anon-comprobacion.sql` dice qué rol creador los da. **Medido el 17/12:** los roles son `postgres` y `supabase_admin`, y dan a `anon` y a `authenticated` todo sobre tablas y secuencias nuevas y **EXECUTE sobre funciones nuevas**: una función nueva de `public` nace ejecutable por `anon`, que es lo que se cerró el 09/12 para las nueve de entonces (`supabase-seguridad-funciones.sql`, cuya comprobación final ya fallaría con una así). Propuesta: `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES, SEQUENCES, FUNCTIONS FROM anon` (y lo mismo para `supabase_admin`, si el editor SQL tiene permiso para hacerlo), y ampliar `claude/arneses/sql-rls-y-to.test.ts` para que todo `CREATE TABLE` de `public` lleve en el mismo fichero su `REVOKE ALL … FROM anon`. (3) **Recuperar un archivo excluido** (`tombstones`) sólo se hacía desde la página de limpieza, que desde el 17/12 es sólo de la casa. Ningún cliente tuvo enlace a ella, pero no tiene forma de hacerlo. Sin arreglar | Arquitecto, 17/12/2026, 09:45 |

---

## 6. Reglas de método vigentes, y de dónde vienen

1. **Las predicciones se escriben ANTES de medir, con nombre, y no se reescriben después.** Una que
   falla es información. (F-124 en adelante; hoy ha fallado la de la mediana y queda anotada.)
2. **El verde por commit incluye `tsc` sobre todo el proyecto, después de escribir las pruebas**,
   porque `next build` no comprueba los tipos de las pruebas. (13/10)
3. **Una prueba que lee «la última llamada» al modelo simulado puede pasar en falso.** Hay que
   exigir una llamada nueva antes de leer. (13/10, pasaba de verdad)
4. **Lo que se pierde en silencio se busca a propósito**: todo `?? null`, todo `catch` vacío, todo
   filtro que pueda no filtrar, todo `return` dentro de un bucle. (13/10)
5. **Un cero permanente es indistinguible de «no ocurrió»**: un contador necesita prueba de que su
   dato llega de punta a punta. (F-82, reafirmado el 13/10)
6. **Un ejemplo del prompt no puede contener la respuesta del caso que se va a medir.** (12/10, el
   caso Chamberí/Retiro)
7. **Las decisiones se atribuyen a quien las tomó y al día en que se tomaron.**
8. **El proyecto de Claude y el repositorio son dos sitios distintos.** Lo que sólo vive en el
   proyecto se pierde para Code y para git. (13/10, el fichero de B.357)
   **Operativa:** antes de escribir una ruta en cualquier cosa que vaya al repositorio, se comprueba
   que esa ruta existe EN EL REPOSITORIO. Una referencia a un fichero del proyecto de Claude dentro
   de un documento del repositorio es una referencia muerta, y Code la caza; el arquitecto la
   escribió tres veces el 14/10 antes de aprender a comprobarla.
   **Y la regla de qué se trae**: un documento se trae al repositorio si guarda evidencia o una
   medida que no existe en ningún otro sitio. Si su contenido ya está en el repositorio en otra
   forma, se REDIRIGE la referencia en vez de duplicarla, porque dos copias divergen.
9. **Una cita tiene que ser literal.** Un error de transcripción del arquitecto en la consulta
   F-126 («poner» por «usar») pasó al dictamen de Fable y de ahí al prompt del producto.
   **Y dentro de una frase no se ponen puntos suspensivos** (25/10/2026; protocolo).
10. **No se abren frentes nuevos sobre algo ya decidido y sin construir**, y los frentes se cierran
    con un disparador escrito. (F-123 P5; F-126 cerró el de la puerta)
11. Un error de TRANSPORTE no es una corrección del documento. Si un pegado parte o altera un
    texto al traerlo al repositorio, se arregla la copia para que coincida con el original y se anota
    el incidente; lo que se añade debajo con su fecha es lo que corrige el CONTENIDO, no lo que
    arregla la COPIA. (14/10/2026, la línea del esquema de `uniqueToNewDoc`.)
12. **Una cifra medida pertenece a la pareja y a la dirección en la que se midió.** Citarla en otra
    es un error, aunque el número sea real. **El 15/10 es el primer caso documentado de esto
    exactamente**: el bloque de 3.206 es de CLI-13 ← NOR-10 y se usó para razonar sobre NOR-10 ←
    CLI-12, donde el bloque fue 2.857 en 8 de 8 pasadas. Error de los dos: Code lo conectó con la
    frase B en su informe del 14/10 sin decir que eran parejas distintas, y el arquitecto lo metió
    en la consulta F-127 (punto 2.4) sin comprobar de qué pareja venía. De ahí salió un párrafo
    falso en la consulta y una predicción de Fable apoyada en él.
    Pertenece a una familia más amplia —afirmar algo sin comprobar de dónde sale— que tiene cuatro
    casos anotados en este fichero: las tres rutas del proyecto de Claude citadas como si fueran
    del repositorio el 14/10 (regla 8) y la cita no literal «poner» por «usar» de la consulta F-126
    (regla 9). **Antes de usar una cifra: ¿de qué pareja, de qué dirección y de qué fecha es?**
    (16/10/2026)
13. **Los punteros al código se dan POR NOMBRE, no por línea.** Fichero y función (o constante); el
    número de línea, si se da, va como ayuda y con la fecha en que se miró. Las líneas se mueven con
    cada commit y una deuda que cita líneas envejece mal: el 16/10 el arquitecto dio `:1339` por
    `:1337`, y el 21/10 los dos ÷4 que la deuda situaba en `anthropic-client.ts:322` (y un informe
    de Code en `:341`) estaban en otras líneas. (Arquitecto, 21/10/2026)
