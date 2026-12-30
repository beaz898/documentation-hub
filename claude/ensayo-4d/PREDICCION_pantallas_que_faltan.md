# Las pantallas que faltan por ver: predicción

Escrita el 31/12/2026, antes de subir el código y de empezar (arquitecto, 00:13, punto 2). No se cambia después: el resultado se añade debajo.

**Cuándo.** Después de subir `8147b09`, `b6dbb99` y `1fbcfdf`, con el despliegue terminado. Sin prisa: no necesita Google. **Cuesta 5 créditos.**

**De dónde se parte.** Organización del ensayo, interruptores apagados. Geranios: activa la generación 4; en espera la 5 («diez litros»), sin analizar.

**Importante:** entre los pasos 4 y 9 no se recarga la página. Al recargar desaparece el aviso del análisis, y no se probaría que se borra solo.

## Los pasos

| Paso | Dónde se pulsa | Qué se tiene que ver | Si no se ve |
|---|---|---|---|
| 1 | En Doclity, con el usuario del ensayo, abrir el chat y recargar con F5. Mirar la barra de la izquierda, debajo de «Documentos» | «1 versión nueva por revisar», en amarillo | Parar y decir qué pone |
| 2 | Pulsar ese mismo texto | «Bandeja de revisión», y la fila de los geranios con «Nueva versión pendiente de análisis» y «Versión nueva» | Parar y decir qué filas salen |
| 3 | Marcar la casilla de los geranios. No pulsar nada más. Mirar la barra que sale abajo. **Captura 1** | «1 seleccionado»; «Coste estimado: 5 créditos · Disponibles: …»; debajo, una línea que empieza por «Exhaustivo: 30 créditos». Tres botones: «Analizar seleccionados (1)», «Análisis exhaustivo» y «Añadir al corpus (1)». **Con sus tildes y su eñe** | Captura igualmente, y seguir |
| 4 | En esa barra, «Analizar seleccionados (1)». Esperar a que acabe, un minuto o dos | Arriba, un aviso amarillo: «1 analizado», y debajo «ENSAYO-02 Cuidado de los geranios: La nueva versión tiene hallazgos en el corpus y no se ha activado todavía. Revísala en la bandeja para decidir si activarla.» **Captura 2** | Si los geranios han desaparecido de la lista, parar: se ha activado sola. Si el aviso dice «con error», parar |
| 5 | Pulsar la fila de los geranios | Se abre «Informe de análisis». El resumen dice «Hay 1 contradicción con tus documentos. Revísala antes de decidir.», o la misma frase con otras cuentas | Captura y parar |
| 6 | En esa ventana, bajar hasta «Resumen del análisis». **Captura 3** | «Recomendación» y «REVISAR». **No está el apartado «Información nueva»** | Captura, y seguir |
| 7 | Abajo del todo, «Cerrar» | La lista, con los geranios en «Requiere decisión» | Decir qué pone |
| 8 | No pulsar nada. Mirar arriba. **Captura 4** | **El aviso «1 analizado» del paso 4 sigue ahí** | Apuntar «no estaba», y seguir |
| 9 | Pulsar otra vez la fila y, abajo, «Activar esta versión» | La ventana se cierra. Arriba, **un solo aviso, verde**: «La versión nueva de «ENSAYO-02 Cuidado de los geranios» se ha activado. El chat ya responde con ella.» **El de «1 analizado» ya no está.** Debajo, «No hay documentos por revisar». **Captura 5** | Captura de lo que salga. No pulsar otra vez |
| 10 | Volver al chat y mirar el acceso del paso 1 | «Bandeja de revisión», en gris | Recargar con F5 una vez y decir si cambia |
| 11 | En el chat, preguntar: «¿Qué capacidad tiene la regadera de los geranios?» (1 crédito) | Diez litros | Copiar la respuesta |

Al acabar: las capturas, la respuesta del chat y el registro de Vercel, a Code. Con el paso 11 son **6 créditos** en total.

**No se pulsa:** «Análisis exhaustivo», «Añadir al corpus», «Descartar versión nueva», «Desconectar Google Drive» ni «Reparar».

## Qué prueba cada cosa

- **El paso 8 es el control del 9.** Sin ver el aviso viejo justo antes, que después no esté no demuestra que se borra solo. Es lo que faltó el 30/12.
- **El paso 11** comprueba que lo que dice el aviso es verdad: el chat responde con la versión nueva.
- **`b6dbb99`** (la barra cuenta primero las versiones nuevas) sólo cambia lo que se ve con un documento **sin analizar** y con versión en espera, y aquí no hay ninguno. Los pasos 1 y 10 comprueban que lo demás sigue igual; el caso nuevo lo cubren sólo las pruebas.

## En el registro de Vercel

- Paso 4: `[analyze-v2] resumen | … | contradicciones=1 | …`, con los solapamientos que haya. Vale otra cuenta si coincide con la ventana.
- Paso 9: ninguna línea con `APROBACION_DE_OTRA_VERSION` ni «swap fallo al aprobar».

## Lo que NO puede salir con este texto

- **«Información nueva».** Sólo se enseña sin contradicciones ni solapamientos, y el punto 6 de los geranios choca con TIC-01 (contraseñas: ciento ochenta días contra noventa). Haría falta otro texto y otros 5 créditos.
- **REVISAR con sólo solapamientos** («Parte del contenido ya está en tus documentos. Revísalo antes de decidir.»): por lo mismo.

Los dos se quedan sin ver.

## Cuándo falla

- Falta una tilde o una eñe en la barra de abajo.
- Tras activar quedan los dos avisos, o ninguno.
- El acceso de la barra lateral sigue en amarillo después de recargar.
- El chat contesta con otra cifra que no es diez.
