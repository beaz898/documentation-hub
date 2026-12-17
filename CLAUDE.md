# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Development server on http://localhost:3000
npm run build    # Production build
npm run lint     # Lint + type-check
```

## Architecture

**Doclity** is a multi-tenant SaaS for document management and AI-powered analysis. Users upload documents, ask questions, and receive answers grounded in their document content. The system also detects contradictions, duplicates, and quality issues across documents.

### Stack

- **Frontend**: Next.js 15 (React 19, Tailwind CSS)
- **LLM**: Claude Haiku 4.5 (`claude-haiku-4-5-20251001`) / Claude Sonnet 4.6 (`claude-sonnet-4-6`), fijados en código en `lib/llm/modelos.ts` y sin variable de entorno, **salvo el juez**: con `ANALYSIS_JUDGE_MODEL=claude-haiku-5-5` el juez —y sólo el juez— llama a Claude Haiku 5.5 con `output_config.effort = medium` (o el nivel de `ANALYSIS_JUDGE_EFFORT`, desde el 02/12/2026; sin ella, `medium`), sin `temperature` (5.5 rechaza cualquiera que no sea 1) y con `max_tokens` 16.000 (`lib/analysis/modelo-del-juez.ts`, F-128, 19/10/2026; sin la variable, Haiku 4.5 como siempre); el defecto es Haiku (`:88`). En el análisis: juez, rerank, verificador y síntesis → **Haiku** (`judge.ts:874`, `rerank.ts:99`, `verify-findings.ts:253`, `synthesize.ts:266`); el double-check → **Sonnet**, sólo en el exhaustivo (`double-check.ts:364`, llamado en `pipeline.ts:1269`); el agente → Sonnet (`anthropic-client.ts:25`). *(Corregido el 28/09/2026: decía «Sonnet 4.6 (analysis)».)*
- **Vector DB**: Pinecone — multilingual-e5-large embeddings (1024 dims)
- **Auth & Data**: Supabase (PostgreSQL + Row Level Security)
- **Billing**: Stripe (credit-based consumption model, plans + credit packs)
- **Worker**: Node.js on Railway (exhaustive analysis jobs > 30s)

### Multi-Tenant Model

Users belong to organizations (`memberships` table: `user_id`, `org_id`, `role`). All documents, Pinecone namespaces, and credit pools are scoped to `org_id`. Always use `resolveOrg()` from `lib/org.ts` to get the authoritative org — never user metadata.

### Document Ingestion Flow

```
Upload → Text extraction (PDF/docx/md/txt) → Chunking POR SECCIONES: objetivo
         1200, subdivide por encima de 1500, fusiona por debajo de 300, solape
         200 solo dentro de una subdivisión por longitud (lib/chunking.ts:26-29)
       → Pinecone Inference API embeddings (batch 20, rate-limited)
       → Pinecone (vectors, namespace=orgId) + Supabase (metadata + full_text)
