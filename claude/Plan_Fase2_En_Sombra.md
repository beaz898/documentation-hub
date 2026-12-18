# PLAN — LA FASE 2 EN SOMBRA: UNA LECTURA BARATA, CONSULTA A CONSULTA, ANTES DEL JUEZ

> Escrito por Code el 18/12/2026, por encargo del arquitecto (12:55 y 13:40, encargo B). **Es un plan: no hay código.**
> Lo aprueba el arquitecto antes de construir nada. Las cifras marcadas **(supuesto)** no salen de una medición. Las
> que sí salen de una llevan su fuente. El primer commit (§i, 1) mide los supuestos antes de construir.

## Qué es

Después de la criba, un modelo barato (Haiku 5.5) lee, por cada consulta (cada trozo del analizado), ese trozo y el
mejor pasaje de cada documento que la consulta encontró. De cada pasaje contesta una sola cosa cerrada: si habla del
mismo asunto con un dato o una regla que podría chocar. **En sombra**: no cambia los candidatos, el juez, las
tarjetas, el resumen ni los créditos. Lo que contesta se guarda para leerlo con SQL.

## ⚠️ Antes de los números: una regla de la casa que esto pisa

CLAUDE.md: «DATOS DEL CLIENTE: se persisten donde se MUESTRAN, y se envían a un modelo solo donde DECIDEN». En
sombra, la fase 2 envía texto del cliente a un modelo y no decide nada. Hoy no hay cliente, pero CLAUDE.md lo dice:
**«hoy no hay cliente» no es razón para dejar una fuga abierta.** Propongo dos cosas:

- el interruptor sólo enciende para una **lista de organizaciones** escrita en la variable (la casa y el ensayo). Con
  cualquier otra, la fase 2 no corre, aunque el interruptor esté encendido;
- **fecha de caducidad**: la sombra termina cuando la fase 2 decida algo o se retire.

Esto lo decide el director, no un sí rápido.

## a) Tamaño

**Los datos medidos** (`SQL_ENS_01`, 18/12, 12:20 y 12:21, criba v2, 10 documentos en la organización del ensayo).
Las parejas consulta→documento son la suma de la columna «N de M consultas» de la cola. Cada una es un pasaje que
leer.

| | consultas | parejas (pasajes) | pasajes por consulta |
|---|---|---|---|
| NOR-11 | 15 | 74 | 4,9 |
| NOR-10 | 67 | 302 | 4,5 |

**Los supuestos:**
- un trozo mide unos 1.000 caracteres. Sale de NOR-10, 60.038 caracteres en 67 trozos (896), y de NOR-11, 14.437 en
  15 (962); el troceador apunta a 1.200 (`lib/chunking.ts:26-29`);
- 3 caracteres por token **(supuesto)**. El tokenizador de Haiku 5.5 cuenta un 30 % más que el anterior
  (`shared/models.md` de la skill de la API). El commit 1 lo mide con los juicios ya guardados: `llamadasAlModelo`
  guarda por petición la longitud estimada (`entradaEstimada` = caracteres / 4) y los tokens reales;
- el enunciado ocupa unos 600 tokens **(supuesto)**; cada pasaje, unos 340 con su rótulo; el trozo analizado, unos
  333;
- la salida va con el pensamiento apagado (`thinking: {type: "disabled"}`, que Haiku 5.5 admite con effort `low`,
  según la skill): unos 30 tokens por consulta **(supuesto)**.

**Por análisis, sin tope y con una llamada por consulta:**

| | llamadas | entrada | salida | coste |
|---|---|---|---|---|
| NOR-11 | 15 | 15 × 933 + 74 × 340 = 39.155 | ~450 | 0,0039 + 0,0002 ≈ **0,004 USD** |
| NOR-10 | 67 | 67 × 933 + 302 × 340 = 165.191 | ~2.000 | 0,0165 + 0,0010 ≈ **0,018 USD** |

Precios del arquitecto, comprobados en la skill de la API (`shared/models.md:91`): 0,10 y 0,50 USD por millón con 100K
tokens de entrada o menos por petición. Ninguna petición de este plan pasa de 10.000.

**Tiempo (supuesto):** de 2 a 4 s por llamada de unos 8.000 tokens de entrada con la salida corta. Sin medir:
el juez se midió en 2,0 s más 3,51 ms por token de salida (`continuacion-del-juez.ts:30-33`), pero con otra entrada.

## Cómo crece con el corpus

