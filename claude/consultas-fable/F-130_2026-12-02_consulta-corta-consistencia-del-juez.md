---
CABECERA DE ESTADO — la ÚNICA parte mutable de este fichero
Consulta: F-130, consulta corta y su respuesta · LA CONSISTENCIA DEL JUEZ
Asunto: nueve pasadas con la entrada idéntica, el núcleo A, B y C en 9 de 9, y qué hacer con la varianza (high, votación,
        puerta, modelo)
Fecha de envío: 02/12/2026 · Fecha de respuesta: 02/12/2026
Fuente: texto pegado por el director en el encargo del 02/12/2026. Los dos textos se archivan LITERALES, sacados por script del
        registro de la conversación, sin resumir y sin corregir nada.
Huellas (sha256, 16): a eb36e66f2f59fda8 · b b843434990ff53b0
⚠️ LO QUE COTEJÓ CODE EN LA CONSULTA (a), ANTES DE ARCHIVARLA:
        · r ≈ 0,12 entre la salida del juez y las contradicciones publicadas: recalculado, 0,121 (salida de SQL_CHG_04 y
          contradicciones del detalle de SQL_CHG_02, pasadas 64 a 72, en el mismo orden). CUADRA.
        · «37 de 41 … en 8 o 9 pasadas» y «el 46 % … citado distinto»: salen de SQL_CHG_03 (28 + 9; 19 de 41). CUADRAN.
        · ⚠️ «d. Sonnet 5 · medium … ×24,6»: NO ES LA CIFRA DE UNA PASADA. En el cuadro de costes, ×24,6 es Sonnet 5 · medium
          CON 3 PASADAS sobre el análisis entero, y es un SUELO (k = 1), no una cifra exacta. Una pasada de Sonnet 5 · medium
          es ≥ ×8,6 sobre el análisis y ≥ ×20 sobre el juez. Lo enviado se queda como se envió.
        · «×1,8 EXACTO» para la votación: exacto SIN caché de prompt (0,60 + 0,40 × 3). Con caché, ver la nota de abajo.
⚠️ LAS FICHAS QUE CITA FABLE EN SU PUNTO 5, BUSCADAS EN EL ARCHIVO POR CODE (02/12), y la nota de la caché: al final, en (c).
---
## (a) LA CONSULTA CORTA, tal como se envió a Fable

CONSULTA CORTA · LA CONSISTENCIA DEL JUEZ · 02/12/2026

1 · QUÉ SE MIDIÓ
Producto, no herramienta. Pareja NOR-10 ↔ CLI-12, modo rápido, `pareja_entera`
encendido, juez `claude-haiku-5-5` con `effort: medium` y SIN temperatura. n = 9
pasadas, el 02/12/2026 de 11:27 a 11:50. **La entrada es demostradamente idéntica,
por dos caminos independientes:** la misma huella de prompt (`5734d0b9869a11a4`) y
los mismos 54.095 tokens de entrada en las nueve. Regla de cuenta: contradicciones
publicadas por análisis, e identidad de hallazgo en dos niveles —(a) las dos citas
exactas, que es la identidad que usa el producto al descartar, y (b) el par de
trozos donde caen, un proxy declarado—. Todo con SQL de sólo lectura, cotejado por
Code contra el archivo, con arneses en PGlite y mutantes (37 y 15, todos rojos).

Lo que salió:
· contradicciones publicadas: 3 a 7, media 4,6.
· **A, B y C en 9 de 9. D en 0 de 9. Cero celdas dudosas.** El núcleo aguanta.
· Por ubicación, 37 de 41 publicaciones son hallazgos que salen en 8 o 9 pasadas.
  El borde real son 4 de 41, el 10 %.
· El 46 % de lo publicado es «el mismo sitio, citado distinto».
· **Solapamientos: ninguno sale en las 9.** El más estable, 6 de 9. El 57 % sale en
  una o dos pasadas. Ahí varía LO QUE ENCUENTRA, no cómo lo cita.
· El mismo sitio sale como contradicción en 9 de 9 y como solapamiento en 2 de 9.

2 · EL TEXTO LITERAL
No aplica: la pregunta no es sobre un texto.

