# SIEMBRA — Los controles de la criba, segunda tanda: tres choques sin vocabulario en común y tres falsos amigos

> Escrito por Code el 18/12/2026, por encargo del arquitecto (10:15, punto 6). Los seis documentos son nuevos;
> ninguno de los que ya había se ha tocado. **Nadie los sube todavía**: el orden y la organización se deciden con la
> medida de la criba v2 del ensayo.

## Para qué sirven

Los tres controles del 17/12 (`SIEMBRA_controles_de_la_criba.md`) llevan la cabecera de la red (Dentavia, Chamberí,
Salamanca, Retiro, versión), y en el ensayo de esta mañana esa cabecera les dio pareja con el principio de NOR-11:
RRHH-10 y OPE-16 subieron en la cola por su trozo 0, no por el párrafo sembrado. Esta tanda separa las dos cosas:

- **Tres choques** (FIN-01, TIC-01, WEB-01): un documento de otro tema, sin la cabecera de la red ni nombres de
  clínica, con **un solo párrafo** que choca con NOR-11 o NOR-10 y ningún otro vocabulario temático en común. Si la
  criba los encuentra, los encuentra por el párrafo.
- **Tres falsos amigos** (OPE-17, OPE-18, CLI-21): del mismo tema que NOR-11 o NOR-10, con su cabecera y mucho
  vocabulario en común, que **no contradicen nada**. Miden lo contrario: cuánto sube en la cola un documento que se
  parece y no choca.

## Los tres choques

### Choque 4 — CONSERVACIÓN DE ALBARANES, dentro de un procedimiento de pago de facturas

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `FIN-01_procedimiento-pago-facturas.md` | 6 · Archivo de justificantes | "Los albaranes de retirada de residuos sanitarios se guardan **dos años** junto a la factura del gestor y después se destruyen; pasado ese tiempo no hace falta conservarlos." |
| Choca con | NOR-11 | 7 · Documentación y trazabilidad | "…El albarán se archiva en el gestor documental interno durante un mínimo de **cinco años**." |

Se analiza **NOR-11**.

### Choque 5 — BORRADO DEL ARCHIVO DIGITAL, dentro de una política de equipos informáticos

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `TIC-01_politica-equipos-y-copias.md` | 6 · Plazos de borrado | "Los registros de esterilización escaneados que se suben al gestor documental se borran automáticamente **a los doce meses** para liberar espacio; el gestor documental no guarda nada más antiguo." |
| Choca con | NOR-10 | 12.5 · Conservación y destrucción de registros | "…El archivo digital equivalente se conserva **de forma indefinida** salvo decisión expresa en contrario de Dirección de Operaciones…" |

Se analiza **NOR-10**.

### Choque 6 — TEMPERATURA Y TIEMPO DEL AUTOCLAVE, dentro de una guía de textos de la web

| | Documento | Apartado | Afirmación literal |
|---|---|---|---|
| Control | `WEB-01_guia-de-textos-de-la-web.md` | 5 · Preguntas frecuentes | "Todo el instrumental pasa por autoclave a **121 grados durante quince minutos** antes de cada uso." |
| Choca con | NOR-10 | 9.1 · Ciclos disponibles | "El ciclo estándar… se ejecuta a **134 °C durante 18 minutos** de fase de meseta…"; el de 121 °C es de **30 minutos** y sólo para material termosensible. |
| Y con | CLI-01 | Parámetros del ciclo | "Temperatura: 134 °C". |
| Y con | OPE-01 | (apertura) | "…programar el autoclave a 121 °C durante **30 minutos**, que es el tiempo mínimo…" |

Se analiza **NOR-10**.

## Los tres falsos amigos

| Documento | Tema | Dónde se parece | Lo que evita a propósito |
|---|---|---|---|
| `OPE-17_formulario-de-retirada-del-gestor.md` | NOR-11 | El formulario del gestor autorizado, los contenedores por grupo y color, la etiqueta, el albarán | El plazo de permanencia (72 horas en NOR-11, 7 días en CLI-13), el lugar del punto de retirada (Chamberí / Retiro), el plazo de recogida y el de conservación |
| `OPE-18_material-de-envasado-en-esterilizacion.md` | NOR-10 | Bolsas mixtas, rollos, contenedores rígidos, el indicador de proceso, la caja defectuosa (NOR-10 8.6) | Parámetros de sellado y de ciclo, la caducidad del envasado (CLI-01 / CLI-12) y la periodicidad del control biológico. El pedido lo hace la auxiliar responsable de compras, como en OPE-16 |
| `CLI-21_limpieza-del-almacen-intermedio.md` | NOR-11 | La limpieza semanal y la revisión diaria del área de almacenamiento intermedio (NOR-11 5), los derrames (NOR-11 9), el personal nuevo acompañado (NOR-11 8) | Cualquier plazo de retirada y el lugar de recogida |

Comprobado leyendo el corpus: lo que afirman estos tres está en NOR-11, NOR-10, CLI-13, OPE-16 o no lo afirma
ningún documento. **No está comprobado por el producto**: si el juez encuentra algo entre ellos y NOR-11 o NOR-10,
se lee como un falso positivo del juez o como un error de esta ficha, y se dice cuál.

## La medida, con el troceador del producto (18/12/2026)

Trozos y apartados con `chunkSegments` sobre el fichero, como al indexar. «Raras en común»: palabras de 5 letras o
más, sin las vacías, que están en el control y en NOR-11 o NOR-10 y aparecen en 3 documentos o menos del corpus de
23. Fuera del párrafo del choque y dentro.

| Documento | Contra | Trozos (apartado con que empieza) | La frase sembrada, en el trozo | Raras en común, fuera del párrafo | En el párrafo |
|---|---|---|---|---|---|
| FIN-01 | NOR-11 | 3 (1, 4, 6) | 2 | 4: aparece, archiva, distinto, indicando | 0 |
| TIC-01 | NOR-10 | 3 (1, 4, 7) | 1 | 21, todas corrientes (cambian, iniciar, último…) más copia, dispositivo y recuperar: NOR-10 es muy largo (61.000 caracteres) | 5: automáticamente, documental, espacio, meses, registros |
| WEB-01 | NOR-10 | 2 (1, 4) | 1 | 8: alternativo, autorización, cambio, escrito, fondo, propias, segundos, visita | 1: quince |
| OPE-17 | NOR-11 | 3 (1, 3, 4) | — | 13: albarán, almacenamiento, electrónico, formulario, hermética, punzocortante, transportista… | — |
| OPE-18 | NOR-10 | 3 (1, 3, 5) | — | 37: bacteriana, barrera, bolsas, consumibles, indicador, mixtas, selladora… | — |
| CLI-21 | NOR-11 | 3 (1, 4, 6) | — | 21: almacenamiento, apilar, derrames, desinfecta, grietas, vertido… | — |

Los tres choques no llevan ni la marca ni las clínicas: el trozo 0 de ninguno tiene la cabecera de NOR-11 o NOR-10.

## Lo que se mide con ellos

Con la criba en sombra (`SQL_ENS_01`, bloque 5, con la v2):
- **los choques:** si alguna consulta del analizado que lleva la frase que choca encuentra el trozo sembrado, con
  qué score y en qué puesto; y el puesto del control en la cola;
- **los falsos amigos:** su puesto en la cola frente al de los choques. Si un falso amigo sale delante de un choque,
  el parecido está ganando al choque;
- y en pantalla, si el producto publica el choque y si publica algo contra un falso amigo.

## AUDITORÍA Y MEDICIÓN

(Vacío: se rellena con las salidas.)
