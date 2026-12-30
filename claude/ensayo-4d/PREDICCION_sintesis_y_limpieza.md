# La comprobación de la síntesis y de la limpieza: predicción

**La sustituye `PREDICCION_sintesis_limpieza_y_pantalla.md`** (arquitecto, 30/12/2026, 11:56): la pantalla sube a la vez y cambia los textos. No se llegó a usar.

Escrita el 30/12/2026, antes de subir el código y de empezar (arquitecto, 10:21, punto 4). No se cambia después: el resultado se añade debajo.

**De dónde se parte.** Organización del ensayo, interruptores apagados, y la comprobación de `PREDICCION_mayusculas_con_Drive.md` terminada. Geranios: activa la generación 4; en espera la 5, sin analizar («Ocho litros», o «nueve litros» si se hizo el paso C). No necesita Google: no se sincroniza en ningún paso.

**Antes de empezar:** el despliegue de Vercel terminado.

## Los pasos

| Paso | Qué se hace | Qué se tiene que ver |
|---|---|---|
| 1 | Con el usuario del ensayo, abrir la bandeja («Bandeja de revision») | Los geranios, con la etiqueta «Versión nueva» y el texto «Nueva versión pendiente de análisis» |
| 2 | Marcar sólo los geranios y pulsar «Analizar seleccionados (1)» (5 créditos) | Arriba: «1 analizado», y debajo, con el nombre del documento: «La nueva versión tiene hallazgos en el corpus y no se ha activado todavía. Revísala en la bandeja para decidir si activarla.» |
| 3 | Leer la fila | Etiqueta «Requiere decisión» y «Versión nueva con hallazgos: 1 contradicción» |
| 4 | Abrir la fila y leer el resumen, debajo del nombre del documento. **Captura** | «Hay 1 contradicción con tus documentos. Revísala antes de decidir.» |
| 5 | Bajar hasta «Resumen del análisis» | En «Recomendación»: «REVISAR» y «Se detectaron diferencias que podrían causar respuestas contradictorias. Verifica qué versión es correcta.» **No sale «Información nueva»** |
| 6 | Cerrar la ventana con «Cerrar». En Supabase, ejecutar SQL_COLA_06 y guardar la salida: es el **ANTES** | La línea del ensayo, igual en lo que sobra que la línea base de hoy |
| 7 | Abrir otra vez la fila y pulsar «Descartar versión nueva» | La ventana se cierra y los geranios desaparecen de la bandeja |
| 8 | Ejecutar SQL_COLA_06 otra vez: es el **DESPUÉS** | «SOBRAN», igual que en el ANTES. **Y el total de trozos del ensayo, 3 menos** |

**Por qué se repite SQL_COLA_06 en el paso 6.** La línea base es de antes de las sincronizaciones de hoy. Con el ANTES justo delante, la única diferencia posible es el descarte.

## Qué prueba cada cosa

- **La síntesis (paso 4).** La frase la escribe el código, y antes de esta subida no existía. La contradicción esperada es la de las contraseñas, con TIC-01.
- **La limpieza (paso 8) son dos cosas a la vez.** Con el código anterior, los 3 trozos se habrían quedado: «SOBRAN» habría subido 3 y el total no habría cambiado. **Que el total baje es el control:** sin él, un «SOBRAN» quieto no demuestra que se haya borrado nada.
- El 3 sale de los trozos medidos en una versión anterior con los mismos seis puntos. Si el troceado da otro número, vale igual: tiene que bajar el total y no subir «SOBRAN».

## En el registro de Vercel

- En el paso 2, una línea `[analyze-v2] resumen | analisis=… | contradicciones=1 | solapamientos=0 | de_indexar_a_revisar=0` o `=1`. Los dos valores valen: es 1 si la contradicción sólo la trae la memoria.
- En el paso 7, **ninguna** línea con `DESCARTE_CON_RESTOS` ni `DESCARTE_SIN_HUELLA`.

## Cuándo vale aunque no salga igual

- Si el juez encuentra algo más, cambian las cifras: «Hay N contradicciones…», con «y N solapamientos» si los hay. Vale si coinciden con las que cuenta la ventana en «Problemas detectados».

## Cuándo falla

- El resumen es otro texto, o la recomendación es INDEXAR, con contradicciones o solapamientos a la vista.
- La frase dice un número y la ventana cuenta otro.
- Sale «Información nueva» con hallazgos a la vista.
- «SOBRAN» sube, o el total de trozos no baja.
- Sale `DESCARTE_CON_RESTOS`: el motivo dice qué no se ha borrado.

**Si la versión se activa sola en el paso 2** (los geranios desaparecen de la bandeja), no hay nada que descartar: se para y se avisa.