3 · QUÉ CREEMOS Y QUÉ PROPONEMOS
No podemos fijar el juez: la API no tiene semilla, `claude-haiku-5-5` sólo acepta
`temperature: 1`, y la versión `2026-10-21` retira `temperature` en todos los
modelos. Descartamos volver a Haiku 4.5 por eso mismo.

Nuestra lectura: la fiabilidad del núcleo NO es el problema; lo son los
solapamientos y la varianza de cita. Proponemos, por orden de coste (el análisis
entero cuesta hoy 0,034 USD, medido):
```
a. VOTACIÓN ×3 sólo del juez, publicando lo que salga en ≥2 de 3 ... ×1,8 EXACTO
   Nos la sugiere nuestro propio dato: con «≥2 de 3» se conservan A, B y C y cae
   casi todo el borde. Es el único múltiplo sin incógnitas: tres llamadas al juez
   en lugar de una, y el juez es el 40 % del análisis.
b. APRETAR LA PUERTA DE CITAS, determinista y sin coste ............. ×1,0
c. effort: high ........................... NO MEDIDO: no lo hemos probado nunca
d. Sonnet 5 · medium ....................... ×24,6 (aritmética de tarifas)
```
⚠️ **Dos cosas que NO sabemos y no queremos aparentar que sabemos:**
· **No hemos probado `high`.** Las nueve pasadas son `medium`. No tenemos ni su
  coste ni su efecto.
· Lo único que sabemos de cerca es esto, y lo damos como dato suelto, no como
  argumento: **dentro de `medium`, el razonamiento varía un 64 % entre pasadas
  (4.892 a 8.040 tokens de salida) con la entrada idéntica, y cuánto piensa no
  predice cuántas contradicciones publica (r ≈ 0,12, n = 9).** No sabemos si eso
  dice algo sobre subir el esfuerzo a propósito en todas las pasadas, que es un
  mecanismo distinto de la fluctuación aleatoria. Si te dice algo, dínoslo.

4 · QUÉ DECISIÓN DEPENDE DE TU RESPUESTA, Y ES ANTES DE PULSAR
Si gastamos nueve pasadas más midiendo `effort: high`, o vamos directos a diseñar
la votación ×3. Y dos preguntas de diseño que no podemos medir hoy:
· ¿«≥2 de 3» es una agregación sana, o tiene un modo de fallo conocido? Nos
  preocupa que vote estable lo frecuente Y lo sistemáticamente equivocado.
· La inestabilidad de CLASIFICACIÓN —el mismo par de textos como contradicción unas
  veces y como solapamiento otras— ¿es el mismo problema o es otro distinto?

5 · QUÉ TOCA DE LO TUYO
No identificamos ninguna ficha tuya que esto toque: abre un frente nuevo. Si hay
alguna posición tuya sobre variabilidad del modelo o consistencia entre pasadas que
deberíamos estar citando aquí, dínosla y la archivamos con su identificador.

## (b) LA RESPUESTA CORTA DE FABLE, tal como llegó

RESPUESTA CORTA DE FABLE · LA CONSISTENCIA DEL JUEZ · 02/12/2026

La decisión: ni high ni votación todavía. Antes de pulsar hay tres cuentas gratis sobre las 9 pasadas que ya tenéis, y pueden cambiar lo que se construye.

1 · Por qué no gastar las nueve pasadas en high

El núcleo ya está en 9 de 9. Lo que varía son los solapamientos y la forma de citar, y no veo mecanismo por el que más razonamiento estabilice ninguna de las dos cosas.
El r ≈ 0,12 no dice nada: con n = 9 el intervalo es enorme, y la fluctuación espontánea no es lo mismo que subir el esfuerzo a propósito.
Además, el número de contradicciones publicadas es mala variable: casi la mitad de su varianza es «mismo sitio, citado distinto».

2 · ¿Es sana «≥2 de 3»?
Sí, con cuatro modos de fallo conocidos. Buscable: «self-consistency», «majority voting».

