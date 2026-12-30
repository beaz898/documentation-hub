# El aviso de la versión en espera: predicción

Escrita el 30/12/2026, antes de subir el código y de empezar (arquitecto, 18:04, punto 3). No se cambia después: el resultado se añade debajo.

**De dónde se parte.** Organización del ensayo, interruptores apagados. Geranios: activa la generación 4, ninguna en espera, y el último texto descartado es el de «Ocho litros». **Tiene que hacerse antes del 31/12 a las 09:07**, cuando caduca el permiso de Google. No gasta créditos.

## Los pasos

| Paso | Qué se hace | Qué se tiene que ver |
|---|---|---|
| 1 | Con el despliegue terminado, abrir el chat con el usuario del ensayo y leer el acceso de la barra lateral | «Bandeja de revisión», en gris. Si hay documentos sin analizar, «N sin analizar», en amarillo |
| 2 | En el Google Doc de los geranios, cambiar «Ocho litros» por «diez litros». Esperar cinco minutos | — |
| 3 | En Doclity, «Sincronizar» | En el chat: «0 sin cambios» y «1 con nueva versión pendiente de validar» |
| 4 | Leer el acceso, **sin recargar la página**. **Captura** | «1 versión nueva por revisar», en amarillo. Si en el paso 1 decía «N sin analizar», «N sin analizar · 1 versión nueva» |
| 5 | Pulsarlo. Mirar la lista, sin marcar ni analizar nada | Los geranios, con «Nueva versión pendiente de análisis» y «Versión nueva». Ninguna otra fila con «Versión nueva» |

La versión se queda en espera, sin analizar.

## En el registro de Vercel

- «Versionado (staged g5)», con `1 versioned`, `0 staged-replaced` y `0 failed`. **No** sale «Staged REEMPLAZADO»: ahora no hay ninguna en espera a la que sustituir.
- **Ninguna** línea con `VERSIONES_EN_ESPERA_SIN_LEER`.

## Qué prueba cada cosa

- **El paso 1 es el control:** el mismo acceso, sin versión en espera, no avisa. Sin él, el paso 4 no demostraría que el aviso depende de la versión.
- **El paso 5** compara la barra con la bandeja: 1 y 1.

## Cuándo falla

- El acceso sigue como en el paso 1 después de sincronizar con «1 con nueva versión». Si al recargar sale bien, el fallo es sólo que no se actualiza solo, y se apunta.
- El número de la barra no es el de filas con «Versión nueva».
- La lista de documentos de la barra lateral sale vacía o con un error.
- Sale «TEXTO_SIN_CAMBIOS», o «1 sin cambios»: no se ha creado la versión.

## Resultado (30/12/2026, 23:57, a 31/12, 00:03): como la predicción

Código: `4dd5e71`, subido el 30/12 a las 23:29. Fuentes: el registro de Vercel, el texto de las dos pantallas copiado por el director y lo que contó. No hay capturas.

| Paso | Qué salió | Fuente |
|---|---|---|
| 1 | «Bandeja de revisión», en gris | El director |
| 2 y 3 | Sincronización a las 23:59:05. El mensaje del chat, «el que debía»; no copió el texto | El director |
| 4 | «1 versión nueva por revisar», en amarillo, sin recargar la página | El director; el texto, copiado de la pantalla |
| 5 | «1 documento pendiente»: los geranios, con «Nueva versión pendiente de análisis» y «Versión nueva». Ninguna otra fila | Copiado de la pantalla |

- **Registro:** «Versionado (staged g5)», 3 trozos; `1 versioned`, `0 staged-replaced`, `0 failed`, `0 unchanged`. En lo pegado no hay «Staged REEMPLAZADO», ni `TEXTO_SIN_CAMBIOS`, ni `VERSIONES_EN_ESPERA_SIN_LEER`.
- **La barra y la bandeja:** 1 y 1. La lista enseña los 18 documentos, y sus fragmentos suman 195, como antes.
- **Sin ver:** «N sin analizar» y «N sin analizar · 1 versión nueva». No había documentos sin analizar; sólo lo cubren las pruebas.
- **Cómo queda:** geranios con la generación 5 en espera («diez litros»), sin analizar. Sirve para lo que falta por ver, ya sin Google.