- Parejas = la suma, por consulta, de los documentos distintos entre sus 25 trozos. Así que cada consulta aporta 25
  como mucho, y hay 120 consultas como mucho (`muestras.ts`): **la cota dura es 3.000 por análisis.**
- Hoy, con 10 documentos, sale a 4,5–4,9 por consulta. La medida de hoy con 16 documentos da el segundo punto (predije
  80–120 y 320–420). Con dos puntos no se ajusta una curva. Lo que sí se sabe es la dirección: con el corpus de un
  cliente (cientos de documentos), cada consulta se acerca a 25 documentos distintos. NOR-10 iría entonces hacia
  67 × 15–25 = 1.000–1.700 pasajes, o 0,06–0,10 USD sin tope.
- **Por eso el tope no es opcional.**

## b) Coste fijo

- **El hueco:** 0,30 € con un margen bruto del 70 % deja un coste de 0,09 € como mucho. En dólares depende del cambio,
  que no se lee desde aquí: con el euro entre 1,05 y 1,20 USD, entre 0,095 y 0,108 USD. Con el rápido de tandas de 5 en
  0,085 (cifra del arquitecto), **a la fase 2 le quedan entre 0,010 y 0,023 USD.**
- **El tope que propongo: 160 pasajes por análisis**, lo que da como mucho unos 70.000 tokens de entrada (160 × 340 +
  ~35 trozos analizados × 333 + ~9 enunciados × 600) y **≈ 0,0075 USD, sea cual sea el largo del documento.** Cabe en
  el peor cambio con margen.
  - NOR-11 (74) se lee entero.
  - NOR-10 (302) lee 160 y deja 142.
- **Qué se lee primero:** el orden lo decide la medida de hoy (`SQL_ENS_01`, bloque 6).
  - El criterio, escrito antes de verla: si las 6 parejas del choque quedan dentro de las 160 primeras de su análisis
    por lo corregido, y no por el parecido tal cual, se ordena por lo corregido. Si en las dos cuentas quedan dentro,
    se queda el parecido, que es más simple. Si en ninguna, el tope de 160 se lleva justo lo que no debe, y el plan
    vuelve al arquitecto.
  - Hoy esto no se puede decidir: no hay datos del bloque 6.
- **Cómo se retoma lo que quedó fuera:** el análisis guarda qué parejas leyó (consulta, documento y trozo; sin texto).
  El siguiente análisis del mismo texto (la misma `huellaDelAnalizado`) empieza por las que no se leyeron. Es la misma
  huella que usará la memoria del commit 3, y por eso `SQL_PAR_02` la comprueba hoy.
  - Si el texto cambió, se empieza de cero.
  - Con el corpus cambiado, las parejas cambian, y se cuenta cuántas de las «pendientes» ya no existen.
- **El verificador en Haiku 5.5 (sólo la cuenta, sin construir):**
  - hoy usa Haiku 4.5 (`verify-findings.ts:253`) a 1 y 5 USD por millón. Con Haiku 5.5, a 0,10 y 0,50, y un 30 % más
    de tokens por el mismo texto, cuesta un 13 % de lo de ahora: **abre el 87 % de lo que hoy cuesta el verificador**;
  - cuánto es eso en dólares no lo sé: depende de su parte de los 0,085. La saca el commit 1, de
    `llamadasAlModelo` (los tokens por etapa, `etapa = 'verificador'`). No pongo una cifra que no está medida.

## c) Agrupación

- **Recomiendo lotes de varias consultas por llamada, hasta unos 8.000 tokens de entrada (unas 5–6 consultas), y no una
  llamada por consulta.**
- Con el tope de 160 pasajes salen unas 9 llamadas en lugar de unas 35, y el enunciado se repite 9 veces en lugar de
  35. Eso son unos 15.000 tokens menos, que ahorran ≈ 0,0015 USD por análisis.
- Lo que decide no es el coste, es el tiempo: 9 llamadas con 4 a la vez son 3 rondas (6–12 s), y 35 son 9 rondas
  (18–36 s), que ya es lo que tarda el juez.
- El precio de agrupar: una respuesta mal formada pierde un lote (5–6 consultas) y no una sola. Se cuenta
  (`fase2.lotes_fallidos`), y dentro de un lote cada consulta lleva su número, así que una respuesta parcial vale para
  las consultas que sí contestó.
