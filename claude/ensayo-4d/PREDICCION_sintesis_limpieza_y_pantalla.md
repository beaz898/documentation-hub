# La comprobación de la síntesis, la limpieza y la pantalla: predicción

Escrita el 30/12/2026, antes de subir el código y de empezar (arquitecto, 11:56, punto 3). Sustituye a `PREDICCION_sintesis_y_limpieza.md`: la pantalla sube a la vez y cambia los textos. No se cambia después: el resultado se añade debajo.

**De dónde se parte.** Organización del ensayo, interruptores apagados, y la comprobación de `PREDICCION_mayusculas_con_Drive.md` terminada. Geranios: activa la generación 4; en espera la 5, sin analizar («Ocho litros», o «nueve litros» si se hizo el paso C). No necesita Google: no se sincroniza en ningún paso.

**Antes de empezar:** el despliegue de Vercel terminado, y la página de Doclity recargada.

**Importante:** entre los pasos 3 y 9, no recargar la bandeja. Al recargar desaparece el aviso del análisis, y el paso 9 no probaría que se borra solo. SQL_COLA_06 se ejecuta en otra pestaña.

## Los pasos

| Paso | Qué se hace | Qué se tiene que ver |
|---|---|---|
| 1 | Con el usuario del ensayo, abrir el chat y mirar la barra lateral, encima de la lista de documentos. **Captura** | El acceso «Bandeja de revisión», en gris. Si hay documentos sin analizar, dirá «N sin analizar», en amarillo, y también vale |
| 2 | Pulsarlo | Título «Bandeja de revisión» y debajo «Documentos pendientes de analizar. Selecciona los que quieras revisar y analízalos.» Los geranios, con «Versión nueva» y «Nueva versión pendiente de análisis» |
| 3 | Marcar sólo los geranios y mirar la barra de abajo. **Captura.** Después, «Analizar seleccionados (1)» (5 créditos) | En la barra: «Coste estimado: 5 créditos», «Análisis exhaustivo» y «Añadir al corpus (1)», con sus tildes y su eñe. Al acabar, arriba, un aviso: «1 analizado», y debajo, con el nombre del documento, «La nueva versión tiene hallazgos en el corpus y no se ha activado todavía. Revísala en la bandeja para decidir si activarla.» |
| 4 | Leer la fila | «Requiere decisión» y «Versión nueva con hallazgos: 1 contradicción» |
| 5 | Abrir la fila y leer el resumen, debajo del nombre del documento. **Captura** | «Hay 1 contradicción con tus documentos. Revísala antes de decidir.» |
| 6 | Bajar hasta «Resumen del análisis» | En «Recomendación»: «REVISAR» y «Se detectaron diferencias que podrían causar respuestas contradictorias. Verifica qué versión es correcta.» **No sale «Información nueva»** |
| 7 | Pulsar «Cerrar». En otra pestaña, ejecutar SQL_COLA_06 en Supabase y guardar la salida: es el **ANTES** | En la línea del ensayo, «SOBRAN 0 trozos» |
| 8 | Volver a la bandeja, sin recargar, y mirar arriba | El aviso del paso 3 sigue ahí |
| 9 | Abrir la fila y pulsar «Descartar versión nueva». **Captura** | La ventana se cierra, los geranios desaparecen de la lista y arriba queda **un solo aviso**: «La versión nueva de «…» se ha descartado. El chat sigue respondiendo con la anterior.» **El del paso 3 ya no está** |
| 10 | Ejecutar SQL_COLA_06 otra vez: es el **DESPUÉS** | «SOBRAN 0 trozos» otra vez. **Y el total de trozos del ensayo, 3 menos que en el ANTES** |

Después, pegar a Code las capturas, las dos salidas y el registro de Vercel.

## Qué prueba cada cosa

- **La síntesis (paso 5).** La frase la escribe el código, y antes de esta subida no existía. La contradicción esperada es la de las contraseñas, con TIC-01.
- **La limpieza (paso 10) son dos cosas a la vez.** Con el código anterior, los 3 trozos se habrían quedado: «SOBRAN» habría subido 3 y el total no habría cambiado. **Que el total baje es el control:** sin él, un «SOBRAN» quieto no demuestra que se haya borrado nada.
- El 3 sale de los trozos medidos en una versión anterior con los mismos seis puntos. Si el troceado da otro número, vale igual: tiene que bajar el total y no subir «SOBRAN».
- **El aviso viejo (pasos 8 y 9).** El 8 es el control: si el aviso ya no estuviera, el 9 no probaría que se borra.

## En el registro de Vercel

- En el paso 3, una línea `[analyze-v2] resumen | analisis=… | contradicciones=1 | solapamientos=0 | de_indexar_a_revisar=0` o `=1`. Los dos valores valen: es 1 si la contradicción sólo la trae la memoria.
- En el paso 9, **ninguna** línea con `DESCARTE_CON_RESTOS` ni `DESCARTE_SIN_HUELLA`.

## Cuándo vale aunque no salga igual

- Si el juez encuentra algo más, cambian las cifras: «Hay N contradicciones…», con «y N solapamientos» si los hay. Vale si coinciden con las que cuenta la ventana en «Problemas detectados».

## Cuándo falla

- El resumen es otro texto, o la recomendación es INDEXAR, con contradicciones o solapamientos a la vista.
- La frase dice un número y la ventana cuenta otro.
- Sale «Información nueva» con hallazgos a la vista.
- «SOBRAN» sube, o el total de trozos no baja.
- Sale `DESCARTE_CON_RESTOS`: el motivo dice qué no se ha borrado.
- No está el acceso a la bandeja en la barra lateral, falta el aviso del descarte, o quedan los dos avisos a la vez.

**Si la versión se activa sola en el paso 3** (los geranios desaparecen de la bandeja), no hay nada que descartar: se para y se avisa.

## Lo que se queda sin ver

- El texto de REVISAR con sólo solapamientos («Parte del contenido ya está en tus documentos. Revísalo antes de decidir.»): aquí hay una contradicción.
- El aviso de activar a mano («La versión nueva de «…» se ha activado. El chat ya responde con ella.»): aquí se descarta.
- Los mensajes de error del servidor con sus tildes: sólo salen si algo falla.