Quita varianza, no sesgo. Un falso que el juez emite el 80 % de las veces pasa el voto. Vuestra preocupación es correcta; el control de eso sigue siendo el verificador, no el voto.
Depende de la identidad. Con la identidad por citas exactas, el 46 % de «mismo sitio, citado distinto» no casaría entre pasadas y el voto tiraría hallazgos verdaderos. Hay que votar por sitio.
Convierte «a veces» en «nunca». Un hallazgo que sale el 12 % de las veces pasa el voto el 4 %. Eso es decisión de producto, del director. Lo que caiga debe contarse, no desaparecer.
La zona media sigue siendo una moneda. Algo que sale 6 de 9 se publicaría el 74 % de las veces; algo al 50 %, el 50 %. El voto afila los extremos, no el centro.

Un detalle de coste: el ×1,8 supone pagar tres veces la entrada. Con caché de prompt sobre los 54.095 tokens idénticos sería menos, si la primera llamada termina antes de lanzar las otras dos. De entrenamiento, a verificar.

3 · La clasificación inestable es otro problema
El mismo sitio sale como contradicción en 9 de 9 y como solapamiento en 2 de 9. No es inestabilidad: las dos etiquetas no son excluyentes, porque una contradicción también es «los dos hablan de lo mismo». Se arregla con una precedencia determinista, como vuestro cubierto_por_diff: si un sitio se publica como contradicción, no se publica como solapamiento.

4 · Los solapamientos también son otro problema
Ninguno sale en las 9 y el 57 % sale una o dos veces. Eso parece una lista con tope sobre un conjunto grande: el juez muestrea cada vez unos distintos, y ninguno tiene por qué ser un error. El voto no lo estabiliza, solo deja menos. Si la cuenta de abajo lo confirma, el arreglo está en la pregunta y es decisión de diseño, no de consulta corta.

5 · Sobre (b), «apretar la puerta»
Cuidado con el verbo. Endurecer la puerta tira hallazgos, y eso ya lo vivimos. Lo que toca es unificar la identidad: publicar siempre el tramo real del documento y desduplicar por posición.

Las tres cuentas gratis, sobre las 9 pasadas

Colapsar por sitio y aplicar la precedencia, y volver a contar las contradicciones por pasada.
Simular el voto: las 84 ternas posibles de 9 pasadas, con identidad por sitio. Dice exactamente qué conservaría y qué tiraría «≥2 de 3» antes de pagar nada.
Curva de acumulación de solapamientos por sitio: cuántos distintos aparecen al sumar pasadas.

Predicciones, sobre esos mismos datos

P-C1: en la simulación, A, B y C salen en 84 de 84 ternas, y cada una de las 4 publicaciones del borde en menos del 10 %.
P-C2: la curva de solapamientos no se aplana en 9; siguen apareciendo sitios nuevos en las pasadas 7 a 9.
P-C3: tras colapsar por sitio y aplicar la precedencia, el recuento de contradicciones por pasada varía en 2 o menos.

Si P-C3 acierta, puede que las contradicciones no necesiten voto, y el ×1,8 solo compraría quitar un borde del 10 %.

Lo mío que esto toca, para citar

F-117 P2: banda de ruido antes de comparar nada.
F-123: estable e inestable por hallazgo, no por recuento.
F-130 P3: la franja cerca del umbral y la curva de acumulación (E5), que es la tercera cuenta.
F-130, adenda del 02/11: el acuerdo «2 de 3» y su aritmética.
F-125 y F-127: publicar el tramo real y desduplicar por posición.
F-116: un falso confirmado cuesta más que una omisión.

Para el director: las contradicciones importantes salen siempre. Lo que baila es cómo se citan y qué solapamientos se listan. Antes de pagar el triple de juez, tres cuentas gratis dirán si hace falta. Votar hace que lo que hoy sale a veces no salga nunca, y esa decisión es tuya.

## (c) NOTAS DE CODE Y DEL ARQUITECTO, FUERA DEL TEXTO DE FABLE (02/12/2026)

**PREDICCIÓN DEL ARQUITECTO, ENFRENTADA A P-C3, escrita ANTES de ejecutar SQL_CHG_05** (literal):
«hay 2 publicaciones duplicadas (B una vez, la otra cara de A una vez), así que 41 publicaciones → 39 apariciones de sitio, y el
mínimo se queda en 3 porque una pasada no trae la otra cara de A. **Yo predigo recorrido de 2 o 3, no «2 o menos».**»

