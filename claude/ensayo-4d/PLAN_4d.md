# EL ENSAYO DE 4d · plan, fichas y predicción

Escrito por Code el 23/12/2026, ANTES de pulsar nada, y corregido el mismo día con el bloque del arquitecto de las 16:45.
Hasta que él revise la lista de pasos, el director no enciende ni pulsa nada.

> **⚠️ NO EMPIEZA HASTA QUE EL ARREGLO DE ESTE FALLO ESTÉ EN PRODUCCIÓN** (escrito el 23/12, sin subir:
> `lib/analysis/trozos-del-revisado.ts`). Al analizar una versión en
> espera, la ruta lee los trozos de la generación ACTIVA, o sea de la versión VIEJA (`app/api/analyze-v2/route.ts`,
> `getActiveGeneration` y `getDocumentChunks`, desde `44043be`, 21/08/2026). De ahí salen las consultas de la búsqueda y
> el texto que lee el juez; del texto nuevo salen la huella, el estilo y la comprobación de lo recordado.
> **Demostrado sin modelo:** con el texto de V3 y los trozos de V2, el enunciado del juez no contiene «ciento ochenta»; con
> los de V3, sí. Consecuencia: una versión nueva se activa sola por lo que decía la anterior. Con el fallo, d) saldría bien
> sin haber leído V2, y la contradicción de V3 no podría salir. Además, las parejas quedarían apuntadas como comparadas con
> el texto nuevo. a), b) y c) no pasan por ahí: son del chat.
> **Cómo se ve el arreglo sin depender del juez:** `SQL_COLA_03` dice en cada rápido de la bandeja de dónde salieron los
> trozos. Se predice «de la versión en espera» en todos, menos el del paso 17: «los suyos (sin versión en espera)».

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
| Sembrado | nada | nada en V1 y V2; de V3 en adelante, una frase contra TIC-01 §3 |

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
| V6 | punto 2: «**seis** litros» pasa a «**siete** litros» |
| V7 | punto 2: «**siete** litros» pasa a «**ocho** litros» |
| V8 | punto 2: «**ocho** litros» pasa a «**nueve** litros» (sólo si hace falta repetir) |

Punto 6, para copiar:

> 6. CONTRASEÑAS DE LOS EQUIPOS
> Las contraseñas de los equipos informáticos de Dentavia se cambian cada ciento ochenta días. El sistema pide el cambio al iniciar sesión.

TIC-01 §3 dice «Se cambian cada noventa días; el sistema lo pide al iniciar sesión», y es el único que habla de contraseñas.
**La frase va diluida, medido con el troceado real:** V3 son dos trozos, y el punto 6 son 167 de los 624 caracteres del
segundo, detrás de la tierra y el pulgón. Por eso no se predice en qué tanda entra TIC-01.

## 3. Los pasos del director

**Regla general:** si un paso no hace lo que dice y no trae su «si no», no repetirlo: captura, y a Code. Las capturas,
numeradas, van al arquitecto al acabar; las salidas de SQL, a Code. En esta organización no se borra nada, y «Desconectar
Google Drive» no se pulsa.

**Preparación, con los interruptores APAGADOS**
0. Cerrar todas las ventanas de Doclity con la sesión de la casa. Entrar con el usuario del ensayo y, en «Equipo» (menú de
   la izquierda), comprobar que el correo es el del ensayo. Si no lo es, «Cerrar sesión» y volver a entrar.
1. Mirar que quedan al menos 120 créditos.
2. La cuenta de Google, una que ya existe, con «Mi Drive» vacío. Por este orden:
   - **Que NO esté conectada a la Doclity de la casa:** se mira allí el correo de la conexión de Drive. *Si es la misma: parar
     y no vaciarla.* La siguiente sincronización de la casa borraría los documentos que vinieron de ese Drive.
   - **Copia, fuera de la papelera, de lo que se vaya a quitar:** Google borra la papelera a los 30 días. *Si algo está
     compartido con otras personas: parar y decirlo.*
   - **«Mi Drive» sin nada:** tampoco carpetas, accesos directos ni el PDF de bienvenida. La papelera no hace falta vaciarla, y
     «Compartido conmigo» no se toca.
   - **Que nada lo llene durante el ensayo:** ni Google Drive para ordenador, ni otra aplicación que guarde ahí.
   - Al conectar, Google da a Doclity permiso de lectura de TODO el Drive de esa cuenta.
   - Si la aplicación de Google está en modo de pruebas, la cuenta tiene que estar en su lista de usuarios de prueba.