```

`app/api/ingest/route.ts` handles validation and collision detection (manual uploads reject duplicate filenames; Drive docs with `source='google_drive'` or `source='onedrive'` are exempt).

**Upload lock**: before indexing, `checkUploadLock()` from `lib/upload-lock.ts` ensures only one user per org uploads at a time (60-min TTL). Returns HTTP 423 if locked.

### RAG Query Flow (`lib/rag.ts`)

1. **Query rewriting** (if conversation history exists): Haiku rewrites the user question into a standalone search query with enough keywords for Pinecone. Non-billable internal call.
2. Embed search query → Pinecone search (top 15 chunks, min score 0.3)
3. Deduplicate to ≤4 source documents; track which `chunkIndex` values matched per doc
4. **Fetch full document text from Supabase** (not just chunks) — avoids context loss from bad chunk boundaries
5. Pass full docs + conversation history to Claude Haiku
6. Return answer + source citations, with `chunks: number[]` and `totalChunks` per source (used for coverage analytics)

### Analysis Pipeline (`lib/analysis/pipeline.ts`)

When requested, the system runs multi-step analysis against existing docs:
- Claim extraction → Pinecone retrieval → **Rerank** (Haiku filters noisy candidates: max 6 quick; exhaustive, the code uses **25** since commit `63cad1bd` of 08/05/2026 —`MAX_SELECTED_EXHAUSTIVE`, `lib/analysis/rerank.ts`—, with no reason written anywhere; whether the intended value is 10 or 25 is **PENDING DECISION**, see the debt entry in `claude/Estado_Y_Pendientes_14-10-2026.md` §5. *Corrected 21/10/2026: this line said «10 exhaustive» since 19/05, which was never true.*) → Contradiction/duplicate verification → Synthesis
- Each step calls Claude via `lib/analysis/llm-client.ts`
- Results are confidence-scored findings users can accept/reject before saving improvements

**Qué recibe el juez por cada lado** (28/09/2026, F-118 — toda consulta sobre el juez lo lista así; `claude/Protocolo_Harness_Tasas.md`). Cada cifra con su línea, para que una errata se caiga al leerla. *(Corregido el 10/11/2026: la tabla describía un solo régimen del rápido como si fuera el único, callaba el interruptor que lo gobierna, y sus líneas se habían movido. Ese silencio produjo un error el mismo día: «3.000 por candidato» se dio como lo que lee el rápido.)*

⚠️ **EL RÁPIDO TIENE DOS REGÍMENES, Y LOS ELIGE `ANALYSIS_PAREJA_ENTERA`, UNA VARIABLE DE VERCEL QUE NO ESTÁ EN EL REPOSITORIO.** Antes de afirmar qué lee el juez en producción, hay que saber su valor en Production, visto en el panel y no recordado. **El exhaustivo no la lee nunca** (`parejaEnteraEnEsteModo`, `lib/analysis/judge.ts:1291-1293`).
- **Apagado** (la variable no existe, o vale cualquier cosa distinta de «1»; falla cerrado, `interruptorParejaEntera`, `judge.ts:1278-1285`): es la **tijera vieja** de la tabla de abajo (`judge.ts:1370`).
- **Encendido** (exactamente «1»): la pareja se lee con una ventana de **150.000 caracteres** (`TAMANO_VENTANA`, `lib/analysis/reparto-de-la-pareja.ts:45`; el reparto, `repartoDeLaPareja`, `:75`). Si los dos documentos caben, van **los dos ENTEROS** (`pareja_entera`, `judge.ts:1387-1398`). Si no caben, hay **corte honesto**: el candidato entero si cabe en su resto, y si no, su bloque por relevancia; el analizado se lleva lo que quede, cortado en un límite de pieza (`judge.ts:1407-1411`). Ejemplo: NOR-10 ↔ CLI-12 suman 121.936 y caben enteros (`reparto-de-la-pareja.ts:40-42`).

**La tijera vieja** (rápido con el interruptor apagado) y el exhaustivo:

| Lado | Qué texto entra | Cuánto, en rápido con la tijera vieja | Criterio de corte | Exhaustivo |
|---|---|---|---|---|
| **Analizado** | armado desde sus trozos guardados (`buildAnalyzedDocumentText`, `lib/analysis/judge.ts:1061`); sin trozos, texto plano (`judge.ts:1131-1136`) | los primeros **6.000 caracteres** (`NEW_DOC_LIMIT_QUICK`, `judge.ts:45`) | **por POSICIÓN**, a mitad de frase o de tabla (`recortarAnalizado`, `judge.ts:1207`) | entero |
| **Candidato** | sus trozos, por orden de parecido (`selectUnitsWithinBudget`, `lib/analysis/retrieval.ts:1111`) | **3.000 caracteres** por candidato (`FRAGMENT_BUDGET_CHARS_QUICK`, `retrieval.ts:104`), tope de **25** trozos (`retrieval.ts:110`) | **por RELEVANCIA**, trozos enteros; el que no cabe se salta y se prueba el siguiente (`retrieval.ts:1134-1141`) | los mismos 3.000, salvo `ANALYSIS_EXHAUSTIVE_BUDGET_CHARS` (`retrieval.ts:177-189`) |

- Las **consultas de búsqueda** no pasan por el 6.000: salen de todos los trozos del documento entero, hasta 120 (`lib/analysis/muestras.ts:21-25`).
- Lo que vio el juez queda en su salida: `textoAnalizado` (`judge.ts:1098`) y, por cada pareja, `lecturaDeLasParejas` con el régimen que se aplicó (`judge.ts:1100`).
- Ninguna de las dos cifras tiene medición detrás; son tijeras nuestras, no límites del modelo (`claude/consultas-fable/F-118_2026-09-28_simetria-de-lectura.md`, sección d).

**La puerta de citas del juez** (`fixQuotesInJudgment`, `lib/analysis/judge.ts`; 13/10/2026, F-125 fase 3.1). Un hallazgo pasa sólo si las citas de sus dos lados están en el texto que se le ENTREGÓ al juez de ese lado (`lib/analysis/pajar-de-la-cita.ts`). Por cada cita, en este orden:
1. **La comprobación de siempre** (`lib/analysis/coincidencia-de-cita.ts`): literal o normalizada. El paso de cabeza y cola (los 20 primeros caracteres normalizados y los 20 últimos) ya no acepta desde B.318: sólo da nombre al fallo (`cabeza_sin_cola`, `cola_demasiado_lejos`…).
2. **La glosa** (`glosa-de-cita.ts`): se reintenta quitando lo que vaya entre corchetes.
3. **Sólo en las CONTRADICCIONES, el tramo literal más largo** (`repliegue-de-tramo.ts`, `tramo-de-cita.ts`, `frase-real.ts`): la cita se ancla por el tramo literal más largo que comparte con el texto entregado (≥ 40 caracteres normalizados y ≥ 50 % de la cita), no por sus 20 primeros caracteres. Si el resto de la cita es otro tramo literal (≥ 40) y entre los dos la cubren entera, la cita es «recompuesta»: **lo que se publica es la frase real del ancla, nunca el empalme del juez**, y la marca `recompuesta` guarda la otra frase y la cita del juez. Al verificador le llegan los trozos de las dos frases (`decision-de-la-cascada.ts`, `conLaFraseDelResto`); si el contexto de la frase del resto sale VACÍO, el hallazgo muere (con las dos frases en el mismo trozo no está vacío y sigue: es LUGAR). Una contradicción recompuesta que caería en la rama de reclasificar a solapamiento también muere (D4). Seis contadores `juez.*` (`claude/Contrato_Contadores.md`).
- ⚠️ **Desde el 13/10/2026, `estado: 'cruza'` en el contexto del verificador NO significa sólo «la cita cruza trozos»**: también lo pone la unión de un hallazgo recompuesto con las dos frases en trozos distintos, y entonces los vecinos van vacíos a propósito. Lo que separa los dos casos es `juez.citas_recompuestas_en_trozos_distintos`.
- **Prompt estricto, puerta tolerante** (F-126, 13/10/2026; es la ley de Postel —estricto en lo que se pide, tolerante en lo que se acepta—, y la tolerancia sólo es legítima con contador). El prompt del juez exige citas contiguas y prohíbe empalmar. La puerta tolera un empalme de dos tramos literales porque lo que se publica es siempre la frase real y el verificador la juzga. Tolerar no es autorizar: si `juez.citas_recompuestas` crece, el fallo está en el prompt y se corrige ahí; la puerta no se relaja y (B) no se quita.
- **Los solapamientos quedan fuera del paso 3**, y es a propósito: no pasan por ningún verificador (cabecera de `applyCascadeToCandidate`, `cascada-del-verificador.ts`: «Solo contradictions[] pasa por verifyFindings»), así que un solapamiento recompuesto se publicaría sin que nadie comprobase las frases reales.

**Severity tiers** (as of May 2026):
- `contradiction` — confirmed by both Haiku and Sonnet; shown in main discrepancies list
- `minor_inconsistency` — real difference but both statements can coexist; shown in separate section
- `none` — not a contradiction

**Detection taxonomy** (judge.ts, verify-claims.ts, double-check.ts):
- OMISIÓN SIGNIFICATIVA — incomplete list vs corpus
- DISTORSIÓN CONCEPTUAL / SUSTITUCIÓN — wrong technical term
- EXAGERACIÓN — absolute claim where corpus uses qualifiers
- DEGRADACIÓN — downgrades something the corpus marks as fundamental

**Double-check** (`lib/analysis/double-check.ts`): Sonnet verifies Haiku candidates in batches of 15, max 50 total. Exhaustive mode verifies all candidates in successive batches. `excludeFingerprints` skips already-dismissed contradictions from prior re-analyses.

### Credits & Billing

Every AI endpoint atomically deducts credits via Supabase RPC `consume_credits(p_org_id, p_amount)`. Never decrement credits directly — parallel requests can overdraw. Use `refundCredits()` for post-operation partial refunds (exhaustive analysis).

| Endpoint | Cost |
|---|---|
| `/api/ask` | 1 credit |
| `/api/analyze-v2` (regular) | 5 credits |
| `/api/analyze-v2` (exhaustive) | 30 credits upfront — partial refund may apply |
| `/api/analyze-style` | 2 credits |
| `/api/improve` | 1 credit |

**Exhaustive refund logic** (applied by worker after completion):
- Re-analysis (non-empty `excludeFingerprints`) with <2 confirmed contradictions → refund 20 cr (all plans, final cost 10)
- Business/Business+/Enterprise variable pricing: light (<10 contradictions) refund 10, medium (10-30) refund 5, heavy no refund

**Plans** (`lib/stripe.ts`): free (50 cr, 1 user), starter (400 cr, 3), pro (1500 cr, 5, Drive), business (4000 cr, 15, Drive+Analytics+VariablePricing), business_plus (10000 cr, unlimited). Use `getOrgFeatures(supabase, orgId)` from `lib/plan-features.ts` to gate Drive, analytics panel, and variable pricing — never hardcode plan names in feature checks.

Stripe webhooks update `organizations.subscription_id`, `canceled_at`, and `grace_period_ends_at` (90-day grace after cancellation). On grace period expiry, `purgeOrganization()` deletes all Supabase data, Pinecone vectors, and the Auth user.

### LLM Client (`lib/analysis/llm-client.ts`)

Wraps the Anthropic SDK with:
- **Retry**: 5 attempts, exponential backoff (2→5→10→15→20s) for 429/529/5xx
- **JSON repair**: sanitizes and reconstructs truncated LLM responses
- **Prompt caching**: supports `cacheSystem` flag for ephemeral cache on system prompts
- **Usage tracking**: returns token counts including cache hits

### Standard API Route Pattern

```typescript
const { data: { user } } = await supabase.auth.getUser(token);
const org = await resolveOrg(supabase, user.id);           // auth + org resolution
const rateCheck = await checkRateLimit(supabase, userId, endpoint);
if (!rateCheck.allowed) return 429;
const creditResult = await consumeCredits(supabase, orgId, endpoint);
if (!creditResult.success) return 402;
// ... do work ...
await logUsage(supabase, { userId, orgId, endpoint, model, inputTokens, ... });
```

### Pinecone Namespace Isolation

All vector queries are scoped to the org's namespace:
```typescript
const ns = getIndex().namespace(orgId);
await ns.query({ vector, topK: 15, includeMetadata: true });
```

### Persistence (`lib/persist-analysis.ts`)

Every completed analysis and chat query is persisted to Supabase for analytics:
- `saveAnalysisResult()` — called from `/api/analyze-v2` and `/api/analyze-style`
- `saveChatQuery()` — called fire-and-forget from `/api/ask` with full sources (including `chunks[]` and `totalChunks`)

Run `supabase-analysis-persistence.sql` to create `analysis_results` and `chat_queries` tables.

### Usage Analytics (`app/settings/usage/`)

Admin-only page at `/settings/usage` with two tabs:
- **Calidad documental** — analysis history, document ranking, recommendation distribution
- **Uso del chat** — query history, top/never-used documents, corpus coverage per document

Coverage: `chat_queries.documents_used` stores `chunks: number[]` and `totalChunks` per source. The analytics route aggregates these across all queries in the period to compute what % of each document's chunks have actually been retrieved.

### Key Files

| File | Purpose |
|---|---|
| `lib/org.ts` | `resolveOrg()` — user → org + role |
| `lib/rag.ts` | Core RAG engine + query rewriting + chunk coverage tracking |
| `lib/credits.ts` | `consumeCredits()`, `refundCredits()`, `CREDIT_COSTS` |
| `lib/chunking.ts` | Text extraction + chunking |
| `lib/embeddings.ts` | Pinecone Inference API with rate limiting |
| `lib/stripe.ts` | Stripe client, `PLAN_CONFIG`, `PLAN_FEATURES`, price IDs |
| `lib/plan-features.ts` | `getOrgFeatures()` — feature gates by plan |
| `lib/upload-lock.ts` | `checkUploadLock()` — concurrent upload semaphore |
| `lib/persist-analysis.ts` | Save analysis results and chat queries to Supabase |
| `lib/drive/registry.ts` | Drive provider registry (`getProvider()`) |
| `lib/drive/google.ts` | Google Drive implementation |
| `lib/drive/onedrive.ts` | OneDrive implementation (implemented, UI disabled) |
| `lib/analysis/pipeline.ts` | Multi-step document analysis orchestration |
| `lib/analysis/llm-client.ts` | Robust Claude API wrapper |
| `app/api/ingest/route.ts` | File upload + indexing |
| `app/api/ask/route.ts` | Chat endpoint |
| `app/api/analyze-v2/route.ts` | Document quality analysis (quick + creates exhaustive job) |
| `app/api/analysis-jobs/[id]/route.ts` | Exhaustive job status polling |
| `app/api/usage/analytics/route.ts` | Usage analytics for admins |
| `app/api/billing/` | Stripe: webhook + checkout + portal + buy-credits |
| `app/api/drive/` | Drive OAuth + sync + disconnect |
| `worker/src/index.ts` | Railway worker for exhaustive analysis jobs |
| `supabase-setup.sql` | Core DB schema + RLS policies |
| `supabase-analysis-persistence.sql` | analytics tables: analysis_results, chat_queries |

### Gotchas

- Older documents may lack `full_text` in Supabase — fallback to reconstructing from chunks.
- Pinecone free tier rate-limits at 250K tokens/min; `lib/embeddings.ts` auto-waits 60s on 429.
- RLS policies enforce `org_id` on all tables; use the service role client server-side.
- `chat_queries.documents_used` records made before commit `b71dd5e` (May 2026) lack `chunks`/`totalChunks` — coverage section only shows for queries made after that deploy.
- Duplicity resolution in `ImprovementModal` is intentionally local (no API call, no credit cost) — `handleSolveOne`/`handleSolveGroup` generate the replacement proposal by finding the surrounding paragraph with `findParagraphContaining()`.
- Exhaustive analysis credit refund is applied by the Railway worker after completion — if the worker fails, credits are not automatically refunded.
- Always gate Drive and analytics panel features via `getOrgFeatures()`, never hardcode plan names. A free-plan org must not reach `/settings/usage` or see Drive options.
- Upload lock (HTTP 423) blocks `/api/analyze-v2` too, not just `/api/ingest`. Check `checkUploadLock()` before any document operation.

## Reglas de trabajo con el usuario

### Perfil del usuario
El dueño del proyecto NO es programador. Vercel deploya automáticamente al hacer push.

### Quién sube qué
- **Claude Code hace los commits en local.**
  ⚠️ **EL PUSH NO LO HACE NUNCA POR SU CUENTA: sólo cuando el DIRECTOR escribe
  la frase literal «git push origin main».** Un push a `main` despliega a
  producción en Vercel.
  El 01/12/2026 se probó un hook para forzarlo y **SE RETIRÓ el mismo día** —la
  fricción costaba más que el riesgo—; la barrera es esta regla escrita, no un
  hook. **No volver a proponerlo.**
- NO hay que dar ficheros completos ni fragmentos para que el usuario los pegue a mano en GitHub: el repositorio está delante y se sube desde aquí. La regla antigua —«el usuario sube los archivos a mano copiando y pegando»— es anterior a tener el repo local y ya NO aplica.
- **El SQL lo ejecuta el usuario en Supabase, y ANTES del push.** Es lo único que no pasa por Claude. Si un commit depende de un cambio de esquema, se le entrega el SQL al usuario y se espera a que confirme que lo ha ejecutado antes de subir el código que lo necesita.
- **Toda salida —de una consulta, de un botón, de una build— va A CODE PRIMERO, y después al arquitecto.** Si el director sólo puede pegarla una vez, la pega a Code: Code puede comprobarla contra lo guardado y el arquitecto no. (Arquitecto, 04/11/2026, tras la tercera vez en una noche: la salida del ensayo del paso 3 de F-130 y la de `SQL_34_11` le llegaron al arquitecto y no a Code, y el archivo se quedó con su lectura sin comprobar.)
- **El fichero `supabase-*.sql` del repo nace diciendo PENDIENTE DE EJECUTAR**, y solo pasa a EJECUTADO cuando el usuario lo confirma. Un documento no puede afirmar un hecho antes de que ocurra, ni aunque sea seguro que va a ocurrir en cinco minutos: si el usuario decide no ejecutarlo, el fichero se queda mintiendo en el repositorio. Es la misma clase de fallo que B.113 (el protocolo decía tener 403 líneas cuando tenía 466). La corrección va en el mismo commit que se pushea.

### Reglas obligatorias
- **TODO INDICATIVO SOBRE EL REPOSITORIO QUE LLEGUE EN UN ENCARGO SIN
  COMANDO-Y-LÍNEA ES UNA HIPÓTESIS A VERIFICAR, NO UNA INSTRUCCIÓN A EJECUTAR.**
  Y se verifica ANTES de actuar sobre ella, aunque resulte ser cierta — y se
  dice que se ha verificado.
  Es la mitad de recepción de la regla de F-106, y su otra mitad gobierna a quien
  escribe los encargos: **un arquitecto sin repositorio emite tres cosas —
  condicionales, invariantes y encargos de verificación—, nunca INDICATIVOS sobre
  el objeto.** La frase-prueba, línea a línea: *¿sería verdadera esta afirmación
  aunque el repositorio fuera distinto de como lo imagino?* Si sí, es
  arquitectura. Si no, es una observación del código, y quien no observa no
  indica.
  ⚠️ **ESTO NO ES CORTESÍA NI DESCONFIANZA: ES LO ÚNICO QUE IMPIDE QUE UNA
  DESCRIPCIÓN VUELVA CONVERTIDA EN HECHO.** La cadena tiene TRES intermediarios sin
  repositorio —el arquitecto, Fable y el director—. Los dos primeros fabrican por
  la misma vía: cogen la descripción que sale de una lectura y la devuelven en
  indicativo, con más autoridad de la que salió. El director, por otra: **la
  memoria dicha de pasada** (ver el corolario del 06/11, abajo).
  Los casos, y son de las dos direcciones. **Del arquitecto**, cuatro seguidos:
  «pushea 783c5ea2» sobre un commit que ya estaba en `origin`; «tu control
  positivo es unidireccional» sobre una aserción que es un bicondicional con las
  dos mitades ejercidas; «el modo Mejora se entrega con aviso de cuarentena en el
  producto» cuando la cuarentena es documental y no existe en `app/`,
  `components/`, `lib/` ni `messages/`; y un `fichero:línea` copiado de una
  lectura anterior sin atribuir —`:88` por `:96`— que volvió pareciendo una
  segunda fuente cuando solo era un eco. **De Fable**, siete veces contadas en
  `claude/consultas-fable/INDICE.md`, la última en la misma respuesta que enunció
  esta regla: dio por instalado un centinela que su propia consulta anterior solo
  había PROPUESTO, «con sus tests» incluido, y de esa premisa colgaba una
  recomendación de coste.
  ⚠️ **Y EL COROLARIO QUE CIERRA EL BUCLE, de F-106**: una propuesta archivada se
  lee como hecho consumado en cuanto pasan unos días, y el archivo —que existe
  para conservar lo que se dijo— es justo lo que le presta la autoridad. **La
  sospecha vale igual cuando lo que se da por existente lo propuso esta misma
  casa.** Promovida el 09/09/2026.
  ⚠️ **Y SU COROLARIO DE LA MEMORIA (06/11/2026): LO QUE ALGUIEN RECUERDA DEL
  ESTADO DEL CÓDIGO NO ES EL ESTADO DEL CÓDIGO. ANTES DE QUE ENTRE EN UNA
  ESPECIFICACIÓN O EN UN ENCARGO, SE ABRE EL REPOSITORIO.** Una referencia que
  Code no puede abrir no es una fuente, y un comentario tampoco lo es.
  El caso que la paga: el director le dijo a Fable «creo que ya está montada»
  hablando de la pasada 2, y la adenda de Fable del 04/11 la describió en
  presente («el código arma parejas», «las tiradas se repiten»), cuando no
  existía en `lib/`, `app/` ni `worker/`. El director, con sus palabras: «Se lo
  dije, pero era porque yo pensaba que estaba montada. Me confundí.» El fallo
  tiene dos mitades. A Fable le tocaba marcarlo como no verificado; a nosotros,
  no decirlo sin comprobarlo. **Las dos son el mismo fallo de procedencia**
  (F-130, defecto 8; `claude/Predicciones_34_Conflicto_Normativo.md`).
- **TODO PARÁMETRO, UMBRAL, TOPE O CORTE LLEVA SU CASO DECISIVO: UN CASO DONDE
  CAMBIARLO CAMBIARÍA EL RESULTADO. UN PARÁMETRO SIN CASO DECISIVO NO ESTÁ
  PROBADO: ESTÁ DECORANDO.**
  Es la regla del control positivo aplicada a las constantes: un número que
  ninguna prueba puede mover no está verificado — está acompañado.
  **LA DISCIPLINA QUE LA EJECUTA, y sin ella la regla es un deseo**: se MUTA cada
  constante del pipeline —subirla, bajarla, anularla— y se corre la suite. **La
  que no rompe ni un test entra en la LISTA DE LATENTES con su ficha**, y la
  ficha dice qué población haría falta para que ese número decidiera algo.
  ⚠️ **Y LA LISTA SE CONSTRUYE POR CAPACIDAD, NO POR NOMBRE**: no se enumeran las
  constantes que uno recuerda, se recorre **cada punto donde el código reduce,
  filtra, ordena o trunca**, y a cada uno se le hacen tres preguntas —
  **(a)** qué población lo activa; **(b)** puede el corpus producirla; **(c)**
  existe un caso decisivo. **Las filas con «no» en (c) son los latentes.** Y una
  fila con «no» en (b) hoy es un latente con fecha de caducidad, no un problema
  resuelto: el corpus crece.
  ⚠️ **LOS CASOS QUE LA PAGARON, y son de la misma semana:**
  · **el umbral 0,50** llevaba un comentario que decía «calibrado» y ninguna
    medición lo respaldaba — **el parámetro no descartaba nada y ninguna prueba
    lo notaba**. Un número inerte con una nota que lo hacía parecer decidido
    (B.248). **RETIRADO el 23/09/2026 con el 0,45 del exhaustivo**; el suelo
    medido del corpus es **0,696141422** (n=424.040) y no hay un solo fragmento
    por debajo de 0,50. Su acta, con los siete apartados, en
    `claude/Estado_Del_MVP.md` §5.84.
    ⚠️ **Y OJO CON LA CIFRA QUE SE CITABA AQUÍ**: este bullet decía «ningún par
    del corpus baja de 0,79», y **el 0,79 era el MÁXIMO POR DOCUMENTO, no el
    score de cada fragmento** — que es el operando que el umbral juzgaba. La
    confusión duró del 16 al 21/09 y la corrigió F-113. Es el mismo error que la
    regla persigue: **una cifra medida sobre un operando y citada sobre otro.**
  · **el tope de 6 del rerank**: se dio por inerte —«este corpus nunca pasa de 2
    candidatos»— y el historial persistido enseñó **cinco pasadas con 9 y 10**.
    La afirmación de inocuidad era un universal sostenido por las pasadas que
    alguien había anotado a mano (B.249).
  · **`rerankConfidence`**: escrito en dos sitios, declarado en el tipo y **sin
    un solo lector**. El corte que podría usarlo ordena por el orden en que el
    modelo escupió los candidatos (B.244).
  ⚠️ Y el corolario que la conecta con la regla del cero: **«esta constante nunca
  se ha activado» es una afirmación sobre una POBLACIÓN, y las poblaciones se
  cuentan donde están persistidas — no donde alguien las anotó.** Promovida el
  16/09/2026.
- **CADA PARTICIPANTE DE ESTE CIRCUITO VE UNA COSA DISTINTA, Y NINGUNO LAS VE
  TODAS. ANTES DE ACEPTAR UNA AFIRMACIÓN, LA PREGUNTA NO ES SI SUENA RAZONABLE:
  ES SI QUIEN LA HACE PODÍA SABERLA.**
  El reparto, hoy y por escrito:
  · **Claude** tiene el REPOSITORIO —código, historia, fichas— y **no tiene el
    contenido de los documentos del cliente**. Puede afirmar qué hace una línea
    y qué se midió; no puede afirmar de qué habla un `.xlsx` del OneDrive del
    director.
  · **El arquitecto** tiene la CONVERSACIÓN y el criterio. No tiene repositorio
    ni documentos. Emite condicionales, invariantes y encargos de verificación
    —nunca indicativos sobre el objeto— y es quien decide qué se mide.
  · **El director** tiene los DOCUMENTOS y el producto delante. Es el único que
    puede abrir dos ficheros y decir «éstos no tienen nada que ver», y el único
    que ejecuta SQL y pulsa botones.
  · **Un chat externo** puede tener los documentos y **no tiene nada de estos
    días**: ni las mediciones, ni las correcciones, ni qué premisa se cayó ayer.
  ⚠️ **EL CASO, Y COSTÓ MEDIA MAÑANA**: un chat externo con el corpus en disco
  afirmó que `RRHH-01` remitía a doce documentos. Era información que esta casa
  no tenía y que sonaba valiosa — y `RRHH-01` **no existe en el corpus del
  director**. La hipótesis no era falsa: era **inaccesible**, y se trabajó sobre
  ella porque nadie escribió primero quién podía saber qué. La misma fuente dio
  el tope del exhaustivo como 10 cuando son 3, que era la señal.
  **LA FORMA OPERATIVA**: toda afirmación que entre en el circuito se etiqueta
  con su fuente y con lo que esa fuente puede ver. Si la afirmación cae fuera de
  lo que su fuente puede ver, no es un dato: es un encargo de verificación
  dirigido a quien SÍ puede verlo. Y se dirige al que puede, no al que contesta
  antes.
  ⚠️ Y SU COROLARIO BARATO, que es el que se olvida: **cuando la pregunta la puede
  cerrar el director abriendo dos ficheros, se le pregunta a él antes de escribir
  código o gastar un crédito.** Enumerar quién puede saber qué no es cortesía: es
  el camino más corto. Promovida el 16/09/2026.
- Archivos completos siempre, no diffs ni fragmentos, salvo archivos largos con cambios mínimos e inequívocos.
- Cambios pequeños con build verde entre medias. Nunca encadenar fixes sin verificar.
- Cuando falle la build, pedir log completo antes de diagnosticar.
- Datos antes que hipótesis.
- Antes de cualquier cambio grande, plan completo aprobado por el usuario.
- Ningún archivo debería superar 400 líneas. Si crece, dividir.
- TypeScript estricto, sin any salvo justificación.
- Toda integración externa pasa por función intermedia.
- **Un criterio se implementa UNA VEZ. Quien lo necesita PREGUNTA a quien lo
  decidió, no lo recalcula.** Si una etapa ya decidió algo —qué fila va con
  cuál, qué identidad tiene un hallazgo, qué columna es la clave— la siguiente
  le pregunta el resultado en vez de volver a derivarlo con sus propias reglas.
  Dos implementaciones del mismo criterio no se mantienen sincronizadas: se
  separan, y el día que se separan nadie se entera porque las dos siguen
  pareciendo correctas por su cuenta.
  Casos del proyecto: el `groupId` es OPACO y no derivado del contenido, para
  que no exista una segunda identidad paralela a la huella (F-88 P3); y R2
  comprueba si dos filas son la misma fila PREGUNTANDO al emparejamiento en vez
  de recomparar la clave (F-89 P2), lo que además cubre gratis el caso de una
  fila sin pareja ninguna.
- **Un comentario que justifica un ORDEN cita el INVARIANTE del que depende.**
  Si una etapa va antes que otra por una razón, la razón se escribe nombrando
  la pieza concreta de la que depende —un contador, un campo, una garantía— para
  que el día que esa pieza muera, un `grep` la encuentre.
  El caso: la supresión del juez se puso antes de R2 porque «decidirlo primero
  contaría un `confirmado.por_estructura` que nadie va a ver». Era verdad al
  escribirlo. El punto 4 del frente 1 retiró ese contador, y la única aparición
  de esa cadena en `pipeline.ts` pasó a ser **el comentario que la invocaba** —
  un orden sostenido por un invariante muerto, y nadie se enteró hasta que hizo
  falta reordenar. Regla promovida en F-93.
- **UNA IDENTIDAD POR ESPECIE, CALCULADA EN UN SITIO.** Y nunca se añade la
  nueva sin retirar la vieja — es la única forma de que no queden dos. Si dos
  caminos pueden identificar el mismo hallazgo, se comportarán distinto según
  por dónde entre, y el día que se separen nadie se entera.
  El caso: al llevar los descartes a las tablas había ya una huella de PROSA
  calculada sobre el texto renderizado de la fila, esperando en el endpoint.
  Nadie la diseñó, y por eso nadie declaró que era frágil — incluía todas las
  columnas y el índice de fila, así que reordenar un Excel habría borrado todos
  los descartes de golpe. Se estrenó la huella tabular y se retiró aquélla, que
  es la parte que no se salta: añadir la nueva sin quitar la vieja deja dos.
  Promovida en F-94 P1.
- **LECTURA DUAL CON CADUCIDAD, desde el primer cliente real.** Ningún cambio de
  identidad entra sin camino de reconocimiento doble ACOTADO: se lee la vieja y
  la nueva durante una ventana CON FECHA, y se escribe solo la nueva. No son dos
  identidades vivas: es una migración con reloj.
  ⚠️ HOY NO HACE FALTA, Y EL 01/09 CASI LA APLICAMOS DE MÁS: F-94 planificó un
  corte con fecha para migrar la identidad vieja de los descartes tabulares, y
  al implementarlo resultó que NO HABÍA IDENTIDAD VIEJA — el botón nunca se
  pintó, así que no hay un solo descarte guardado. Se retiró por inexistente.
  Lo que hizo que saliera gratis fue haber suprimido las acciones en F-88 P2 en
  vez de dejarlas funcionando a medias: la deuda que no se contrae no se migra.
  Es la última vez que sale gratis. Promovida en F-94 P1.
- **DATOS DEL CLIENTE: se persisten donde se MUESTRAN, y se envían a un modelo
  solo donde DECIDEN. Ninguna copia sin lector.**
  Es la regla que separa dos casos que parecían el mismo: cincuenta filas ajenas
  en el jsonb son EL RESULTADO —el usuario las ve, y sin ellas el análisis no
  sería consultable después—; las mismas filas volcadas en la descripción de un
  solapamiento que nadie pinta eran una FUGA, ~2.200 caracteres a tres prompts.
  Promovida en F-94 P3.
- **ENUMERAR POR CAPACIDAD, NO POR NOMBRE. TODO HALLAZGO DE LA FORMA «LOS N
  SITIOS QUE HACEN X» LLEVA EN SU FICHA EL COMANDO DE CENSO QUE DEFINE LA
  PERTENENCIA, Y CERRARLO EXIGE RE-EJECUTARLO Y QUE DÉ CERO PENDIENTES.**
  El censo no se hace buscando **cómo se llama** X: se hace buscando **qué hace
  falta tener** para hacer X. Un censo de memoria muere con la sesión que lo
  hizo; uno con comando lo puede repetir cualquiera, incluido el que venga
  dentro de seis meses a comprobar si el cierre sigue siendo verdad.
  ⚠️ **LA POBLACIÓN SON CINCO CASOS DE UNA SOLA SEMANA, y los cinco son la misma
  operación fallando: contar los miembros de una clase usando la MEMORIA o el
  NOMBRE como criterio de pertenencia.**
    · **«eran tres endpoints» y eran CUATRO** (B.220). El enumerador buscó
      `storagePath`; la pertenencia real era «acepta ruta del cliente y descarga
      con clave de servicio». El cuarto llama al suyo `originalStoragePath`, y
      además BORRA. El hallazgo se cerró en falso.
    · **«tres emisores» y eran CINCO** — el mismo commit, el mismo día.
    · **el criterio del corpus en DOS sitios**, `CORPUS_ACTIVO` y
      `esElegibleParaCorpus`, **cada uno con un comentario jurando ser el otro**.
      Nadie los contó porque nadie enumeró «quién decide si algo es del corpus».
    · **una recuperación de estructura muerta desde que se escribió**: leía la
      fila 80 líneas después de borrarla. Nadie enumeró quién leía tras el
      borrado.
    · **el tope de contexto sin vigilante**: una edición mecánica borró su
      acumulador, el compilador calló y 961 pruebas pasaron enteras. Ninguna
      lista decía «este valor tiene test».
  ⚠️ Y LA SEGUNDA MITAD, que es la que dura: **el grep caza lo que existe hoy y
  no impide el siguiente**. La cura permanente es la de siempre en esta casa
  —hacer el estado ilegal irrepresentable— aplicada a capacidades: envolver el
  acceso peligroso en un módulo cuya firma EXIJA la pertenencia comprobada, y
  vigilar los imports con un test de arquitectura. Promovida el 14/09/2026
  (F-107 P1).
- **LOS JUICIOS DE INOCUIDAD, EQUIVALENCIA O AUSENCIA DE EFECTO SON UNIVERSALES
  SOBRE CONSUMIDORES, Y SE EMITEN SÓLO COMO ENCARGO DE CENSO — NUNCA COMO
  PREMISA DE UNA ORDEN.** «Es benigno», «da igual el orden», «nadie lo consume»,
  «son lo mismo»: ninguna de esas es una afirmación sobre la cosa. Todas son
  afirmaciones sobre **el conjunto completo de sus lectores**.
  ⚠️ **Y LA ASIMETRÍA ES LO QUE LAS HACE MÁS CARAS QUE UN INDICATIVO NORMAL:**
  para afirmar «el fichero está en la línea 96» basta **una** lectura; para
  afirmar «esto es inocuo» hacen falta **todas**. Es el enunciado con la carga de
  prueba más alta emitido, casi siempre, con la evidencia más baja: cero.
  **LA TERCERA CLÁUSULA DE LA REGLA DEL INDICATIVO**, y ésta gobierna a quien
  escribe los encargos: la hipótesis de inocuidad se puede aportar como
  PREDICCIÓN ESCRITA —falsable, y contada si falla, como toda predicción de esta
  casa— pero jamás como premisa de una orden. La forma legítima es el encargo:
  «enumera quién lee o consume X, con su comando de pertenencia, y con la lista
  delante se juzga».
  ⚠️ **LA POBLACIÓN ES DEL 14/09/2026 Y ES DE ESTA CASA**: el arquitecto afirmó
  que los vectores huérfanos eran «el residuo benigno, que ya tiene herramienta
  que los caza» **y ordenó invertir el orden de un borrado sobre esa premisa**.
  Medido el consumidor, la premisa era falsa: `rag.ts:336-370` reconstruye el
  documento desde los trozos cuando no hay `full_text`, así que el «residuo
  benigno» era **el chat sirviendo un documento recién borrado, citándolo por su
  nombre y sin caducidad**. Invertir habría cambiado un fallo visible por uno que
  sirve contenido borrado. **La orden no se ejecutó: murió en el censo, antes del
  commit** — que es como debe morir un «benigno» falso.
  Es el mismo animal que la regla de arriba: **«benigno» es una enumeración de
  consumidores hecha de memoria**, y la cura es la misma —el comando de censo—
  aplicada a juicios en vez de a hallazgos. Promovida el 14/09/2026 (F-107 P2).
- **UNA EXPLORACIÓN QUE VERIFICA EL PRODUCTOR NO HA VERIFICADO LA
  FUNCIONALIDAD.** El grifo y la tubería: que algo se calcule, se guarde y viaje
  no dice NADA sobre si alguien lo consume. Antes de afirmar que una
  funcionalidad existe —o que no existe— se abre el CONSUMIDOR: quién llama a
  esa función, qué componente pinta ese campo.
  Los dos casos, el mismo día y los dos nuestros: dijimos que descartar una fila
  de tabla «ya funciona hoy» tras leer el endpoint, y `mostrarAccionesDeFila`
  nunca pintó el botón; y dijimos que las variantes de escritura «no las pinta
  nadie» tras leer el cálculo y los contadores, y se pintaban desde el mismo
  commit que supuestamente las retiró.
  ⚠️ LO QUE LO HACE ACCIONABLE, y es lo que distingue este patrón del anterior:
  **las dos veces la pieza EXISTÍA**. El patrón de los seis casos de «lo que
  Fable da por existente» era que el modelo daba por hecha una pieza que no
  estaba; éste es el INVERSO y es NUESTRO — damos por inexistente algo que sí
  está, y proponemos construir lo construido. Se caza igual y solo así: abriendo
  el consumidor antes de escribir la premisa. Promovida el 01/09/2026 (F-94).
  ⚠️ **Y SU CARA SIMÉTRICA, la del archivo: LEER ALGO POR PRIMERA VEZ NO LO
  CONVIERTE EN UN HALLAZGO NUEVO; ANTES DE LLAMARLO NUEVO, HAY QUE BUSCARLO EN EL
  ARCHIVO.** Aquí la pieza que existía y se daba por nueva no es código: es lo
  que ya se sabía. El caso, del 09/11/2026: al leer el prompt real del ensayo
  de `d2`, el arquitecto presentó como «ésta no la teníamos» la frase «El
  Coordinador de Calidad no sustituye al Director Clínico…», y era **A**, la
  `FRASE_A` del guion, la que da nombre al caso y define «a caballo». Su efecto
  ya se había medido el 30/10 (F-130:675). En el mismo mensaje dio por
  «confirmados de la salida y no del archivo» los dos punteros a §2.1 y §3.1,
  y los dos estaban archivados. **Es un patrón, no un despiste**: el día
  anterior había pasado lo mismo con el 186, con una cita de Fable y con el
  «nueve de las diez». Promovida por el arquitecto el 10/11/2026.
  ⚠️ **Y SU FORMA MÁS CARA, del 14/09/2026: DECIR QUE UN RESIDUO ES BENIGNO ES
  UNA AFIRMACIÓN SOBRE SU CONSUMIDOR, NO SOBRE EL RESIDUO.** «Benigno» no es una
  propiedad de lo que queda tirado: es una propiedad de quién lo lee. Sin abrir
  al lector no se puede saber, y la palabra suena tan razonable que nadie la
  pide comprobar.
  El caso: se dictaminó que los vectores huérfanos eran el residuo benigno de un
  borrado a medias «porque ya hay herramienta que los caza», y de ahí salió una
  propuesta de INVERTIR el orden del borrado para producirlos a propósito. La
  herramienta existe, sí — y es una página de administración que alguien tiene
  que abrir y pulsar. Mientras tanto el lector de verdad es el chat, que los
  recupera, no encuentra `full_text` porque la fila ya no está, **reconstruye el
  documento desde los trozos huérfanos** (`rag.ts:336-370`) y lo cita por su
  nombre. El «residuo benigno» era el producto sirviendo un documento borrado.
  ⚠️ Lo que lo hace regla y no anécdota: la propuesta estaba APROBADA y a punto
  de escribirse, y lo único que la paró fue la predicción escrita antes —que
  obligó a mirar qué pasaba con los huérfanos—. **Una premisa de inacción sobre
  daño ajeno («eso ya está cubierto») paga la misma evidencia que una de
  acción.**
- **UN TIPO QUE NO PUEDE EXPRESAR EL FALLO OBLIGA A INVENTARSE UN VALOR QUE LO
  SIGNIFIQUE, Y ESE VALOR YA SIGNIFICA OTRA COSA.** Si una función puede fallar,
  el fallo va EN EL TIPO DE RETORNO. Lo que no cabe en la firma lo acaba
  representando el vecino: la lista vacía, el cero, la cadena vacía, el `null`
  — valores que ya tenían dueño, y que aguas abajo se leen como lo que
  significaban antes.
  El caso: `DriveProvider.listFiles(): Promise<DriveFile[]>` no tenía sitio para
  «falló», así que las dos implementaciones devolvían la lista vacía ante un
  error. Doce líneas más abajo, lista vacía significa «el usuario vació la
  carpeta» — o sea BORRAR EL CORPUS. Un 500 de un segundo bastaba (B.138).
  Y la firma no solo escondía el fallo: lo habría hecho repetir. Con ella, el
  siguiente proveedor no tenía forma de enterarse de que había un caso que
  atender. Promovida el 01/09/2026.
- **ANTES DE METER ESPERAS EN UN SITIO, PREGUNTAR: ¿CUÁNTO TIEMPO TENGO AQUÍ, Y
  CUÁNTO CONSUME LO QUE VOY A METER?** Un arreglo puede empeorar lo que arregla
  si no cabe en el presupuesto de tiempo del sitio donde va.
  El caso: copiar los seis reintentos de la indexación —61 s solo en esperas— a
  `/api/ask`, que tiene `maxDuration: 30` en `vercel.json`. Habría convertido un
  error limpio en un TIMEOUT DE PLATAFORMA: sin `catch`, sin registro de uso,
  sin mensaje al usuario y con el crédito ya cobrado.
  El presupuesto se mira en `vercel.json` (o en el worker, que no lo tiene) y se
  cuenta ENTERO: en esos mismos 30 s corre también la llamada al modelo con su
  propio retry. De ahí que los reintentos de embeddings sean DOS presupuestos
  con nombre y no uno. Promovida el 01/09/2026.
- **TODA OPERACIÓN DESTRUCTIVA CUYA CONDICIÓN DE DISPARO DEPENDA DE UNA
  RESPUESTA AJENA VERIFICA QUE LA RESPUESTA ES VÁLIDA ANTES DE ACTUAR.** La
  ausencia de datos POR FALLO no es ausencia de datos: un listado que no llegó no
  significa «no hay nada», y leerlo así convierte un error de red en un borrado.
  Y SU HERMANA PERMISIVA: una guarda cuya condición dependa de una respuesta
  ajena **falla CERRADA por defecto**; si falla abierta, se declara y se cuenta.
  Los dos casos, y son la misma forma con el signo cambiado: el listado de Drive
  devolvía lista vacía ante un fallo y se borraba el corpus entero (B.138); el
  veto por hash devuelve «no es duplicado» ante un fallo y el duplicado entra
  (B.149). Promovida en F-95 P3.
  ⚠️ Y EL PELIGRO NO ES LA RESPUESTA VACÍA, ES LA INCOMPLETA: un fallo de
  subcarpeta o de página devuelve contenido AL QUE LE FALTAN COSAS, y una guarda
  de «si viene vacío, aborta» no lo caza.
- **CADA LÍMITE DECLARADO LLEVA SU CONTADOR.** Lo escrito documenta que lo
  sabíamos; el contador es lo que avisa el día que ocurra. «Declarado» tiene tres
  grados —ESCRITO, CONTADO, EJERCIDO— y el segundo es exigible a todos sin
  excepción: un declarado sin contador es callar con permiso. El tercero es
  obligatorio para lo que guarde una operación destructiva o un camino de
  pérdida, y desde B.126 «no se puede provocar sin romper producción» ya no vale
  como excusa. Promovida en F-95 P5.
- **NINGÚN ENDPOINT ACEPTA COMO ENTRADA UN OBJETO DEL QUE SE DERIVEN COLUMNAS DE
  NEGOCIO.** Se aceptan referencias e identificadores; el servidor reconstruye.
  El caso: un endpoint de «reintentar el guardado» tendría que aceptar el objeto
  de análisis del cliente, y de él se derivan siete columnas —contradicciones,
  duplicados, solapamientos, estilo, recomendación—. Cualquiera con sesión
  escribiría filas fabricadas que alimentan la analítica, la bandeja y **los
  contadores con los que este proyecto se mide a sí mismo**. Contaminar el
  instrumento de medida es el coste inaceptable, no el abuso hipotético.
  Promovida en F-95 P1.
- **UN DATO QUE GOBIERNA CUOTA SE TRATA COMO CUOTA, NO COMO ANALÍTICA.**
  `usage_logs` parece un registro de uso y es lo que el limitador cuenta para
  saber cuántas llamadas lleva hoy un usuario: cada fila perdida es una llamada
  regalada, y regalada justo cuando la base va peor. Antes de tocar una tabla,
  mirar quién la LEE — no qué nombre tiene. Promovida en F-95 P2 (B.145).
- **EL DÍA QUE UN SELLO GANA LECTOR, DEJA DE SER UNA NOTA Y PASA A SER UN
  CONTRATO — Y EL CONTRATO SE ESCRIBE EN EL MISMO COMMIT QUE EL LECTOR.** No en
  el siguiente: en ése, porque entre uno y otro cabe que alguien suba el número
  por otro motivo y el lector empiece a mentir sin que nadie lo note.
  La forma del contrato es siempre la misma: **el sello se mueve si y solo si
  cambia aquello que sella**, y las dos mitades del «solo si» tienen coste. Si se
  mueve sin que cambie nada, marca como enfermo un parque sano y manda a reparar
  de balde; si cambia sin moverse, **el lector afirma que todo está bien**, que es
  el fallo grave — un lector que miente es peor que no tener lector.
  El caso: `EXTRACTOR_VERSION` llevaba meses escribiéndose en los cuatro puntos de
  indexación sin que nadie lo leyera. Al darle lector —la vista de estado de
  reparación— el contrato entró **en el mismo commit y en la línea donde alguien
  lo va a tocar**, no en un documento aparte. Promovida el 06/09/2026.
  ⚠️ **Y EL CASO QUE LA DEMUESTRA VALE MÁS QUE LA REGLA, porque no es hipotético:
  el sello EXISTÍA, era el mecanismo correcto, y no se usó cuando tocaba.**
  El 22/08 un cambio del troceado subió la versión de 1 a 2, como debía. **El
  24/08, `8c0675d3` volvió a cambiar lo que el troceador produce —los
  `table_summary` dejaron de subdividirse por longitud, y nació
  `column_order`— y la versión se quedó en 2.** Dos días.
  Resultado: **el `2` cubre hoy DOS comportamientos distintos.** Un documento
  indexado el 23 y otro el 25 llevan el mismo número y no se trocearon igual. Y
  nadie lo decidió: simplemente el commit no pasó por esa línea.
  **Lo que enseña no es «acuérdate de subir el número».** Es que un sello sin
  lector **no tiene a nadie que se queje** — durante quince días el número estuvo
  mal y el sistema siguió igual de callado, porque no había ningún consumidor al
  que le doliera. El día que el sello gana lector, el olvido pasa a ser visible;
  mientras no lo tiene, es gratis. Por eso el contrato va con el lector y no
  antes ni después.
- **UN CAMBIO QUE ALTERA LO QUE QUEDA GUARDADO NO ENTRA HASTA QUE EXISTA LA VÍA
  DE REPARACIÓN DE LO YA GUARDADO.** Cambiar sin ella no arregla: parte el parque
  en dos mitades y **crea una deuda que nadie puede saldar** — el que ya está
  guardado no se entera de que cambió la regla, y no hay gesto que se lo diga.
  El caso: el cortador de prosa se puede arreglar en una línea, y esa línea deja
  diez documentos del piloto —y todos los de cualquier cliente— troceados con la
  regla vieja, sin forma de repararlos ni de saber cuáles son. **La vía de
  reparación va PRIMERO, aunque sea la parte aburrida.** Promovida en F-104.
- **LO QUE SE GUARDA ARRASTRA SU FALLO; LO QUE SE CALCULA LO PIERDE AL
  RECALCULAR.** Ante dos fallos, **primero el que ensucia el almacén** — un fallo
  de cálculo desaparece en la siguiente ejecución; uno de escritura sigue ahí
  cuando el código ya está bien.
  Es lo que reordenó F-104: el troceado parecía un problema de análisis y era del
  ÍNDICE, porque `chunkSegments` —el que usa la indexación— comparte el cortador.
  Un análisis malo se repite; un chunk malo se queda. Promovida en F-104.
- **UNA FIRMA DE COMPORTAMIENTO NO ES UN NÚMERO DE VERSIÓN.** Lo que se sella es
  «qué produce esta versión», no «cuál es»: **si dos versiones producen lo mismo,
  distinguirlas es ruido**, y si una sola versión produce dos cosas distintas, el
  número miente aunque sea correcto.
  El corolario que lo hace útil: un sello así **se puede comprobar** —se vuelve a
  producir y se compara— mientras que un número solo se puede creer.
  Promovida en F-104.
- **LA PRIMERA PRUEBA DE UN CAMINO NO MEDIDO NO CONFIRMA: DESCUBRE.** Y su
  consecuencia de calendario, que es la parte accionable: **un plan de medición
  que no reserve tiempo para ARREGLAR lo que encuentre está mal presupuestado.**
  El caso: la pieza 1 del plan de F-103 destapó un fallo estructural con daño
  persistido **a las dos horas de empezar**, y el plan de dos semanas se había
  escrito sin esa casilla.
  ⚠️ Lo que separa congelar de descubrir es escribir el CRITERIO antes que los
  casos: con criterio, lo que el código hace hoy o cumple o no cumple; sin
  criterio, todo lo que hace es «lo correcto» por definición. Y es el argumento
  contra la excusa más cómoda de esta casa —«esto lleva años funcionando»—:
  llevaba años, y la primera vez que se le puso un criterio delante, falló.
  Promovida en F-104.
- **UN CERO ES UN RESULTADO VÁLIDO SOLO SI EL SISTEMA PUEDE DEMOSTRAR QUE
  BUSCÓ.** Todo contador cuyo cero se lea como confirmación va acompañado del
  DENOMINADOR: cuántos candidatos había, cuántos se evaluaron, cuántos se
  descartaron y por qué.
  LA FORMA OPERATIVA: un cero confirma si y solo si **(a)** el camino que lo
  produjo ha producido un NO-cero en las mismas condiciones —control positivo— o
  **(b)** la visión está declarada y es positiva. Sin (a) ni (b) se registra como
  NO VERIFICADO: ni bueno ni malo, pendiente.
  ⚠️ «Un cero sin control positivo es una pantalla apagada, no una medición.»
  El contraste que la enseña: el cero de huérfanos tenía control —se habían visto
  y limpiado huérfanos reales—; el cero de «esa pareja no tiene clave» no lo
  tenía, y **el mismo camino, ciego, habría dado el mismo cero.** Promovida en
  F-103 P2.
  ⚠️ **Y SU FORMA GENERAL: UNA OBSERVACIÓN NO ES PRUEBA SI LA HIPÓTESIS
  CONTRARIA HABRÍA DADO LA MISMA OBSERVACIÓN.** Sale del trabajo de Code del
  05/11/2026 al aplicársela a sus propias pruebas (el arquitecto la escribe
  así): al rehacer el guion de P-F130-23, una versión con el margen de la
  banda B cambiado de 2 a 3 pasaba todas las pruebas, porque ninguna tenía un
  caso que lo distinguiera; y la prueba de las cotas cruzadas de la banda A
  daba el mismo resultado con el diseño aprobado y con el rechazado. **Una
  prueba sólo acredita un diseño si el diseño equivocado la suspende**; se
  sustituyó por un caso que los separa, buscado con un guion. El contador a
  cero, abajo, es el caso particular.
  **Y SU CARA EN UNA SOLA RESPUESTA: UN ACIERTO POR EL CAMINO EQUIVOCADO NO ES
  UN ACIERTO DEL INSTRUMENTO, ES UNA COINCIDENCIA QUE SE REPETIRÁ CUANDO EL
  CAMINO CAMBIE.** Un veredicto correcto sacado de la línea equivocada es la
  misma observación que habría dado el instrumento roto. El caso, del 09/11:
  al buscar hacia atrás el defecto del lector aprobado, tres respuestas
  (condición 1, vez 11; X, pulsación 2, veces 12 y 17) salían bien porque el
  juez afirmaba el hallazgo en una línea que el lector no mira, y el lector
  tomaba como veredicto un «No he encontrado otros pares…» del final. Dos de
  los 22 positivos de X se alcanzaron así. Promovida por el arquitecto el
  09/11/2026.
  ⚠️ **SU FORMA PARA LAS REGLAS QUE DESCARTAN: UN CONTADOR A CERO SÓLO VALE SI
  ANTES SE HA DEMOSTRADO QUE EL CONTADOR SABE SUBIR.** El caso, del 05/11/2026:
  antes de informar de que la regla «a caballo» de `SQL_34_06` no descartaba
  ninguna cita de D del archivo, se le pasaron cuatro citas inventadas, copiadas
  literales del §2.4 de NOR-10 —una que abarca las dos frases sale dudosa, una
  de A sale A, una de D sale D, una corta no cuenta—. Sin eso, «0 descartadas»
  no distinguía una regla que no encuentra nada de una que no sabe descartar.
  Promovida por el arquitecto el 05/11/2026.
  ⚠️ **Y SU HERMANA: UNA SALIDA DE CONTROL NO VALE SI NO CONSTA QUÉ VERSIÓN LA
  ESCRIBIÓ.** Un fichero de salida que comparten la versión buena y las rotas
  no es un control: es lo que dejó el último que pasó por ahí. El caso, del
  06-09/11/2026: la prueba de control del instrumento de X reescribía
  `x2_control.txt` cada vez que corría, y la tanda de mutantes la corrió con
  cada versión rota. El último mutante, que contaba PARCIAL como «sale»,
  dejó escrito «0 indecidibles». La versión aprobada da 4, y sobre ese 0 se
  llegó a calcular un 97,36 % de potencia. Lo cazó Code antes de informar.
  **La cura tiene dos partes**: el guion de mutantes vuelve a correr el
  original al final, y cada salida empieza por las huellas de lo que la
  escribió. Promovida por el arquitecto el 09/11/2026.
  ⚠️ **Y NO ES SOLO EL CERO: es cualquier cifra que se lea como medida.** El caso,
  del 06/09 y a un día de promover la regla: una consulta titulada «cota inferior
  de documentos cortados por longitud» devolvió **5**, y lo que contaba eran
  documentos con VARIAS LÍNEAS SUELTAS — porque `chunkSegments` trocea por
  SEGMENTO y no por documento, así que «más de un trozo» no implica «hubo un
  reparto». Sin denominador y sin control, **un artefacto pasó por dato durante
  media hora y por delante de dos personas**; lo destapó que los cinco nombres
  fueran todos `.xlsx`, que es una forma de control positivo que llegó por suerte.
  **El nombre de la columna no es el criterio.** El criterio es el que se puede
  escribir en una frase y falsar con un caso — y si no se ha falsado nunca, la
  cifra no es una medición: es una etiqueta.
  ⚠️ **Y EL SEGUNDO CASO, del 06/09, enseña por dónde entran de verdad**: un «95 %
  de documentos irreparables» que **nadie midió** — se construyó cogiendo una cifra
  suelta de una conversación y convirtiéndola en porcentaje con un razonamiento que
  **ya había sido corregido dos mensajes antes**. Iba camino de una ficha, y de ahí
  a una consulta externa, con toda la pinta de un dato.
  Lo que enseña: **una cifra fabricada no nace de un error de cálculo — nace de
  reutilizar un número cuyo contexto ya no se sostiene.** Por eso la defensa no es
  revisar la aritmética: es **preguntar de qué medición sale**, y si la respuesta es
  «de algo que dijimos antes», no sale de ninguna.
  ⚠️ **Y SU FORMA PARA LOS TECHOS: UNA TASA MEDIDA SOBRE UNA MUESTRA NO FIJA UN
  TECHO PARA LA SIGUIENTE; LO FIJA SU INTERVALO. Un techo que sale de una
  estimación puntual hereda su incertidumbre, y la potencia se escribe como un
  rango, no como una cifra.** El caso, del 06-09/11/2026: el control del
  instrumento de X dio 4 indecidibles de 42, y sobre ese 4 se calculó un
  86,31 % de potencia como si fuera el techo de la tanda siguiente. La tanda
  dio 8 (Fisher p = 0,3502 contra 4: no se distinguen), y la potencia real fue
  del 55,45 %. El intervalo del 4, que nadie calculó, iba del 3,8 al 22,1 %, es
  decir, de 2 a 9 indecidibles. El adjetivo sin medir era «el techo es 4».
  Promovida por el arquitecto el 09/11/2026.
- **CUANDO LO MEDIDO SE MUEVE ENTRE DÍAS, LA PRECISIÓN SE COMPRA EN DÍAS Y NO EN
  RESPUESTAS POR DÍA. UNA TANDA DE 42 REPARTIDA EN CINCO DÍAS VALE MÁS QUE UNA
  DE 1.000 EN UNA TARDE, Y CUESTA MENOS.** Hasta el 10/11 se hacía al revés:
  se apretaba el n y se metía todo en una tarde.
  El caso, del 10/11/2026: la ruta `d` de F-130, sobre la misma pareja y con el
  mismo instrumento, dio 36, 22 y 27 de 42 en tres días. No son homogéneos
  (Fisher-Freeman-Halton, p = 0,0036), y la variación entre días sale en
  **τ ≈ 15,4 puntos**. Esta tabla da la semianchura al 95 % de la tasa media,
  1,96·√(τ²/k + p(1−p)/(k·n)), con k días de n respuestas:

  | días | 42 por día | 1.000 por día | infinitas por día |
  |---|---|---|---|
  | 1 | ±33,4 | ±30,4 | ±30,2 |
  | 5 | ±14,9 | ±13,6 | ±13,5 |
  | 10 | ±10,6 | ±9,6 | ±9,6 |
  | 20 | ±7,5 | ±6,8 | ±6,8 |

  Con un solo día, ningún n baja de ±30. τ sale de tres puntos, así que es un
  orden de magnitud y no una cifra. ⚠️ **Y τ puede llevar ruido del
  INSTRUMENTO dentro, no sólo variación entre días**: el lector de prosa tiene
  tres defectos conocidos de polaridad (el 10/11, «Hallazgo: sí» leído como
  «sí, se pueden cumplir»). Si falla más con unas redacciones que con otras, y
  la redacción cambia con el día, parte de la dispersión es nuestra y no del
  juez. La lección de «días, no respuestas» se sostiene igual.
- **TODA DIFERENCIA ENTRE EL MEDIDOR Y EL PRODUCTO TIENE QUE SER UNA DE DOS: UN
  CAMBIO CANDIDATO QUE QUIZÁ SE ADOPTE, O UN CONTROL DECLARADO DEL QUE SE CONOCE
  LA DIRECCIÓN DEL EFECTO. UNA DIFERENCIA QUE SÓLO ES COMODIDAD DE MEDICIÓN ES UN
  DEFECTO, Y PRODUCE RESPUESTAS QUE EL PRODUCTO NO PUEDE DAR.**
  El caso, del 11/11/2026: la pregunta cerrada de F-130 parte la respuesta en
  dos preguntas, con una sola respuesta para la 2, y el producto no: publica
  varios hallazgos por pareja. Con los documentos enteros, A, B y C ocuparon la
  pregunta 2 en 33 de 42 respuestas (21 como conflicto normativo y 12
  negándola por «ser de la 1»). En cambio, el 30-31/10 el producto publicó A, B
  y C 21 de 21 y además D 3 de 21. La distinción «misma cosa → contradicción» sí
  es del producto (`EXCEPCION_DE_LAS_REGLAS`, con su «ORDEN OBLIGATORIO»); lo
  que no es del producto es tener que elegir. Promovida por el director el
  11/11/2026; el caso, corregido por Code sobre el prompt del producto. El cálculo está archivado en
  `claude/Predicciones_34_Conflicto_Normativo.md`. Promovida por el arquitecto
  el 10/11/2026.
- **UNA REGLA DE CLASIFICACIÓN NO ESTÁ ESCRITA HASTA QUE TODOS LOS CASOS
  POSIBLES CAEN EN UNA CASILLA Y SÓLO EN UNA. Se comprueba ENUMERANDO el espacio
  de casos, no leyendo la regla.**
  El caso, del 05/11/2026: el arquitecto escribió la regla (ii) de P-F130-23
  con dos líneas que se contradecían entre sí y dos casos sin casilla, y **lo
  encontró Code al exigir exhaustividad antes de tocar el guion**. La versión
  cerrada clasifica cada pregunta en cinco valores y lleva una prueba con las
  25 combinaciones escritas a mano.
  ⚠️ **Y NO ES UN DESCUIDO DE UN DÍA: es el mismo defecto que el proyecto le
  está achacando a Fable en su especificación.** Lo cometen los dos lados, así
  que se busca siempre. Promovida por el arquitecto el 05/11/2026.
- **EL CRITERIO DE CIERRE NO ES LA AUSENCIA DE HALLAZGOS: ES LA COBERTURA DE LA
  BÚSQUEDA.** Se cierra cuando se ha buscado donde el usuario va a ir, no cuando
  se deja de encontrar. «No aparecen más» y «no hemos mirado donde están» se
  parecen mucho desde dentro.
  Corolario: a un camino sin medir no se le audita buscando fallos — **se le da
  tanda**. Promovida en F-103 P4.
- **LA CURVA DE GRAVEDAD NO DESCRIBE EL SISTEMA: DESCRIBE DÓNDE SE HA MIRADO.**
  Un hallazgo grave nuevo no significa que el sistema empeore — significa que se
  miró en un sitio nuevo. **La frontera del riesgo no está en el tiempo («cada
  semana mejores») sino en la COBERTURA** («cada camino medido, mejor; cada
  camino sin medir, incógnita»).
  ⚠️ Corrige el enunciado de F-100, que la presentaba como descendente-monótona,
  y lo corrige su propio autor. Promovida en F-103 P3.
- **LO QUE NO DEBE SER CANDIDATO NO SE EXCLUYE: NO SE INDEXA.** Una exclusión es
  un filtro que hay que ACERTAR CADA VEZ —en cada consulta, en cada camino nuevo,
  y el día que alguien añada uno sin saberlo—; la ausencia no se puede fallar.
  Antes de escribir una exclusión, la pregunta es por qué eso está en el conjunto.
  El caso: un documento se comparaba con su propia versión reemplazada, que
  seguía viva en el índice. La corrección no es excluirla —eso es parchear al
  portero cuando el error está en el PADRÓN— sino que no esté. Promovida en
  F-102 P1/P2.
- **UN CONTADOR CUENTA LO QUE CADA ELEMENTO DECLARA, NO DE DÓNDE VIENE.** Si se
  rellena por PROCEDENCIA —«esto viene del diff, luego es estructural»— deja de
  medir en cuanto la procedencia cambia, y lo hace en silencio: el emisor nuevo
  hereda el sello sin que nadie lo decida.
  El sello lo escribe QUIEN VERIFICA y viaja con el hallazgo; quien persiste
  AUDITA la procedencia, no la regala. Promovida en F-102 P3.
- **LA CIFRA QUE SE MIDE ES LA QUE SE GUARDA, NO LA QUE SE IMPRIME.** Un registro
  de ejecución describe el CAMINO; la base describe el RESULTADO. Las tandas se
  validan contra el dato persistido —contadores y filas—, jamás contra el log.
  ⚠️ Y su corolario para quien escriba logs: **todo registro por-unidad imprime
  además su AGREGADO, o no imprime cifras.** El caso: una línea por candidato que
  con un candidato ERA el total y con dos dejó de serlo — «un registro que era
  completo cuando se escribió deja de serlo cuando cambia lo que describe, y no
  avisa». Promovida en F-102.
  ⚠️ **Y SU FORMA PARA LO QUE SE VUELVE A LEER: LAS RESPUESTAS ARCHIVADAS SON
  DATOS, Y SE PUEDEN VOLVER A LEER CON UN INSTRUMENTO CONGELADO. EL RESULTADO DE
  UNA TANDA ES LO QUE DIJO SU INSTRUMENTO DECLARADO, Y ESO NO SE PUEDE VOLVER A
  DECLARAR.** El caso, del 10/11/2026: la ruta `d` dio 22 de 42 el 06/11 con
  el guion de entonces. Leída otra vez con `instrumento_x2`, la misma tanda da
  36, y el 09/11, con ese mismo instrumento, dio 22 (p = 0,0018). El 36 vale
  como dato de dispersión entre días por tres cosas:
  1. el instrumento es el mismo en los dos lados, así que la comparación está
     controlada por instrumento;
  2. ese instrumento se construyó para el 09/11, antes de que nadie
     recontara el 06/11, así que no se eligió después de ver el resultado;
  3. la afirmación («la tasa se mueve entre días») no necesita que ninguno de
     los dos números sea el resultado oficial de su tanda.

  **Lo que sigue prohibido:** citar «el juez encontró D 36 veces de 42 el
  06/11» como rendimiento del producto. No fue el dato declarado de aquella
  tanda y no lo será nunca. Promovida por el arquitecto el 10/11/2026.
- **TODO HASH QUE APAREZCA EN UN MENSAJE TIENE QUE VENIR DE UNA ORDEN EJECUTADA
  EN ESE MISMO TURNO.** Si no se ha leído de `git` en el turno en que se
  escribe, no se escribe: se nombran el fichero y el cambio, que es lo que de
  verdad identifica la cosa. Es un hábito, no buena intención.
  Los tres casos, de Code y de la misma semana: `e5939aab` por `92dba818`;
  `5b0f5d31` por `f8b49e72` (10/11); y `9b0e…` por `634dd260` (11/11). Los dos
  falsos que se pueden buscar no existen en el repositorio (`git cat-file`), y
  ninguno de los tres llegó a un fichero (`grep` sobre `claude/`, `CLAUDE.md`,
  `SQL_*.sql`, `app/` y `lib/`, 11/11): vivían sólo en el chat. **Pero el
  cuarto puede acabar en un fichero, y entonces el archivo miente.** Promovida
  por el arquitecto el 11/11/2026.
- **LAS CONSULTAS CORTAS A FABLE LLEVAN CINCO COSAS, Y TIENEN UN LÍMITE.** Las
  cinco, por este orden:
  1. **qué se midió**: producto o herramienta, la pareja, el n, el día, la
     regla de cuenta, y si lo verificó Code;
  2. **el texto literal**, cuando la pregunta es sobre un texto;
  3. **qué creemos y qué proponemos**;
  4. **qué decisión depende de su respuesta**, y si es antes de pulsar;
  5. **qué toca de lo suyo**, con su identificador (P-A3-4, F-122…).
  ⚠️ **EL LÍMITE: LO QUE CAMBIE UN UMBRAL, UNA DEFINICIÓN O LO QUE PROMETE EL
  PRODUCTO NO SE CIERRA CON UN SÍ RÁPIDO DE FABLE. LO DECIDE EL DIRECTOR.**
  El caso, del 12/11/2026: en la consulta rápida de las 11:20, Fable aceptó
  que la zona gris de la tanda de claridad contara como «no clara»; a las
  13:05 el director lo cambió y la dejó a su juicio. Era una definición de
  producto («qué se cierra»), y no le tocaba a un sí rápido. Promovida por el
  arquitecto el 12/11/2026.
- **UNA FILA AFIRMA LA EXISTENCIA DE AQUELLO DE LO QUE ES FILA, NO DE AQUELLO A
  LO QUE APUNTA.** Un análisis existe desde que ocurre — no desde que se decide
  qué hacer con su resultado. Su propietario es lo que ya existe cuando ocurre, y
  si eso no es el documento, es otra cosa: **el propietario se busca, no se
  presupone.**
  El caso costó cuatro consultas: se leyó «propietario» como «documento» y se
  concluyó que el análisis del chat no debía persistirse, cuando tenía dueño
  desde el primer segundo — el fichero subido, durable y con ruta única. Los
  huérfanos no eran malos por estar persistidos: **eran malos por estar
  persistidos SIN DUEÑO NI PUERTA**, y no persistir curaba la orfandad matando la
  persistencia. Promovida en F-101 P1.
- **UNA OPERACIÓN QUE CUESTA DINERO DEJA REGISTRO EN EL MOMENTO EN QUE SE COBRA,**
  no cuando se decide qué hacer con su resultado. Si se cobró, ocurrió; y lo que
  ocurrió se escribe.
  El caso: dieciséis análisis exhaustivos pagados cuyo resultado quedó
  inalcanzable — no perdido, INALCANZABLE, que es peor de contar y peor de
  arreglar. Promovida en F-101 P1.
- **«HOY NO HAY CLIENTE» ES RAZÓN PARA NO GASTAR EN MIGRAR LO VIEJO, Y NO ES
  RAZÓN PARA DEJAR UNA FUGA ABIERTA.** Cuando aparezca la frase, hay que escribir
  cuál de las dos cosas significa — porque sirve para las dos y solo es legítima
  en una.
  ⚠️ Y su fecha de caducidad: es una razón PRESTADA. No es coincidencia —es el
  corpus piloto corriendo en producción real antes de vender, exactamente para
  que esto ocurra con la sala vacía—, pero **el día que firme el primer cliente
  la frase pasa de razón a suerte retrospectiva.** Promovida en F-101 P3.
- **PARAR Y MEDIR ES MEJOR QUE PARAR Y PREGUNTAR CUANDO LA MEDICIÓN ESTÁ A UN
  GREP DE DISTANCIA.** Parar ante algo inesperado es correcto y no se discute; lo
  que se corrige es qué se hace en la parada. Si la duda se resuelve con una
  búsqueda que cuesta un minuto, se resuelve ANTES de devolver la pregunta: quien
  pregunta con la medición al alcance traslada trabajo y, peor, invita a que el
  hueco se rellene de memoria.
  El caso: aparecieron cinco usos de un parámetro que nadie había clasificado. Se
  paró bien y se preguntó sin trazar cuáles eran alcanzables — y en el hueco de
  esa pregunta se coló una conclusión tranquilizadora que el código desmentía.
  Con la traza hecha primero, la pregunta habría llegado con la respuesta al
  lado. Promovida el 03/09/2026.
- **LA FILA NACE ATADA O NO NACE.** Ninguna fila derivada se crea con la
  intención de completarla después. No existe el estado intermedio «persistido
  esperando identidad»: ese estado ES la fábrica de huérfanos.
  ⚠️ Y LA CONSECUENCIA PRÁCTICA, que es donde estaba el error: **la manera de no
  producir huérfanos no es limpiarlos mejor — es que la forma de la escritura los
  haga imposibles.** Si algo tiene que atarse «luego», el «luego» no llega: se
  creyó dos consultas seguidas en un mecanismo de actualización posterior que no
  existía en ninguna línea del repositorio.
  El caso: el análisis del chat se guardaba sin `document_id` y se daba por hecho
  que la indexación se lo pondría. No hay un solo UPDATE sobre esa columna. La
  forma correcta es una sola escritura, en la indexación, con el id recién nacido
  puesto EN EL INSERT. Promovida en F-100 P1.
- **UN PARÁMETRO QUE RESPONDE A DOS PREGUNTAS SE SEPARA EN DOS, Y LOS NOMBRES
  DICEN QUÉ PREGUNTA RESPONDE CADA UNO.** Es la forma accionable de la regla de
  F-97 sobre el campo con dos preguntas: no basta con detectarlo, hay que partirlo
  — y bautizar cada mitad, porque un nombre neutro invita a reutilizarla para lo
  que no es.
  El caso: `documentId` en `analyze-v2` decidía a la vez «de quién es este
  análisis» y «qué documento excluyo del corpus». Coinciden siempre… menos en el
  reanálisis desde el chat, donde la primera respuesta es falsa y la segunda
  correcta — y el resultado se guardaba con el id del documento VIEJO, que es
  peor que un nulo. Las dos mitades pasan a llamarse `documentoPropietario` y
  `documentosExcluidos`.
  ⚠️ Y EL AGRAVANTE QUE LO HACE REGLA: la casa YA había pagado esta lección en el
  mismo fichero —existía la prop específica, existía el comentario en mayúsculas,
  y los descartes la usaban bien—. **La distinción se hizo para una mitad y no se
  llevó a la otra: un aviso escrito no protege al vecino.** Promovida en F-100 P2.
- **CERRAR NO ES QUE DEJEN DE APARECER HALLAZGOS: ES QUE LOS QUE APARECEN SEAN DE
  LA CLASE QUE SE CORRIGE Y NO DE LA QUE DESTRUYE.** El ritmo de hallazgos no es
  el indicador; la ESPECIE sí.
  La escala, de peor a mejor, con sus casos: «el producto MIENTE al cliente»
  (F-89, falso positivo con sello máximo) → «el producto puede PERDER datos»
  (F-95, el corpus borrado por un listado fallido; B.152, el documento fantasma)
  → «contabilidad interna sucia» (F-100: filas sin dueño que ningún cliente ve).
  **Un sistema está listo no cuando deja de tener fallos, sino cuando los que le
  quedan son de la clase que el cliente no puede sufrir.** Si un hallazgo nuevo
  vuelve a la primera familia, la respuesta cambia y se dice. Promovida en F-100.
- **ANTES DE RETIRAR ALGO, SEGUIR LAS ESCRITURAS DEL CAMINO, NO LOS USOS DE LA
  PIEZA.** Enumerar usos es semántico y sin fondo: siempre puede quedar uno fuera
  de la lista, y en el frente 3 pasó tres veces. Trazar las escrituras es finito y
  mecánico — `grep` de los `insert`, `upsert` y `update` de la ruta, de punta a
  punta— y a cada una se le hace UNA pregunta: **¿qué queda escrito si el usuario
  dice que no?**
  Los usos responden «¿quién necesita esto?»; las escrituras responden «¿qué
  queda?», y para cualquier principio sobre residuos la segunda es la pregunta.
  El caso: F-98 retiró la fila temprana del documento dando por hecho que el
  abandono no dejaba rastro, y la escritura del ANÁLISIS estaba ahí, a la vista,
  greppable en minutos. Promovida en F-99 P3.
  ⚠️ **Y EL MISMO FALLO POR EL OTRO EXTREMO, del 07/09: no al retirar, al AÑADIR.**
  Se dijo «los TRES puntos de indexación» —de memoria, y sonaba razonable— y son
  **CUATRO**: faltaba el que escribe la versión nueva en `document_staged`.
  Un `grep` de las escrituras lo daba en un minuto, y el que faltaba era
  precisamente el peor: **habría dejado un documento sin segmentos justo al
  CONMUTAR**, que es el momento en que el sistema lo da por actualizado.
  La forma es la misma en las dos direcciones: **una enumeración de memoria que
  nadie verifica porque suena completa.** Y la defensa también: no se enumera, se
  grepea — la lista de escrituras es finita y mecánica; la de la memoria, no.
- **LAS PREMISAS DE INACCIÓN PAGAN LA MISMA EVIDENCIA QUE LAS DE ACCIÓN.** Es la
  simétrica de F-51: antes de construir sobre una propiedad hay que verificar que
  el sistema la garantiza — y antes de NO construir apoyándose en una propiedad
  («no queda nada», «ya está cubierto», «eso no se puede producir»), la misma
  verificación, con su comando y su línea.
  ⚠️ SON MÁS TRAICIONERAS PORQUE NO PRODUCEN COMMIT QUE LAS EJERCITE: una premisa
  de acción se rompe en cuanto el código corre; una de inacción falla en silencio
  hasta que una remedición la pisa, meses después.
  Los casos, los dos del mismo frente y con dos días de diferencia: «cerrar la
  pestaña no deja nada porque no había nada» (F-98, falsada por dos filas de
  análisis) y «la UI de OneDrive está deshabilitada, así que no hay filas con ese
  source» (B.154, falsada por un documento absorbido en producción). Las dos eran
  evaluaciones de riesgo escritas como hechos. Promovida en F-99 P3.
- **UNA FILA EN LA BASE DE DATOS ES UNA AFIRMACIÓN DE EXISTENCIA. No se crea
  antes de que la existencia esté decidida.** Y su forma corta, que es la que se
  va a recordar: **el «no» del usuario debe ser gratis.**
  La identidad de algo en revisión es DE SESIÓN: vive en la pantalla, viaja en el
  payload si el usuario dice que sí, y se evapora si dice que no o si se va.
  Y la distinción que evita aplicarla de más: **se persiste lo que refleja el
  MUNDO; no se persiste lo que refleja un QUIZÁ.** La fila de un documento de
  Drive registra una realidad externa que persiste —revisarla ES el producto—;
  una fila creada al empezar a revisar registraría una intención que la mayoría
  de las veces se retira.
  El caso: el paso 2 del frente 3 iba a crear la fila al SUBIR el documento, y
  medido salían 108 fragmentos generados frente a 6 documentos indexados —
  dieciocho a uno. **Un diseño en el que el caso MAYORITARIO fabrica residuo es
  un diseño al revés.** Y habría matado una propiedad que nadie había enunciado:
  hoy cerrar la pestaña sin decidir no deja rastro porque no había nada.
  Promovida en F-98 P2.
- **ANTES DE CONSTRUIR UN MECANISMO PARA DAR IDENTIDAD A ALGO, COMPROBAR SI LO
  QUE SE QUERÍA HACER CON ESA IDENTIDAD YA ESTÁ RESUELTO POR OTRA VÍA.**
  Se reconstruye promesa por promesa: para qué servía la identidad, y quién
  atiende hoy cada uno de esos usos. Si la lista se queda vacía, el mecanismo no
  hace falta — y lo que iba a ser «la solución definitiva» resulta ser trabajo
  sobre algo ya resuelto.
  El caso: la fila temprana existía para dar id a los descartes por fila durante
  la revisión, y eso lo resuelve desde F-87 el payload de la indexación, que
  llevaba dos días funcionando de punta a punta. ⚠️ Y el giro que conviene
  guardar: aquel payload se había declarado «PUENTE INTERINO CON SUCESOR
  CONOCIDO», con su retirada ya programada. **El sucesor fabricaba basura y el
  puente era el edificio.** Un interino que lleva meses funcionando merece que se
  compruebe si sigue siendo interino antes de jubilarlo. Promovida en F-98 P2.
- **SI LA RESPUESTA A «¿QUIÉN LIMPIA ESTO?» NO ES EVIDENTE, LA PREGUNTA ANTERIOR
  ES POR QUÉ SE CREÓ.** No se diseña el recolector antes de preguntarse si hay
  que fabricar la basura: el mejor recolector es no fabricarla.
  Y cuando la limpieza sea inevitable, el orden ya está decidido y no se
  redecide: **nada se borra solo.** Se enseña con su edad y borrarlo es un acto
  del usuario. Un barrido periódico que borra por su cuenta es la última opción,
  y si alguna vez existe entra con el patrón de dos fases —marcar en una pasada,
  borrar en la siguiente lo que siga marcado— y sobre CONJUNTO FIJO.
  Promovida en F-98 P1.
- **EL CORPUS ES LO QUE PARTICIPA SIN SER NOMBRADO.** Un documento participa en
  una recuperación por una de dos vías: por PERTENENCIA —su estado lo incluye en
  el default— o por NOMINACIÓN —un análisis lo nombra por su id—.
  `en_revision` participa SOLO NOMINADO; `analizado` participa SIN SER
  NOMBRADO; `descartado` no participa por ninguna vía, ni es nominable.
  Y describe el chat sin excepción: **el chat no nombra ids, luego solo ve
  pertenencia** — que es la promesa de producto deducida del enunciado en vez de
  sostenida aparte.
  ⚠️ SUSTITUYE AL ENUNCIADO DE F-96 —«su exclusión no depende del filtro sino de
  que no haya nada que filtrar»—, que era FALSO: hay 27 documentos no analizados
  CON vectores, y la vía de ids amplía el filtro. Aquél era espacial
  (dentro/fuera) y la metáfora correcta es de modo de participación. F-97 P2.
- **LA VÍA NOMINAL ES UN CONTRATO, NO UN ACCIDENTE**, con tres cláusulas:
  ORIGEN —la lista de ids se construye SOLO EN SERVIDOR, derivada del contexto
  del análisis, jamás de una lista del cliente—; ALCANCE —la concesión es POR
  ANÁLISIS: no persiste, no promociona, no cambia el estado—; RASTRO —contador,
  para distinguir «candidato por corpus» de «candidato por concesión»—.
  Promovida en F-97 P1.
- **UN CAMPO QUE RESPONDE A DOS PREGUNTAS DISTINTAS ES UN CAMPO QUE VA A
  CONTESTAR MAL A UNA DE LAS DOS.** Y su consecuencia práctica: **antes de añadir
  un valor a un campo existente, enunciar QUÉ PREGUNTA RESPONDE ese campo.** Si
  responde a más de una, el valor nuevo se añade a la ambigüedad en vez de
  resolverla.
  El caso: `analysis_status` parecía responder «¿participa en el corpus?» y en
  realidad responde «¿participa POR DEFECTO?» — la otra mitad la contesta la vía
  de ids. Añadir `en_revision` sin enunciarlo habría metido un valor nuevo en un
  campo que ya contestaba a dos cosas. Promovida en F-97.
- **LA AUTORIZACIÓN EXPLÍCITA DEL USUARIO SOBRE UN DOCUMENTO CONCRETO VENCE AL
  ESTADO POR DEFECTO. Y SE REGISTRA:** quién autorizó qué y cuándo.
  Es F-67 aplicado a la pertenencia: cuando alguien sube dos tarifarios y pide
  compararlos antes de indexar ninguno, está diciendo «para este análisis, estos
  dos existen el uno para el otro». **Un estado que no pudiera excepcionarse por
  orden explícita del usuario sería el sistema decidiendo por encima de él.**
  Promovida en F-97 P1.
- **LA PERTENENCIA AL CORPUS SE ESCRIBE EN UN SOLO SITIO.** La función que indexa
  la escribe al crear los vectores; la que promociona la actualiza en los dos
  sistemas —VECTORES PRIMERO, y solo si TODOS van bien, la fila después— y falla
  ruidosamente si el primero falla. Nadie más la toca.
  Es el patrón EFECTO-ESPEJO, y sus tres piezas son la conjunción: (1) efecto
  antes que registro —se escribe primero donde la escritura DECIDE y después
  donde INFORMA, porque un espejo atrasado es el error benigno y una pantalla que
  promete lo que el corpus no cumple es el grave—; (2) todo-o-nada en el efecto;
  (3) fallo ruidoso, jamás continuar al registro. Promovida en F-96 P4.
- **DOS SISTEMAS QUE DEBEN COINCIDIR NECESITAN UN PUNTO QUE COMPRUEBE QUE
  COINCIDEN.** Sin verificación, la consistencia es una promesa. Promovida en
  F-96 P3.
- Retry con backoff y fallback determinista.
- Cero dependencias nuevas sin razón.
- Idioma del proyecto: español.

### Lo que NUNCA hacer
- Nunca inventar APIs, nombres de archivos o rutas. Si no sabes algo del repo, pregunta.
- Nunca usar localStorage ni sessionStorage.
- Nunca mezclar frontend y backend en el mismo commit sin motivo.
- resolveOrg en todos los endpoints: nunca usar user.user_metadata?.org_id || user.id.
- Créditos se descuentan ANTES de la operación.
