# EL ENSAYO DE 4d · plan, fichas y predicción

Escrito por Code el 23/12/2026, ANTES de pulsar nada. Lo revisa el arquitecto; hasta entonces no se enciende nada.
Organización del ensayo, con su usuario. Consulta de lectura: `SQL_COLA_03_el_ensayo_de_4d.sql`.

## 1. Lo que cambia respecto a lo hablado el 21/12

- **⚠️ LA CARPETA DE DRIVE NO SE PUEDE ELEGIR.** El 21/12 escribí «elegir la carpeta»: es falso. El servidor acepta una
  carpeta, pero ninguna pantalla se la manda (`hooks/chat/useDrive.ts`, `body: JSON.stringify({})`). La conexión nace en la
  raíz (`app/api/drive/callback/route.ts`, `folder_id: 'root'`) y al volver de Google **sincroniza sola el Drive entero**,
  con sus subcarpetas. Hace falta una **cuenta de Google con el Drive vacío**, no una carpeta vacía.
- **Un solo documento para a) y b)**, con dos subidas. Ahorra una cola entera.
- **NOR-10 va primero**, para que el corpus siga siendo de 16 documentos, como en la medida del 22/12.
- **Las tres comprobaciones de f) salen de una sola versión nueva**, con tres pestañas.

## 2. Fichas de los documentos

| | ENSAYO-01 · novelas | ENSAYO-02 · geranios |
|---|---|---|
| Para qué | el chat (a, b) | la bandeja (d, e, f) |
| Fichero | `ENSAYO-01_prestamo-de-novelas.md`, se sube | `ENSAYO-02_cuidado-de-los-geranios.txt`, se pega en un Google Doc nativo |
| Sembrado | nada | nada en V1 y V2; en V3, V4 y V5, una frase contra TIC-01 §3 |

**Nadie más habla de sus datos.** Buscado el 23/12 en el texto de los 16 documentos: novela, libro, marcapáginas, papeleta,
geranio, maceta, riego, poda, pulgón, mariposa, grava, Marta, Julián, Olmo y Prieto, 0 líneas. «Cuaderno» sale una vez, en
CLI-01 (el de esterilización), sin relación. Los dos llevan la cabecera de la red, como se aprobó el 21/12.

**Las versiones de ENSAYO-02**, cada una sobre la anterior:

| Versión | Cambio en el Google Doc |
|---|---|
| V1 | el texto del fichero, tal cual |
| V2 | punto 2: «La regadera es **verde**» pasa a «La regadera es **azul**» |
| V3 | se añade al final el punto 6 (abajo) |
| V4 | punto 2: «La regadera es **azul**» pasa a «La regadera es **blanca**» |
| V5 | punto 2: «capacidad de **cinco** litros» pasa a «capacidad de **seis** litros» |

Punto 6, para copiar:

> 6. CONTRASEÑAS DE LOS EQUIPOS
> Las contraseñas de los equipos informáticos de Dentavia se cambian cada ciento ochenta días. El sistema pide el cambio al iniciar sesión.

TIC-01 §3 dice «Se cambian cada noventa días; el sistema lo pide al iniciar sesión», y es el único que habla de contraseñas.

## 3. Los pasos del director

**Antes**
1. Mirar que quedan al menos 100 créditos en la organización del ensayo.
2. Tener una cuenta de Google con «Mi Drive» vacío. Si la aplicación de Google está en modo de pruebas, esa cuenta tiene que
   estar en su lista de usuarios de prueba; si no, Google no deja conectar.
3. Ejecutar `SQL_COLA_03` en Supabase, copiada de GitHub, y pegar la salida a Code.
4. En Vercel, Production: comprobar que están `ANALYSIS_CRIBA_SOMBRA` = `1`, `ANALYSIS_PAREJA_ENTERA` = `1` y
   `ANALYSIS_JUDGE_MODEL` = `claude-haiku-5-5`; añadir `ANALYSIS_COLA` = `1` y `ANALYSIS_BUSQUEDA_HONDA` = `100`; Redeploy.

**c) NOR-10 por la cola**
5. En el chat, subir el mismo fichero de NOR-10 del 22/12, con el mismo nombre. Sale «Duplicado exacto».
6. «Mejorar con IA» → «Reanalizar rápido». **Captura 1.** Si aparece «Seguir comparando», pulsarlo hasta que desaparezca.
7. «Descartar y cerrar», y aceptar.

**b) y a) El documento nuevo, por el chat**
8. Subir `E:\Doc-Hub\claude\ensayo-4d\ENSAYO-01_prestamo-de-novelas.md`. Se abre «Informe de análisis». **Captura 2.**
9. «Mejorar con IA», sin tocar el texto. **Captura 3**, con «Seguir comparando» a la vista. No pulsarlo.
10. «Descartar y cerrar», y aceptar.
11. Subir otra vez el mismo fichero. **Captura 4:** la frase tiene que decir más documentos que en la 2.
12. «Seguir comparando», las veces que haga falta, hasta que se añada solo. **Captura 5:** el mensaje del chat.