3. En la barra lateral del chat, «Conectar Google Drive», con esa cuenta. Al volver sincroniza sola, y el mensaje tiene que ser
   exactamente éste, **sin nada detrás**: «Sincronización completada: 0 nuevos, 0 actualizados, 0 eliminados, 0 sin cambios».
   «0 nuevos» no basta: un fichero que falla o sin texto legible también lo deja en 0, y sale al final («fallido», «sin texto
   legible»). *Si dice otra cosa, o Google bloquea el acceso: parar aquí, con captura. No hay nada encendido.*
4. Ejecutar `SQL_COLA_03` en Supabase, copiada de GitHub TAL CUAL, y pegar la salida a Code. **Esperar el conforme de Code**
   sobre lo que NOR-10 ya tiene comparado (bloque 5). Sin él no se sigue.
5. En Vercel, Production: comprobar que EXISTEN `ANALYSIS_CRIBA_SOMBRA`, `ANALYSIS_PAREJA_ENTERA` y `ANALYSIS_JUDGE_MODEL`.
   Las que sean Secret no se destapan ni se reescriben. Añadir `ANALYSIS_COLA` = `1` y `ANALYSIS_BUSQUEDA_HONDA` = `100`.
   Redeploy, y esperar a «Ready».

**c) NOR-10 por la cola**
6. En el chat, subir el mismo fichero de NOR-10 del 22/12, con el mismo nombre. Sale «Duplicado exacto».
7. «Mejorar con IA» → «Reanalizar rápido». **Captura 1**, con la frase «Comparado a fondo con … documentos con indicios».
   Esa frase sólo sale si la cola ha corrido, y la cola sólo corre con `ANALYSIS_CRIBA_SOMBRA` y `ANALYSIS_PAREJA_ENTERA` a 1:
   así se sabe sin destaparlas. *Si la frase no sale: parar.* Si aparece «Seguir comparando», pulsarlo hasta que desaparezca.
8. La tarjeta de TIC-01: en esa misma ventana, Ctrl+F y escribir «TIC-01». Es la que dice «doce meses» en la cita de
   «TIC-01_politica-equipos-y-copias.md». **Captura 2**, con la tarjeta. *Si Ctrl+F no encuentra nada: captura de la lista
   entera, y se sigue.*
9. «Descartar y cerrar», y aceptar.

**b) y a) El documento nuevo, por el chat**
10. Subir `E:\Doc-Hub\claude\ensayo-4d\ENSAYO-01_prestamo-de-novelas.md`. Se abre «Informe de análisis». **Captura 3.**
11. «Mejorar con IA», sin tocar el texto. **Captura 4**, con «Seguir comparando» a la vista. No pulsarlo.
12. «Descartar y cerrar», y aceptar.
13. Subir otra vez el mismo fichero. **Captura 5:** la frase tiene que decir más documentos que en la 3.
14. «Seguir comparando», las veces que haga falta, hasta que se añada solo. **Captura 6:** el mensaje del chat.
    *Si «Seguir comparando» desaparece y no se ha añadido: hay algún aviso, aunque sea de estilo. Captura, «Descartar y
    cerrar», no añadirlo a mano, y seguir con d). La secuencia a) se repetirá otro día con otro texto.*

**d) La bandeja: una versión retenida que se acaba activando**
15. En la cuenta de Google, crear un Google Doc (no subir un fichero) llamado `ENSAYO-02 Cuidado de los geranios` y pegar V1.
16. «Sincronizar» en el chat: **1 nuevo**. *Si dice más de 1: parar.*
17. En «{n} sin analizar →» se abre la bandeja: marcar el documento, «Analizar seleccionados (1)».
18. Pulsar la fila. **Captura 7.** «Marcar como analizado».
19. Poner V2 en el Google Doc, esperar a que Google diga que está guardado, y «Sincronizar»: «1 con nueva versión pendiente
    de validar». *Si no la ve (aquí y en todos los pasos con «Sincronizar»): esperar un minuto y pulsarlo otra vez; si a la
    segunda tampoco, parar.*