**SEGUNDA PREDICCIÓN DEL ARQUITECTO, sobre el voto «≥2 de 3» simulado, escrita ANTES de ejecutar SQL_CHG_05** (02/12):
«Mi cuenta a mano dice 4 en ~83 % y 5 en ~17 %, porque la otra cara de A sale en 8 de 9 y por tanto pasa el voto en las 84
ternas.» SQL_CHG_05 la califica así: acierta si 4 sale en el 83 % de las ternas y 5 en el 17 %, redondeados.
⚠️ Nota de Code, antes de ejecutar: la cuenta sale exacta (70 y 14 de 84) **sólo si** los dos sitios del borde salen en
pares de pasadas que no comparten ninguna. Si comparten una, da 71, 12 y 1 con 6. SQL_CHG_03 no dice qué pasadas son.

**EL DIRECTOR RETIRA EL DISEÑO DE DOS NIVELES** (02/12, por el arquitecto): no contesta su pregunta. No quiere «posible» y
«muy posible»: quiere que el NÚMERO no varíe. SQL_CHG_05 simula un solo nivel, «≥2 de 3». Sigue sin decidirse ninguna votación.

**AL REGISTRO, ERROR DEL ARQUITECTO (04/12/2026; «mi quinto error del día», sus palabras)**: dijo que «la duplicidad de A se
arregla al colapsar por sitio», y es falso. Las dos caras de A caen en sitios distintos —la responsabilidad en «trozos 2 ↔ 3», la
retirada del autoclave en «trozos 2 ↔ 4»— y no colapsan. Lo que colapsa son las publicaciones repetidas de un mismo sitio dentro
de una misma pasada (B y la retirada del autoclave). Lo cazó Code al construir SQL_CHG_05, y SQL_CHG_05 no inventa un criterio
para juntar las dos caras: decidir que son un solo hallazgo sería otra identidad, y no está decidida.

**LO QUE NO CAMBIA** (arquitecto, 02/12): la votación hace que un hallazgo que hoy sale a veces no salga nunca. Eso cambia lo que
promete el producto: no lo cierra un sí de Fable, lo decide el director. **Nada de votación todavía.**

**LAS SEIS FICHAS DEL PUNTO 5 DE FABLE, buscadas en `claude/consultas-fable/` y en este registro** (Code, 02/12):
- **F-130, adenda del 02/11** (`F-130_2026-10-28_que-decide-lo-que-un-juez-escribe.md`, (g), «PREGUNTAS DEL DIRECTOR»): EXISTE, y
  es más que una aritmética: **D9 lleva «[DECISIÓN DEL DIRECTOR: 2 de 3, con revisión]»**, con su tabla (2 de 3: D 97,2 %,
  discutible 50 %, falso 0,26 %; 3 de 5 como paso siguiente) y su condición de revisión (D < 19 de 20 firmada, o coste medido
  menor → 3 de 5). ⚠️ **PERO ERA OTRO MECANISMO:** la PASADA 2 de F-130 —una pregunta cerrada por pareja, repetida dos veces SÓLO
  en las parejas positivas—, no votar la salida libre del juez por sitio. Y **D7 resolvía ya la preocupación del arquitecto**: dos
  niveles, «dos o tres de tres, firmada; una de tres, posible con el botón», así que nada desaparece. Además, **D6 lleva
  «[DECISIÓN DEL DIRECTOR: aparcado]»** sobre subir el esfuerzo o el modelo. La pasada 2 NO está construida (`grep` de
  `UMBRAL_FIRMA`, `TIRADAS` y `n_de_3` en `lib`, `app` y `worker/src`: nada), y P-F130-19 (la tasa de «sí» por error, 2 a 5 %)
  NO se ha medido nunca. ⚠️ Y una cifra suya que no casa con los precios de hoy: D6 dice que un modelo mayor costaría «entre 3 y
  5 veces más»; con la página de precios del 02/12, Sonnet 5 es ×20 sobre Haiku 5.5 (Haiku 4.5 frente a Sonnet 4.6 sí era ×3).
