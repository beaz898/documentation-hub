# La comprobación de las mayúsculas con Drive: predicción

Escrita el 29/12/2026, antes de subir `0de453b` y de empezar (arquitecto, 23:36, punto 2). No se cambia después: el resultado se añade debajo.

**De dónde se parte.** Organización del ensayo, interruptores apagados. Geranios: activa la generación 4 («cinco litros»); en espera la 5 («ocho litros», por deducción), analizada y retenida; descartada, «seis litros», con la huella antigua. La comprobación no toca «seis litros».

**Dónde se mira.** El registro de Vercel, líneas `[DRIVE SYNC]`. En esa carpeta sólo están los geranios. Entre cada cambio en Drive y su sincronización, cinco minutos.

| Paso | Qué se hace | Registro | Mensaje en el chat |
|---|---|---|---|
| A | «ocho litros» pasa a «Ocho litros», y sincronizar | «Staged REEMPLAZADO» y «Versionado (staged g5)» | «0 sin cambios, 1 con nueva versión pendiente de validar» |
| B | Escribir una letra, borrarla, y sincronizar | «Toque sin cambio (staged g5 intacto)» | «1 sin cambios» |
| C (opcional, 5 créditos) | «Ocho litros» pasa a «nueve litros»; analizar una vez y sincronizar enseguida | Mientras dura el análisis, «Staged REEMPLAZADO» y «Versionado (staged g5)» | «0 sin cambios, 1 con nueva versión pendiente de validar» |

**En la bandeja:**
- Tras A, la fila pasa de «Requiere decisión» a «Versión nueva», con «Nueva versión pendiente de análisis». El análisis de «ocho litros» ya no le vale.
- Tras B, la fila sigue igual que después de A.
- Tras C, el aviso «Ha llegado una versión nueva mientras se analizaba. No se ha activado: analízala.», y la fila en «Versión nueva».

**Qué prueba cada paso:**
- **A** es el que prueba el cambio: con el código anterior habría salido «Toque sin cambio» y «1 sin cambios».
- **B** prueba lo contrario: un fichero con otra fecha y el mismo texto da la misma huella que su texto guardado. **Sólo vale si sale «Toque sin cambio».** Con «1 sin cambios» y sin esa línea, lo ha saltado la fecha y no ha probado nada.
- **C** prueba el paso 7 de la comprobación anterior.

**Cuándo falla:**
- En A sale «Toque sin cambio». Si sale «1 sin cambios» sin ninguna línea, lo ha saltado la fecha: no ha fallado, y se sincroniza otra vez pasados cinco minutos.
- En B sale «Versionado». Es el fallo grave: todo cambio de fecha crearía una versión nueva.
- En cualquiera sale `HUELLAS_SIN_LEER` o «1 fallido».