20. En la bandeja, «Analizar seleccionados (1)». Queda retenida. **Captura 8:** la fila. Abrirla. **Captura 9:** la ventana.
21. «Seguir comparando» hasta que se active. **Captura 10:** lo que diga al activarse.
    *Si «Seguir comparando» desaparece y no se ha activado: la retiene un hallazgo, que será falso. Captura de la fila y de
    la ventana, y «Activar esta versión» para poder seguir. d) queda sin ejercer.*

**f) Llega otra versión con la ventana abierta**
22. Poner V3, «Sincronizar», y en la bandeja «Analizar seleccionados (1)». Sale «Requiere decisión» **en los dos casos**: con
    TIC-01 en la primera tanda («Versión nueva con hallazgos») o sin él («Versión nueva sin activar»). f) vale igual con los
    dos. No pulsar todavía «Seguir comparando». *Si no sale «Requiere decisión»: parar.*
23. Abrir la bandeja en **tres pestañas** y, en cada una, la ventana del documento. **Captura 11.**
24. En una cuarta pestaña, el chat: poner V4 en el Google Doc y «Sincronizar».
25. Sin recargar: en la pestaña 1, «Seguir comparando»; en la 2, «Activar esta versión»; en la 3, «Descartar versión nueva».
    **Capturas 12, 13 y 14:** los tres mensajes. Cerrar las tres.

**e) Los dos botones, cuando sí toca**
26. En la bandeja recargada, «Analizar seleccionados (1)» y leer la fila.
    - «Versión nueva con hallazgos»: abrirla, **captura 15**, y «Activar esta versión».
    - «Versión nueva sin activar»: abrirla y «Seguir comparando» hasta que diga «con hallazgos»; entonces, lo de arriba.
    - *Si se activa sola: TIC-01 no ha dado su contradicción. Captura del mensaje y seguir: en el paso 27, V5 se activa a mano
      en vez de descartarse, V6 es la que se descarta, y en i) se usan V7 y V8.*
27. Poner V5, «Sincronizar», «Analizar seleccionados (1)», abrir la fila y «Descartar versión nueva». **Captura 16.**
28. «Sincronizar» otra vez, sin tocar el Google Doc: no tiene que volver a salir en la bandeja.

**i) Opcional, la última: llega otra versión MIENTRAS se analiza**
29. Poner V6 y «Sincronizar». Después poner V7 y esperar a que Google diga que está guardado, SIN sincronizar.
30. Con dos pestañas, la bandeja y el chat: en la bandeja «Analizar seleccionados (1)» y, enseguida, «Sincronizar» en la otra.
    **Captura 17:** la bandeja al acabar. *Si el análisis termina antes que la sincronización, no sale el mensaje: repetir
    UNA vez, con V8 escrita y guardada antes de pulsar. Si tampoco, dejarlo.* La última versión se queda en espera, sin
    analizar; no se toca.

**Al acabar**
31. Ejecutar otra vez `SQL_COLA_03`, igual que la primera, y pegar la salida a Code.
32. En Vercel, borrar `ANALYSIS_COLA` y `ANALYSIS_BUSQUEDA_HONDA`; Redeploy. Las novelas, los geranios y la conexión se quedan.
33. Mandar las capturas, numeradas, al arquitecto.
34. **Mientras esa cuenta siga conectada a la organización del ensayo, no se vuelve a meter nada en ese Drive ni se pulsa
    «Sincronizar» allí.** Restaurar de la papelera también es meter: por eso la copia del paso 2. Desconectarla se decide
    aparte, después de la lectura de Code (arquitecto, 24/12, 08:26).

## 4. La predicción (corregida el 23/12, antes de pulsar; supone arreglado el fallo de arriba)