- Un pasaje que sale en varias consultas del mismo lote se escribe una vez, y se nombra por su número en cada una.
  Cuántos se repiten lo cuenta el commit 1 (pasajes distintos frente a parejas).

## d) Dónde corre

- **En paralelo con el rerank y el juez:** empieza en cuanto la recuperación devuelve la criba, antes del rerank
  (`pipeline.ts`, tras `retrieveCandidates`, `:239`). Se recoge donde se cierra la criba, al final (`:619`). **No alarga
  el análisis**: sus 6–12 s caben en lo que tardan el rerank y el juez (la mediana del juez, ~20 s,
  `continuacion-del-juez.ts:30-33`).
- **Si no le da tiempo, se suelta:** al llegar a `:619` no se la espera. Las peticiones pendientes se abortan, lo
  hecho se guarda como parcial y se cuentan `fase2.soltada` y los lotes sin terminar. El análisis sale igual.
  `maxDuration` (120 s, `app/api/analyze-v2/route.ts:54`) y `max_tokens` del resto no se tocan.
- **Peticiones por minuto:** unas 9 más por análisis. El limitador es una ventana compartida en Supabase (800
  peticiones, 360.000 tokens de entrada y 72.000 de salida por minuto, `lib/llm/rate-limiter.ts:4-6`; falla abierto).
  ⚠️ **Comparte la ventana con el juez**: con la ventana llena, una petición de la fase 2 puede retrasar la del juez.
  Su petición no cambia ni un carácter, pero sí cuándo sale. Se declara, y se mide con `esperaMs` en
  `llamadasAlModelo`.
- **Un 429:** como mucho dos intentos con una espera corta, no los cinco del cliente (2→5→10→15→20 s), porque en
  sombra no merece la pena esperar 52 s. Es un presupuesto con nombre, como los dos de los embeddings. Si
  `callAnthropicJson` no admite un tope de intentos por llamada, se le añade la opción sin cambiar el defecto: no lo
  he comprobado.

## e) El enunciado y la respuesta (borrador)

```
Eres un lector de documentos de una clínica. Te doy, por cada CONSULTA, un trozo del documento analizado y varios
PASAJES de otros documentos, numerados. De cada pasaje contesta una sola cosa:
¿Hablan del mismo asunto con un dato o una regla que podría chocar?
Marca un pasaje si los dos hablan de lo mismo (el mismo plazo, la misma cantidad, el mismo responsable, el mismo
procedimiento) y lo que dice uno podría no casar con lo que dice el otro. No decidas si de verdad chocan: eso lo
decide otro. No marques un pasaje sólo porque trate el mismo tema.
Contesta SOLO con este JSON, sin texto antes ni después:
{"consultas":[{"consulta":<número>,"marcados":[<números de pasaje>]}]}
Una entrada por cada consulta, con "marcados": [] si no marcas ninguno.
```

- El cuerpo de cada lote: «CONSULTA n», con su trozo, y debajo «PASAJE k» con su texto. Los números los pone el
  código; el modelo no ve nombres de documento ni ids.
- **Versionado por su huella**, como el del árbitro (`HUELLA_DE_LA_PREGUNTA`, `enunciado-del-arbitro.ts:49`): sha256
  del enunciado, guardado con cada análisis. Cambiar una coma cambia la huella.
- Respuesta cerrada: sólo números. Un número que no es de un pasaje de esa consulta se cuenta
  (`fase2.marcas_invalidas`) y no se guarda.

## f) Lo de siempre

- Va por `llm-client.ts`, con reintento y espera. Si falla, ninguna marca y el análisis sigue.
- Cada llamada queda en `analysis.llamadasAlModelo` con la etapa nueva `'fase2'`, que se añade a `EtapaDeLlamada`
  (`registro-de-llamadas.ts:58`).
- Se registran modelo, tokens y latencia, sin nombres ni texto.
- El modelo se fija en `lib/llm/modelos.ts`, sin variable de entorno.
- El interruptor propuesto, `ANALYSIS_FASE2_SOMBRA`: sólo «1» enciende, falla cerrado y avisa con cualquier otro
  valor, como `interruptorDeLaCribaEnSombra` (`criba-en-sombra.ts:85-92`). Necesita también la criba en sombra
  encendida, y la lista de organizaciones de arriba.
- Los campos nuevos del jsonb son opcionales. Ningún fichero nuevo pasa de 400 líneas. Nada de pantalla.

## g) Qué se guarda y cómo se lee