- **F-117 P2**: EXISTE y dice eso: «Primero se mide el ruido: el conjunto completo, cinco veces, sin cambiar nada. El rango entre
  pasadas es la banda de ruido.» (`F-117.md:300`).
- **F-123**: EXISTE, pero NO dice esa frase. Habla de la «inestabilidad de emisión, NEGACIÓN 3 de 10 con todo o nada», por
  hallazgo, y la repone de F-120 P2, que se había perdido (`F-123…:369` y `:387`). «Por hallazgo, no por recuento» no aparece.
- **F-130 P3**: EXISTE y dice eso: «Hay un núcleo muy por encima del umbral, A, B y C, que sale siempre, y una franja cerca del
  umbral que sale según la trayectoria. Toda la varianza está en la franja», con la curva de acumulación («species accumulation
  curve») como medida; E5, «curva de acumulación con 10 pasadas» (`F-130_2026-10-28…:195-199` y `:273`). ⚠️ E5 estaba
  **BLOQUEADA** desde el 05/11 por falta de un criterio de «cuándo dos hallazgos de pasadas distintas son el mismo»; la identidad
  por sitio de SQL_CHG_03 es ese criterio (un proxy declarado). ⚠️ Y su predicción de entonces, **P-F130-5: «se aplana entre 7 y 9
  distintos a partir de la sexta»**, va en sentido contrario a la P-C2 de hoy, «no se aplana en 9» (aquélla era sobre los
  hallazgos de la pareja; ésta, sobre los solapamientos).
- **F-125 y F-127**: publicar el tramo real, SÍ (F-125, la reparación por la frase real, hoy en el producto desde F-125 fase 3.1).
  **Desduplicar por posición, NO aparece** en ninguna de las dos: F-127 habla del CORTE por posición, que es otra cosa. Lo más
  parecido del archivo es nuestro, no suyo: «que el hallazgo lleve la POSICIÓN y no sólo el texto» (Code, 19/10, deuda de
  «Mejora con IA», `Estado_Y_Pendientes` §5).
- **F-116**: EXISTE y dice eso: «Un falso confirmado cuesta más que un falso negativo, porque el usuario lo comprueba, ve que no es
  nada, y deja de leer la lista entera» (`F-116.md:295`); y la línea siguiente: «nada desaparece en silencio».

**LA CACHÉ DE PROMPT EN LA VOTACIÓN ×3, consultada en la documentación en vivo** (platform.claude.com/docs/en/build-with-claude/
prompt-caching, 02/12): «For concurrent requests, note that a cache entry only becomes available after the first response starts.
If you need cache hits for parallel requests, wait for the first response before sending subsequent requests.» Fable decía
«si la primera llamada termina»: la documentación dice **empieza**. Con nuestro cliente, que no lee en flujo, «empieza» no se ve y
en la práctica es «termina». Además, la caché **hay que pedirla** con `cache_control`: hoy el juez no la pide (caché escrita y
leída a 0 en las nueve pasadas, SQL_CHG_04). Mínimo cacheable en Haiku 5.5: 512 tokens. Escritura a 5 minutos: 1,25 veces la
entrada; lectura: 0,1 veces.

**La cuenta, con los tokens medidos en SQL_CHG_04** (entrada 54.095, salida media 6.218, tarifa de hasta 100.000; aritmética de
Code, no medición):
- **Juez de la pareja hoy:** 0,008519 USD.
- **×3 sin caché:** 0,025556 (×3,00 el juez; ×1,80 el análisis).
- **×3 con caché** (una escritura a 1,25 y dos lecturas a 0,1; la salida no cambia): 0,017171 (**×2,02 el juez; ×1,41 el
  análisis**, si las dos parejas se comportan igual).
- **El precio de la caché es la latencia:** las dos llamadas de más tienen que esperar a que la primera empiece a responder, y
  con un cliente que no lee en flujo eso es esperar a que termine. El análisis añade, como mucho, la duración de una llamada del
  juez. **No está medida aquí:** el registro por llamada guarda `latenciaMs` por petición y se puede leer sin coste.