| Paso | Predicción |
|---|---|
| 4 | 16 documentos, todos en el corpus, 0 en espera, 0 rápidos desde el 23/12 con la cola. Bloque 5: K comparados, de 13 a 15 |
| 7 | **N 15 de M 15**, con K de antes y 15 − K en esta tanda. K se fija al leer el paso 4, antes de encender |
| 8 | TIC-01 da su tarjeta: el borrado a los doce meses (§6) contra la conservación indefinida (NOR-10 §12.5) |
| 10 | N 5 de **M 16** (acepto de 12 a 16), sin hallazgos |
| 13 | N 10: 5 de antes y 5 nuevas, ninguna repetida. El descarte no pierde lo comparado |
| 14 | con M 16, dos veces: 15 y 16. A la última se añade sola |
| 17 | N 5 de **M 17** (acepto de 13 a 17); el 17 cuenta con las novelas dentro |
| 20 | N 5 desde cero (texto nuevo), retenida sólo por pendientes = 1, `portero.version_cambiada` = 0. No se activa |
| 21 | con M 17, tres veces: 10, 15 y 17. A la última, retenida = 0, `version_cambiada` = 0 y **generación activa 2** |
| 22 | N 5, «Requiere decisión». No predigo si TIC-01 entra en esta tanda |
| 25, pestaña 1 | «El texto ha cambiado desde el último análisis…», una fila en el bloque 3 y **0 créditos** |
| 25, pestañas 2 y 3 | «Ha llegado una versión nueva mientras revisabas esta. No se ha activado» y «…descartado: analízala.» |
| 25, después | sigue la generación activa 2, con V4 en espera sin analizar |
| 26 | TIC-01 entra en alguna tanda, con una contradicción contra él. V4 se activa a mano: **generación activa 3** |
| 27 y 28 | V5 se descarta: sigue la 3, sin versión en espera, y no renace al sincronizar |
| 30 | «Ha llegado una versión nueva mientras se analizaba. No se ha activado: analízala.», `version_cambiada` = 1, sigue la 3 |
| Todo | de 14 a 17 rápidos sin i), de 70 a 85 créditos; con i), 5 más por intento. Ningún «SIN COLA», topK 100 en todos |

**K, y lo del 22/12.** Las parejas de los rápidos del 22/12 CUENTAN: se apuntan con la criba en sombra encendida, haya cola
o no (`alPrepararLasParejas`, `pipeline.ts`), y la cola no mira de qué rápido salieron (`leerLasFilas`). Aquel día leyó el
rerank, seis como mucho por análisis, y buscó con 100 y con 50: pudo leer FIN-01 o TIC-01, que son los dos nuevos. Si leyó
TIC-01 y no encontró nada, la cola lo da por comparado, no lo vuelve a leer y **la tarjeta del paso 8 no saldrá**. Lo dice el
bloque 5; en las pantallas del 22/12 no hay ninguna tarjeta de TIC-01.

**K = 13, FIJADO ANTES DE ENCENDER** (salida del paso 4 pegada por el director; Code, 24/12/2026, 09:13). Faltan FIN-01 y TIC-01, los dos
que no constan comparados con lo de hoy. El paso 7 queda en **N 15 de M 15: 13 de antes y 2 en esta tanda,
FIN-01 y TIC-01**, sin «Seguir comparando». La tarjeta del paso 8 puede salir. El resto del paso 4 salió como se predijo.

**Qué la suspende:** que se añada o se active algo con N < M; que una comparación ya hecha se repita con el mismo texto; que
el paso 25 cobre, active o descarte; que un rápido de una versión en espera no diga «trozos: de la versión en espera»; o que `portero.version_cambiada` no sea 0 en el paso 21.

**Qué no la suspende, y se cuenta aparte:**
- **un falso positivo del juez o un aviso de estilo** en las novelas: a) se repite con otro texto. En la bandeja el estilo no
  frena; un falso positivo sí;
- **M de 10 o menos en las novelas:** la segunda subida completa la cola y las añade ella, y a) queda sin ejercer;
- **que TIC-01 no dé su tarjeta** en el paso 8 o en el 26: la respuesta del juez cambia de un día a otro.

## 5. Lo que no se puede provocar a mano

- **Que falle el guardado del análisis.** Habría que romper la base. Queda para el bloque de créditos.
- **Los rechazos de «Activar» y «Descartar» no dejan fila:** se prueban con las capturas 13 y 14 y con que la consulta
  enseñe la generación sin cambiar.

**Corregido: que llegue una versión MIENTRAS corre un análisis sí se puede provocar** (secuencia i, arquitecto, 16:45). Nada
lo impide: la sincronización sólo mira el candado de subidas, que no frena a quien lo tiene, y no mira el de análisis
(`app/api/drive/sync/route.ts`). Lo único incierto es que la sincronización termine antes que el análisis.