- **En `analysis.fase2`** (opcional, sin texto):
  - `version`, `huellaDelEnunciado`, `modelo`, `tope` y `orden` (parecido o corregido);
  - `parejasPosibles`, `parejasLeidas`, `parejasMarcadas` y `parejasFueraPorElTope`;
  - `lotes`, `lotesFallidos`, `soltada` y `ms` (las magnitudes van en el campo y no en contadores, por la cláusula 2
    de `claude/Contrato_Contadores.md`, como `msBusqueda`);
  - `leidas` y `marcadas`: listas de `{consulta, documentId, trozo}`.
- **Contadores `fase2.*`**, en `pipeline_counters` y en `claude/Contrato_Contadores.md`: `encendida`, `lotes`,
  `lotes_fallidos`, `parejas_leidas`, `parejas_marcadas`, `parejas_fuera_por_el_tope`, `marcas_invalidas` y `soltada`.
- **El coste:** de los tokens de `llamadasAlModelo` con `etapa = 'fase2'`, por los precios, en SQL. No se guarda
  un coste calculado.
- **`SQL_F2_01`** (nuevo, sólo lectura, con arnés). Las frases de los controles se comprueban contra `SQL_ENS_01` con
  una prueba, como hace `SQL_ENS_02`. Lee, del último rápido de NOR-11 y de NOR-10 en el ensayo:
  - por control, si su pareja del choque quedó leída y marcada;
  - por falso amigo, si quedó marcado (FALSO POSITIVO);
  - los totales de parejas leídas y marcadas;
  - tres colas lado a lado: por número de marcas, por parecido (la de la criba) y lo que fue al juez;
  - el coste y el tiempo de la fase 2, y si se soltó.

## h) Cómo se prueba que no cambia nada

- **El análisis publicado es el mismo:** prueba del pipeline con el modelo de mentira (las respuestas de cada etapa
  fijadas). Se corre con el interruptor apagado y encendido, y el análisis debe salir igual, quitando `fase2`, los
  `fase2.*` y las entradas `'fase2'` de `llamadasAlModelo`. Se comparan las tarjetas, el resumen, los solapamientos,
  la cobertura y la criba.
- **La petición del juez no cambia ni un carácter:** se captura el cuerpo de la petición del juez en las dos corridas,
  y debe ser idéntico byte a byte, como en `lib/llm/cuerpo-byte-a-byte.test.ts`. Lo mismo para el rerank, el
  verificador y la síntesis.
- **Prueba de arquitectura:** `judge.ts`, `rerank.ts`, `verify-findings.ts`, `synthesize.ts` y la ruta no importan
  nada de la fase 2. La fase 2 no escribe en Supabase ni toca créditos.
- **Mutantes:**
  - que la fase 2 quite un candidato o reordene los del rerank: la primera prueba en rojo;
  - que añada una línea al prompt del juez: la segunda en rojo;
  - que no se suelte a tiempo: la prueba del tiempo en rojo.
- **Escalones de la medida en producción:**
  - escalón 1: `SQL_CHG_17` y `SQL_CHG_19` (con las claves `fase2.*` nuevas declaradas) iguales a la pasada anterior;
  - escalón 2: las marcas.

## i) Commits y tiempo estimado

1. **Los dos números de la sombra** (aceptado a las 13:40, punto 3): por consulta, cuántos pasajes trajo y el
   parecido del último; por pasaje, su puesto entre los de su consulta. Con su prueba, y se sube cuando acabe la
   medida de hoy. **1–2 h.**
2. **`SQL_F2_00`, sólo lectura:**
   - los caracteres por token del juez con Haiku 5.5 (`entradaEstimada` × 4 frente a los tokens reales);
   - la parte del verificador en el coste del rápido;
   - los pasajes distintos frente a las parejas.
   Cambia los supuestos por medidas antes de construir. **1 h.**
3. **El módulo puro:** el reparto en lotes con el tope y el orden, el enunciado y su huella, y la lectura de la
   respuesta y las marcas. Con pruebas y mutantes. **3–4 h.**
4. **El cableado tras el interruptor:** la lista de organizaciones; correr en paralelo y soltar a tiempo; la etapa en
   el registro; los contadores y el contrato; el campo del jsonb; las pruebas de §h. **3–4 h.**
5. **`SQL_F2_01` con su arnés.** **2 h.**

En total, unos **dos días de trabajo**. Cada commit lleva su verificación entera. Nada se sube sin la frase del
director, y nada de producto se sube mientras dure una medida.
