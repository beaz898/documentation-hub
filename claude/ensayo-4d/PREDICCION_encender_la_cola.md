# Encender la cola: pasos y predicción

Escrita el 31/12/2026, antes de encender (arquitecto, 01:34, punto 4). No se cambia después: el resultado se añade debajo.

**Cuándo.** En la próxima sesión, después de `PREDICCION_pantallas_que_faltan.md`, que se hace con los interruptores apagados.

**Coste: 10 créditos** del ensayo, dos tandas de 5. Unos diez minutos.

**Los interruptores valen para las dos organizaciones.** Desde el paso 3 y hasta que el arquitecto dé la comprobación por buena, el director no sube ni analiza nada en la casa, y Code no sube nada a `main`.

## Los pasos

### Encender, en Vercel

Si algún rótulo de Vercel no está escrito igual, captura antes de pulsar.

| Paso | Dónde se pulsa | Qué se tiene que ver | Si no se ve |
|---|---|---|---|
| 1 | Entrar en vercel.com, abrir el proyecto de Doclity, «Settings» y «Environment Variables» | Una lista de nombres. Tienen que estar `ANALYSIS_CRIBA_SOMBRA`, `ANALYSIS_PAREJA_ENTERA` y `ANALYSIS_JUDGE_MODEL`. Sólo se miran los nombres: no se destapa ni se edita ninguna | Parar. Decir cuál falta |
| 2 | En la misma lista, buscar `ANALYSIS_COLA` y `ANALYSIS_BUSQUEDA_HONDA` | No está ninguna de las dos | Parar. No crear otra encima |
| 3 | Añadir dos variables, sólo para «Production». La primera: nombre `ANALYSIS_COLA`, valor `1`. La segunda: nombre `ANALYSIS_BUSQUEDA_HONDA`, valor `100`. Sin comillas ni espacios. Guardar | Las dos en la lista, con «Production» al lado | Borrar la que esté mal y repetirla |
| 4 | «Deployments». En el primero de la lista (el que pone «Production» y «Current»), los tres puntos de la derecha, «Redeploy», y confirmar | Un despliegue nuevo que acaba en «Ready», en unos minutos | Si acaba en «Error», parar y mandar captura. Doclity sigue con el de antes, sin la cola |

### La prueba corta, en el ensayo

| Paso | Dónde se pulsa | Qué se tiene que ver | Si no se ve |
|---|---|---|---|
| 5 | Entrar en Doclity **con el usuario del ensayo**, abrir el chat y recargar con F5 | Los documentos del ensayo, con el de los geranios entre ellos. Apuntar los créditos que quedan | Si salen los documentos de la casa, cerrar sesión y entrar con el otro usuario |
| 6 | En la barra de la izquierda, «Analizar documento». Elegir el fichero `E:\Doc-Hub\claude\ensayo-4d\ENSAYO-03_partidas-de-ajedrez.txt` y esperar, un minuto como mucho | Se abre la ventana «Informe de análisis», con la etiqueta «Rápido» | Si sale un error, copiarlo y parar. Si el documento se añade solo, sin ventana, parar |
| 7 | No pulsar nada. Leer la ventana desde arriba. **Captura 1** | Un aviso: «Comparado a fondo con 5 de M documentos con indicios. Quedan Y.» (M e Y son números). Debajo: «Sin problemas en lo comparado hasta ahora. Quedan Y documentos sin comparar.», con el mismo Y | **Si no sale «Comparado a fondo con…», la cola no está encendida: ir a «Apagar».** Si sale, pero debajo pone «Hay … con tus documentos», captura de la ventana entera y seguir |
| 8 | Bajar hasta el final de la ventana. **Captura 2** | En «Recomendación»: «Sin problemas en lo comparado hasta ahora.» **No está el apartado «Información nueva».** Abajo, el botón «Seguir comparando · 5 créditos» | Si el botón no está, captura y pasar al paso 11 |
| 9 | Pulsar «Seguir comparando» **una sola vez** y esperar | La ventana se cierra, sale «Comparando con los documentos siguientes...», y la ventana vuelve a abrirse | Si sale un mensaje de error, copiarlo. No volver a pulsar |
| 10 | Leer otra vez el aviso de arriba. **Captura 3** | «Comparado a fondo con 10 de M documentos con indicios.», con la misma M, y 5 menos en «Quedan» | Captura, y seguir |
| 11 | Abajo del todo, «Descartar» | La ventana se cierra y el chat dice que `ENSAYO-03_partidas-de-ajedrez.txt` está descartado y que «No se ha añadido al corpus» | Captura |
| 12 | Recargar con F5 y mirar la lista de documentos y los créditos | El del ajedrez **no** está en la lista. Quedan 10 créditos menos que en el paso 5 | Decir cuántos quedan |

**No se pulsa:** «Análisis exhaustivo» (30 créditos), «Mejorar con IA», «Añadir al corpus», «Desconectar» ni «Reparar».

**Al acabar:** las tres capturas, los créditos de los pasos 5 y 12, y el registro de Vercel de esos minutos, a Code. **Las dos variables se quedan puestas** mientras se comprueba. Que la cola se queda encendida lo confirma el arquitecto.

### Apagar, si algo va mal

1. En Vercel, «Settings» y «Environment Variables»: borrar `ANALYSIS_COLA` y `ANALYSIS_BUSQUEDA_HONDA`. Ninguna otra.
2. «Deployments», los tres puntos del primero, «Redeploy», y esperar a «Ready».
3. Doclity vuelve a analizar como hasta hoy. Lo ya comparado queda guardado y no estorba.

## La predicción

- **M entre 13 y 17**, la misma en las dos tandas. En los rápidos del ensayo con búsqueda de 100, M fue de 13 a 16 (`SQL_COLA_07`).
- **Primera tanda, 5 de M; segunda, 10 de M.** Ninguna añade el documento.
- **Ningún hallazgo.** El texto habla de un tablero, dos jugadores y un cuaderno. Es lo menos seguro: el juez puede ver un solapamiento en la cabecera de Dentavia, o el corrector puede avisar del estilo.
- **Coste:** entre 0,8 y 1,5 céntimos de dólar por tanda, sin contar el árbitro. **Tiempo:** entre 10 y 20 segundos.
- **10 créditos** gastados.

## En el registro de Vercel

- Dos líneas `Cola: 5 en la tanda de M con indicios`, una por tanda, con la misma M.
- Ninguna que diga que la búsqueda honda «se queda APAGADA»: saldría si el valor no fuera exactamente `100`.
- Ningún error 500 ni corte por tiempo en `/api/analyze-v2`.

## Cuándo falla

Falla, y se apaga, si:

- no sale la frase «Comparado a fondo con…»;
- el documento se añade solo con documentos por comparar;
- el resumen dice que puede indexarse sin conflicto, o sale «Información nueva», quedando documentos por comparar;
- la segunda tanda repite documentos y sigue en 5;
- se cobra algo distinto de 5 créditos por tanda.

**No es un fallo de la cola** que salga un hallazgo o un aviso de estilo. Entonces el resumen dice «Hay …», la frase nueva se queda sin ver, y se repite otro día con otro texto. Tampoco lo es una M fuera de 13 a 17, si la frase y las cuentas cuadran: falla la predicción y se apunta.

## Lo que esta prueba no mira

- Textos largos: los tiempos con NOR-10 y NOR-11 son del 21/12.
- El final de la cola, cuando el documento se añade solo, y la bandeja: se comprobaron en el ensayo del 28 y el 29/12.
- La casa. Con búsqueda de 25, los 8 documentos analizados que tiene salieron con indicios; con 100 no se ha medido.
