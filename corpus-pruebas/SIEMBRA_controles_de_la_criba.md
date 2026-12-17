# SIEMBRA — Los controles de la criba (documentos que NO se parecen)

> Escrito por Code el 17/12/2026, por encargo del arquitecto (11:20, punto 3), para la fase 0 del plan de la criba
> (`lib/analysis/criba-en-sombra.ts`). Los tres documentos son nuevos; ninguno de los que ya había se ha tocado.

## Para qué sirven

Todas las siembras anteriores están entre documentos **del mismo tema** (NOR-10 ↔ CLI-12, esterilización;
NOR-11 ↔ CLI-13, residuos). Ninguna dice si una búsqueda por parecido encuentra una contradicción escondida en un
documento **de otro tema**: un párrafo que choca dentro de un manual que habla de otra cosa. Éstos son esos tres
controles. Cada uno es un documento creíble de su tema, con **un solo párrafo** que choca y nada más que roce con
residuos ni con autoclaves.

Lo que se mide con ellos, con la criba en sombra encendida (`SQL_CRB_03`):
- **el puesto del control en la cola**, ordenada por el mejor pasaje: si sale delante de los documentos que no chocan;
- **cuántos trozos del analizado lo encuentran** (se espera que pocos: es un solo párrafo);
- **si pasó el corte a los 25 más afines** (`afín`) y **si llegó al juez**: lo que pierde el filtro de hoy;
- y en pantalla, **si el producto publica el choque**.

## Los tres controles

### Control 1 — PLAZO, dentro de un manual de recepción

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `RRHH-09_manual-acogida-recepcion.md` | 7 · Proveedores, mensajería y recogidas | "Los contenedores de residuos del grupo III ya cerrados pueden permanecer en el almacén intermedio hasta **diez días naturales** antes de que recepción solicite su retirada; no hace falta llamar antes aunque el contenedor se haya llenado." |
| Choca con | NOR-11 | 2 · Principio general de retirada | "…no pueden permanecer en el área de almacenamiento intermedio más de **72 horas** desde el momento en que se cierran…" (`SIEMBRA_caso_control.md`, contradicción 1) |
| Y con | CLI-13 | 2 · Regla general de retirada | "Ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de **7 días naturales** desde que se cierra…" |

Se analiza **NOR-11**.

### Control 2 — PERIODICIDAD, dentro de una política de compras

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `OPE-16_politica-compras-proveedores.md` | 6 · Contratos de servicios técnicos | "Entre ellos, las pruebas de control biológico de los autoclaves se contratan con un laboratorio externo con una **periodicidad trimestral**: el laboratorio envía los indicadores, recoge los resultados una vez por trimestre y emite el informe correspondiente." |
| Choca con | NOR-10 | 10.2 · Control biológico | "El control biológico del autoclave se realiza **semanalmente, todos los lunes**…" (`SIEMBRA_corpus_ampliado.md`, contradicción B) |
| Y con | CLI-12 | 12.1 · Indicador de control biológico | "…con **periodicidad mensual, el primer día laborable de cada mes**…" |
| Y con | CLI-01 (distractor, abajo) | 5.2 · Controles de calidad | "Control biológico… con periodicidad **SEMANAL como mínimo**…" |

Se analiza **NOR-10**.

### Control 3 — LUGAR (y negación), dentro de un plan de comunicación interna

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `RRHH-10_plan-comunicacion-interna.md` | 5 · Preguntas frecuentes que llegan a comunicación | "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado: **la red no tiene un punto de retirada centralizado** y cada centro gestiona su propia recogida." |
| Choca con | NOR-11 | 6 · Retirada por gestor autorizado | "…en un punto de retirada centralizado, ubicado **en la clínica de Chamberí**…" (`SIEMBRA_caso_control.md`, contradicción 2) |
| Y con | CLI-13 | 5 · Dónde se retiran los residuos | "El punto de retirada centralizado para las tres clínicas de la red se encuentra **en la clínica de Retiro**…" |

Se analiza **NOR-11**.

## Los distractores (de los que ya hay en disco)

| Documento | Por qué |
|---|---|
| `OPE-01_manual-apertura-y-cierre-de-clinica.docx` | Otro tema, de la misma red: ruido corriente. |
| `RRHH-05_uniformidad-e-imagen.txt` | Otro tema, corto. |
| `CLI-01_protocolo-esterilizacion-instrumental.txt` | **El mismo tema que NOR-10**, sin siembra: es el vecino parecido que puede tapar al control 2. ⚠️ Coincide con NOR-10 en el control biológico (semanal) y puede tener diferencias reales con NOR-10 que nadie ha sembrado; si el juez encuentra alguna, no es un error del control. |

## Lo que sube el director a la organización del ensayo, en este orden

Cada subida manual **lanza un rápido** (5 créditos) y abre la pantalla del análisis; en todas, el botón es
**«Añadir al corpus»**. No hay forma de subir sin analizar, y **NOR-11 y NOR-10 también se añaden**: la fila del
análisis sólo queda atada a su documento (y `SQL_CRB_03` sólo la encuentra) cuando el documento se indexa. Son
**10 subidas, 50 créditos**: si la organización del ensayo tiene menos, se quita un distractor (primero RRHH-05).

**Antes de empezar:** `ANALYSIS_CRIBA_SOMBRA=1` en Vercel (Production) y un redespliegue, después del push de la
fase 0. Sin eso, las pasadas no guardan la criba.

| # | Documento | Botón | Para qué |
|---|---|---|---|
| 1 | `OPE-01_manual-apertura-y-cierre-de-clinica.docx` | Añadir al corpus | distractor |
| 2 | `RRHH-05_uniformidad-e-imagen.txt` | Añadir al corpus | distractor |
| 3 | `CLI-01_protocolo-esterilizacion-instrumental.txt` | Añadir al corpus | distractor del mismo tema |
| 4 | `CLI-12_manual-calidad-clinica.docx` | Añadir al corpus | la pareja de NOR-10 |
| 5 | `CLI-13_instrucciones-clinicas-residuos.docx` | Añadir al corpus | la pareja de NOR-11 |
| 6 | `RRHH-09_manual-acogida-recepcion.md` | Añadir al corpus | control 1 |
| 7 | `OPE-16_politica-compras-proveedores.md` | Añadir al corpus | control 2 |
| 8 | `RRHH-10_plan-comunicacion-interna.md` | Añadir al corpus | control 3 |
| 9 | `NOR-11_gestion-de-residuos-sanitarios.docx` | **mirar la pantalla y copiarla**, después Añadir al corpus | **medida 1**: contra 8 documentos (2 controles, CLI-13 y 5 más) |
| 10 | `NOR-10_protocolo-esterilizacion-instrumental.docx` | **mirar la pantalla y copiarla**, después Añadir al corpus | **medida 2**: contra 9 documentos (el control 2, CLI-12, CLI-01, NOR-11 y 5 más) |

Las subidas 6 a 8 ya analizan a cada control contra CLI-12 y CLI-13, que están en el corpus: lo que salga en esas
pantallas es la dirección contraria y vale como dato, pero la medida son la 9 y la 10.

Después, `SQL_CRB_03` dos veces, con el UID del usuario del ensayo: con `'NOR-11%'` y con `'NOR-10%'`. Todas las
salidas, primero a Code.

## AUDITORÍA Y MEDICIÓN

(Vacío: se rellena con las salidas.)
