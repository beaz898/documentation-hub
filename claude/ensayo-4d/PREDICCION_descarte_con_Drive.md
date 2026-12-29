# La comprobación del descarte con Drive: predicción

Escrita el 29/12/2026, antes de subir el código y de empezar (arquitecto, 17:24, punto 3). No se cambia después: el resultado se añade debajo.

**De dónde se parte.** Organización del ensayo, interruptores apagados. Geranios: activa la generación 4 («cinco litros»); en espera la 5 («seis litros»), sin analizar. Ninguna huella de lo descartado.

**Dónde se mira.** El registro de Vercel. Las líneas de la sincronización empiezan por `[DRIVE SYNC]`. En la carpeta de Drive sólo están los geranios, así que cada sincronización habla de un documento.

| Paso | Qué se hace | Líneas `codigo=` esperadas | Mensaje de la sincronización |
|---|---|---|---|
| 1 | Analizar «seis litros» y descartarla | Ninguna | — |
| 2 | Sincronizar sin tocar nada | **Ninguna**: lo salta la fecha, sin mirar el texto. Si Google vuelve a mover la fecha, `TEXTO_SIN_CAMBIOS`, `igual_a=descartada` | 1 sin cambios |
| 3 | Escribir una letra, borrarla y sincronizar | `TEXTO_SIN_CAMBIOS`, `igual_a=descartada` | 1 sin cambios |
| 4 | «seis» pasa a «cinco» y sincronizar | `TEXTO_SIN_CAMBIOS`, `igual_a=activa` | 1 sin cambios |
| 5 | «cinco» pasa a «siete» y sincronizar | Ninguna. Sí «Versionado (staged g5)» | 0 sin cambios, 1 con nueva versión pendiente de validar |
| 6 | «siete» vuelve a «cinco» y sincronizar | `VERSION_RETIRADA`, `generacion=5`, y detrás `TEXTO_SIN_CAMBIOS`, `igual_a=activa` | 1 sin cambios |
| 7, primera sincronización | «cinco» pasa a «siete» | Ninguna. Sí «Versionado (staged g5)» | 1 con nueva versión |
| 7, durante el análisis | «siete» pasa a «ocho», «Analizar seleccionados (1)» y «Sincronizar» | Ninguna. Sí «Staged REEMPLAZADO» y «Versionado (staged g5)» | 1 con nueva versión |

**El paso 7, en la bandeja:** «Ha llegado una versión nueva mientras se analizaba. No se ha activado: analízala.», y «ocho litros» en espera, sin analizar. Sólo si llega entre guardar el análisis y activarlo sale `VERSION_CAMBIADA_AL_ACTIVAR`.

**Cuándo un paso no ha probado nada:**
- **El paso 2 no prueba la regla.** Puede pasar sólo por la fecha.
- **El paso 3 es el que la prueba.** Si no sale `TEXTO_SIN_CAMBIOS`, el fichero se ha saltado por la fecha y el paso no vale: se espera un minuto y se sincroniza otra vez. Lo mismo el 4 y el 6 con sus líneas.
- **El paso 5 es el control:** demuestra que un texto distinto sí entra. Sin él, los «no vuelve» no dicen nada.

**Cuándo falla:**
- En 2, 3 o 4 sale una versión nueva en la bandeja.
- En 5 no sale, aunque la línea sea `TEXTO_SIN_CAMBIOS`: es la dirección peligrosa.
- En 6 la pendiente sigue ahí, o sale `RETIRADA_FALLIDA`, `RETIRADA_DE_OTRA_VERSION` o `RETIRADA_CON_RESTOS`.
- En cualquiera sale `DESCARTE_SIN_HUELLA`.

**Si en el paso 1 la versión se activa sola**, no hay nada descartado: se para y se avisa.

---

# Resultado (29/12/2026, 17:36-17:54)

Del registro de Vercel que pegó el director; lectura del arquitecto (17:58), comprobada por Code línea a línea.

| Paso | Qué salió | ¿Como la predicción? |
|---|---|---|
| 1 | 17:37:07, análisis de la versión en espera (`en_espera=true`): 1 contradicción con TIC-01, ya recordada. No se activó sola. Descartada, sin `DESCARTE_SIN_HUELLA` | Sí |
| 2 | 17:38:58, 1 sin cambios, sin código | Sí: la fecha |
| 3 | 17:39:53, `TEXTO_SIN_CAMBIOS`, `igual_a=descartada` | Sí. **Es el que prueba la regla** |
| 4 | Cinco sincronizaciones sin código (17:40:04 a 17:42:39) y, a las 17:45:12, `TEXTO_SIN_CAMBIOS`, `igual_a=activa` | Sí |
| 5 | 17:46:44, «Versionado (staged g5)», 1 con nueva versión | Sí. **El control** |
| 6 | 17:51:15, `VERSION_RETIRADA`, `generacion=5`, y `TEXTO_SIN_CAMBIOS`, `igual_a=activa` | Sí |
| 7 | 17:53:26, «Versionado (staged g5)». Alrededor del análisis (17:54:16 a 17:54:34), tres sincronizaciones «sin cambios», sin código | **NO SE HA PROBADO.** No llegó ninguna versión durante el análisis |

**El arreglo del descarte queda comprobado con Drive** (pasos 1 a 6).

**El paso 7:** Google dio la fecha tarde. Lo que entró a las 17:53 ya era «ocho litros», por deducción: el texto analizado mide 1552 caracteres, lo mismo que con «seis» (una letra menos que con «siete»), y si hubiera sido «seis» habría salido `TEXTO_SIN_CAMBIOS`, `igual_a=descartada`. «Siete» no llegó a entrar en ese paso.