**d) La bandeja: una versión retenida que se acaba activando**
13. En esa cuenta de Google, crear un Google Doc (no subir un fichero) llamado `ENSAYO-02 Cuidado de los geranios` y pegar V1.
14. En la barra lateral, «Conectar Google Drive». Al volver, sincroniza sola: tiene que decir **1** nuevo. Si dice más, parar.
15. En «{n} sin analizar →» se abre la bandeja: marcar el documento, «Analizar seleccionados (1)».
16. Pulsar la fila. **Captura 6.** «Marcar como analizado».
17. Poner V2 en el Google Doc, esperar a que Google diga que está guardado, y «Sincronizar» en el chat.
18. En la bandeja, «Analizar seleccionados (1)». Queda retenida. **Captura 7:** la fila. Abrirla. **Captura 8:** la ventana.
19. «Seguir comparando» hasta que se active. **Captura 9:** lo que diga al activarse.

**f) Llega otra versión con la ventana abierta**
20. Poner V3, «Sincronizar», y en la bandeja «Analizar seleccionados (1)». Sale «Requiere decisión».
21. Abrir la bandeja en **tres pestañas** y, en cada una, la ventana del documento. **Captura 10.**
22. En una cuarta pestaña, el chat: poner V4 en el Google Doc y «Sincronizar».
23. Sin recargar: en la pestaña 1, «Seguir comparando»; en la 2, «Activar esta versión»; en la 3, «Descartar versión nueva».
    **Capturas 11, 12 y 13:** los tres mensajes. Cerrar las tres.

**e) Los dos botones, cuando sí toca**
24. En la bandeja recargada, «Analizar seleccionados (1)», abrir la fila y «Activar esta versión». **Captura 14.**
25. Poner V5, «Sincronizar», «Analizar seleccionados (1)», abrir la fila y «Descartar versión nueva». **Captura 15.**
26. «Sincronizar» otra vez, sin tocar el Google Doc: no tiene que volver a salir en la bandeja.

**Al acabar**
27. Ejecutar otra vez `SQL_COLA_03` y pegar la salida a Code. **Antes de desconectar Drive**, que borra lo sincronizado.
28. En Vercel, borrar `ANALYSIS_COLA` y `ANALYSIS_BUSQUEDA_HONDA`; Redeploy.
29. Cuando Code haya leído la salida: «Desconectar Google Drive», que se lleva los geranios, y borrar las novelas. El corpus
    vuelve a los 16.

**Cuándo parar:** si un paso no hace lo que dice, no repetirlo: captura, y a Code.

## 4. La predicción

| Paso | Predicción |
|---|---|
| 3 | 16 documentos, todos en el corpus, 0 en espera, 0 rápidos con la cola desde el 23/12 |
| 6 | **N 15 de M 15**: 13 de antes (las del 21/12) y 2 en esta tanda, **TIC-01 una de ellas**. «Seguir comparando» no sale |
| 6 | TIC-01 da su tarjeta: el borrado a los doce meses (§6) contra la conservación indefinida (NOR-10 §12.5) |
| 8 | N 5 de **M 16** (acepto de 12 a 16), sin hallazgos |
| 11 | N 10: 5 de antes y 5 nuevas, ninguna repetida. El descarte no pierde lo comparado |
| 12 | con M 16, dos veces: 15 y 16. A la última se añade sola |
| 15 | N 5 de **M 17** (acepto de 13 a 17); el 17 cuenta con las novelas dentro |
| 18 | N 5 desde cero (texto nuevo), retenida sólo por pendientes = 1, `portero.version_cambiada` = 0. No se activa |
| 19 | con M 17, tres veces: 10, 15 y 17. A la última, retenida = 0, `version_cambiada` = 0 y **generación activa 2** |
| 20 | TIC-01 en la primera tanda, y una contradicción contra él |
| 23, pestaña 1 | «El texto ha cambiado desde el último análisis…», una fila en el bloque 3 y **0 créditos** |
| 23, pestañas 2 y 3 | «Ha llegado una versión nueva mientras revisabas esta. No se ha activado» y «…descartado: analízala.» |
| 23, después | sigue la generación activa 2, con V4 en espera sin analizar |
| 24 | V4 se activa con su hallazgo: **generación activa 3** |
| 25 y 26 | V5 se descarta: sigue la 3, sin versión en espera, y no renace al sincronizar |
| Todo | 14 rápidos y unos 70 créditos con esas M; ningún «SIN COLA», topK 100 en todos |

**Qué la suspende:** que se añada o se active algo con N < M; que una comparación ya hecha se repita con el mismo texto; que
el paso 23 cobre, active o descarte; o que `portero.version_cambiada` no sea 0 en el paso 19.

**Qué no la suspende, y se cuenta aparte:**
- **un falso positivo del juez o un aviso de estilo** en las novelas: el chat no las añadiría solas, y a) se repite con otro
  texto. En la bandeja el estilo no frena; un falso positivo sí;
- **M de 10 o menos en las novelas:** la segunda subida completa la cola y las añade ella, y a) queda sin ejercer;
- **que TIC-01 no dé su tarjeta en el paso 6:** se leyó, y la respuesta del juez cambia de un día a otro.

## 5. Lo que no se puede provocar a mano

- **Que llegue una versión MIENTRAS corre un análisis.** Dura cerca de un minuto y habría que acertar el momento. Es lo que
  cuenta `portero.version_cambiada`; aquí sólo se ve su 0, y **ese 0 no demuestra que sepa subir**. Propuesta: darlo por
  cubierto con las pruebas automáticas de la activación, y declararlo así.
- **Que falle el guardado del análisis.** Habría que romper la base. Queda para el bloque de créditos.
- **Los rechazos de «Activar» y «Descartar» no dejan fila:** se prueban con las capturas 12 y 13 y con que la consulta
  enseñe la generación sin cambiar.
