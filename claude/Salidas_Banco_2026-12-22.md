# Salidas del banco de afirmaciones y de «Profundidad», 22/12/2026: la única copia

*Archivadas el 22/12/2026 por decisión del arquitecto (22/12, 13:40, punto 1): el orden por frases queda para DESPUÉS
del MVP, y lo medido hoy se guarda entero. Fuente: el texto que pegó el director en la conversación con Code, sacado de
la transcripción. Las salidas están copiadas LITERALES, sin tocar una coma, porque son evidencia.*

- **Cotejo**: cada salida lleva el sha256 del texto tal como queda dentro de su bloque (saltos LF, sin salto final). Se
  dan los 16 primeros hexadecimales.
- **Horas**: «pegada» es la hora del mensaje del director en la transcripción, en hora de Madrid. La hora de cada
  medida es su campo `cuando`, cuando lo tiene.
- **Las huellas del banco** con que se hicieron todas las pasadas de hoy son `f873f924d42f8cd4` para extraer
  (`HUELLA_DE_EXTRAER`, el sha256 de `ENUNCIADO_DE_EXTRAER`, `lib/fase2-sombra/afirmaciones/extraer.ts:58`) y
  `8275083890155485` para leer.
- **Lo que se lee de ellas** está en `claude/Predicciones_34_Conflicto_Normativo.md`, en tres secciones: la segunda
  ronda y la Profundidad (22/12, 11:54), la repetición (22/12, 12:35) y lo archivado del banco (22/12, 13:40).
- **No están aquí**: las salidas de `SQL_COLA_01` del 21/12, que se leyeron en el mismo fichero (21/12, 17:56).

| # | Qué es | Pegada | `cuando` | Líneas | Huella |
|---|---|---|---|---|---|
| 1 | La segunda ronda del banco: una pasada de NOR-10, extraer con su asunto | 22/12 11:11 | no lo lleva | 117 | `94ba363f497d8b0b` |
| 2 | «Profundidad» desde NOR-11 (sin modelo) | 22/12 11:11 | 22/12 10:51:14 | 645 | `e5d7829ab71f55b2` |
| 3 | «Profundidad» desde NOR-10 (sin modelo) | 22/12 11:11 | 22/12 10:51:42 | 501 | `28db06168ef8659f` |
| 4 | Las tres pasadas de NOR-11 y NOR-10, la de la mañana (la tercera falló por saldo agotado) | 22/12 11:11 | 22/12 11:03:21 | 6330 | `6fe29deb662ad428` |
| 5 | El registro de Vercel de la tercera pasada fallida (`[anthropic 400 body]`) | 22/12 11:43 | no lo lleva | 851 | `4b0ba197357a52e5` |
| 6 | La repetición de las tres pasadas | 22/12 12:32 | 22/12 12:32:27 | 6823 | `bd109a067c0140d2` |

---

## 1 · La segunda ronda del banco: una pasada de NOR-10, extraer con su asunto: salida literal

Pegada 22/12 11:11 · `cuando` no lo lleva · 117 líneas · huella `94ba363f497d8b0b`

````
{
  "estadoHttp": 200,
  "medida": "LAS AFIRMACIONES EN EL BANCO, SEGUNDA RONDA, una pasada de NOR-10, organización ensayo: extraer con su asunto (claude-haiku-5-5, esfuerzo medium, partes de 8000 caracteres, la vacía se reintenta una vez), embeber frase y asunto como 'passage', buscar de 3 maneras con las reglas 5, 10, 20, mutua, y leer la unión por niveles (claude-haiku-5-5, esfuerzo low, lotes de 20, 20 a la vez)",
  "analizado": "NOR-10",
  "ensayo": "sin llamar al modelo y sin embeber",
  "huellas": {
    "extraer": "f873f924d42f8cd4",
    "leer": "8275083890155485"
  },
  "documentos": {
    "cuantos": 16,
    "partes": 34,
    "detalle": [
      {
        "codigo": "RRHH-09",
        "trozos": 4,
        "caracteres": 4173,
        "partes": 1
      },
      {
        "codigo": "OPE-18",
        "trozos": 3,
        "caracteres": 3018,
        "partes": 1
      },
      {
        "codigo": "CLI-01",
        "trozos": 8,
        "caracteres": 5872,
        "partes": 1
      },
      {
        "codigo": "NOR-10",
        "trozos": 67,
        "caracteres": 66669,
        "partes": 10
      },
      {
        "codigo": "CLI-12",
        "trozos": 55,
        "caracteres": 55027,
        "partes": 8
      },
      {
        "codigo": "CLI-13",
        "trozos": 11,
        "caracteres": 9797,
        "partes": 2
      },
      {
        "codigo": "OPE-16",
        "trozos": 3,
        "caracteres": 3288,
        "partes": 1
      },
      {
        "codigo": "RRHH-05",
        "trozos": 3,
        "caracteres": 1651,
        "partes": 1
      },
      {
        "codigo": "RRHH-10",
        "trozos": 3,
        "caracteres": 3216,
        "partes": 1
      },
      {
        "codigo": "OPE-01",
        "trozos": 4,
        "caracteres": 2487,
        "partes": 1
      },
      {
        "codigo": "WEB-01",
        "trozos": 2,
        "caracteres": 2204,
        "partes": 1
      },
      {
        "codigo": "CLI-21",
        "trozos": 3,
        "caracteres": 2632,
        "partes": 1
      },
      {
        "codigo": "OPE-17",
        "trozos": 3,
        "caracteres": 2918,
        "partes": 1
      },
      {
        "codigo": "TIC-01",
        "trozos": 3,
        "caracteres": 2824,
        "partes": 1
      },
      {
        "codigo": "FIN-01",
        "trozos": 3,
        "caracteres": 3127,
        "partes": 1
      },
      {
        "codigo": "NOR-11",
        "trozos": 15,
        "caracteres": 14676,
        "partes": 2
      }
    ]
  },
  "enunciados": {
    "extraer": "Eres un lector de documentos de una empresa. Abajo va una parte de un documento, en trozos numerados.\nSaca TODAS las afirmaciones que llevan un dato o una regla: plazos, frecuencias, cantidades, temperaturas, tiempos, quién hace algo, dónde se hace, obligaciones y prohibiciones.\nCada afirmación es UNA frase corta que se entiende sola, sin el resto del documento: lleva su sujeto y su ámbito («Los albaranes de retirada de residuos se guardan dos años», no «Se guardan dos años»).\nCopia el dato tal como está en el texto, sin redondearlo ni cambiarlo. No inventes nada, no opines y no juntes en una afirmación cosas de trozos distintos.\nLas frases sin dato ni regla (presentaciones, títulos, explicaciones generales) no se sacan.\nCada afirmación lleva además su ASUNTO: de qué habla, en pocas palabras, SIN el valor y SIN la negación («punto de retirada centralizado de los residuos», «conservación de los registros de esterilización», «ciclo de esterilización en autoclave»).\nResponde SÓLO con JSON, sin nada más: {\"afirmaciones\":[{\"trozo\":<número del trozo del que sale>,\"texto\":\"<la afirmación>\",\"asunto\":\"<su asunto>\"}]}",
    "leer": "Eres un lector de documentos de una empresa. Cada pareja junta dos afirmaciones sacadas de dos documentos distintos de la misma empresa.\nMarca una pareja sólo si las dos hablan del MISMO asunto y dan un dato o una regla INCOMPATIBLE: no se pueden cumplir las dos a la vez.\nNo la marques si hablan de asuntos distintos aunque se parezcan, si dicen lo mismo, o si una sólo añade algo que la otra no dice.\nResponde SÓLO con JSON, sin nada más, con una entrada por cada pareja: {\"parejas\":[{\"pareja\":<número>,\"choque\":true|false}]}"
  },
  "primerPrompt": "Eres un lector de documentos de una empresa. Abajo va una parte de un documento, en trozos numerados.\nSaca TODAS las afirmaciones que llevan un dato o una regla: plazos, frecuencias, cantidades, temperaturas, tiempos, quién hace algo, dónde se hace, obligaciones y prohibiciones.\nCada afirmación es UNA frase corta que se entiende sola, sin el resto del documento: lleva su sujeto y su ámbito («Los albaranes de retirada de residuos se guardan dos años», no «Se guardan dos años»).\nCopia el dato tal como está en el texto, sin redondearlo ni cambiarlo. No inventes nada, no opines y no juntes en una afirmación cosas de trozos distintos.\nLas frases sin dato ni regla (presentaciones, títulos, explicaciones generales) no se sacan.\nCada afirmación lleva además su ASUNTO: de qué habla, en pocas palabras, SIN el valor y SIN la negación («punto de retirada centralizado de los residuos», «conservación de los registros de esterilización», «ciclo de esterilización en autoclave»).\nResponde SÓLO con JSON, sin nada más: {\"afirmaciones\":[{\"trozo\":<número del trozo del que sale>,\"texto\":\"<la afirmación>\",\"asunto\":\"<su asunto>\"}]}\n\nDocumento: «NOR-10_protocolo-esterilizacion-instrumental»\n\n=== TROZO 0 ===\n__DENTAVIA CLÍNICAS DENTALES__\n\nChamberí · Salamanca · Retiro\n\nNOR-10 · Protocolo de Esterilización de Instrumental\n\n*Normativa Interna · Área Clínica y Calidad*\n\n__Código del documento__\n\nNOR-10\n\n__Versión__\n\n3.0\n\n__Fecha de última revisión__\n\n# 14 de enero de 2026\n\n__Departamento emisor__\n\nDirección de Operaciones · Área Clínica\n\n__Ámbito de aplicación__\n\nClínicas Dentavia Chamberí, Salamanca y Retiro\n\n__Sustituye a__\n\nNOR-10 v2.4 (agosto de 2023)\n\n=== TROZO 1 ===\n# 1. Objeto y alcance\n\nEl presente protocolo establece el procedimiento normalizado de trabajo para la limpieza, desinfección, empaquetado, esterilización, trazabilidad y almacenaje del instrumental dental reutilizable empleado en las clínicas de la red Dentavia. Su finalidad es garantizar que todo instrumental que entra en contacto con mucosas, tejido óseo o torrente sanguíneo del paciente llega a la consulta en condiciones de esterilidad verificable, minimizando el riesgo de infección cruzada entre pacientes y entre pacientes y personal clínico.\n\nEl protocolo es de obligado cumplimiento para todo el personal clínico y auxiliar de las tres clínicas de la red (Chamberí, Salamanca y Retiro), independientemente de su categoría profesional o de si el instrumental procesado pertenece a la propia clínica o ha sido prestado temporalmente por otra unidad de la red. Aplica a instrumental de mano, piezas de mano y contraángulos, instrumental de cirugía e implantología, e instrumental de ortodoncia reutilizable. Queda fuera de alcance el material de un solo uso, que se rige por el protocolo NOR-04 de gestión de residuos sanitarios.\n\nEste documento debe leerse conjuntamente con CLI-02 (Control de infecciones), CLI-12 (Manual de calidad de la clínica) y NOR-04 (Gestión de residuos sanitarios). En caso de duda sobre la aplicación de un punto concreto, el personal debe consultar a su responsable de área antes de improvisar una solución no contemplada en este protocolo.\n\n=== TROZO 2 ===\n# 2. Responsables\n\nLa correcta ejecución de este protocolo depende de una cadena de responsabilidades clara, que se detalla a continuación por rol.\n\n## 2.1. Responsable último del cumplimiento\n\nEl responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente. Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.\n\nEl Director Clínico puede delegar funciones operativas del día a día en el personal auxiliar de esterilización, pero la responsabilidad última —incluida la firma de los registros de auditoría trimestral y la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura.\n\n## 2.2. Personal auxiliar de esterilización\n\n=== TROZO 3 ===\n# 2. Responsables\n\n## 2.2. Personal auxiliar de esterilización\n\nEl personal auxiliar de clínica es responsable de la ejecución material de las etapas de limpieza, empaquetado, carga y descarga del autoclave, y cumplimentación de los registros diarios. Debe haber completado la formación descrita en el apartado 15 antes de operar el autoclave sin supervisión.\n\n## 2.3. Personal clínico\n\nEl personal clínico (odontólogos, higienistas, implantólogos, ortodoncistas) es responsable de depositar el instrumental usado en la zona sucia siguiendo el procedimiento de recepción descrito en el apartado 4, y de comunicar de inmediato cualquier incidencia observada en el instrumental devuelto (piezas dañadas, manchas persistentes, envases rotos) al personal auxiliar de esterilización.\n\n## 2.4. Coordinador de Calidad\n\n=== TROZO 4 ===\n# 2. Responsables\n\n## 2.4. Coordinador de Calidad\n\nCada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.\n\n## 2.5. Dirección de Operaciones\n\nDirección de Operaciones, a nivel de red, es responsable de mantener actualizado este protocolo, de coordinar la formación descrita en el apartado 15 de forma homogénea entre las tres clínicas, y de gestionar la relación con los proveedores de equipos de esterilización y servicio técnico. Dirección de Operaciones no interviene en la operativa diaria de ninguna clínica concreta, pero sí en la decisión de invertir en nuevos equipos o de retirar definitivamente un autoclave que acumule incidencias recurrentes.\n\n=== TROZO 5 ===\n# 3. Definiciones y terminología\n\nA efectos de este protocolo se establecen las siguientes definiciones, alineadas con la terminología habitual en esterilización sanitaria en España:\n\n- Limpieza: proceso físico o físico-químico de eliminación de suciedad visible e invisible (materia orgánica, restos de cemento, sangre) de la superficie del instrumental, previo a cualquier proceso de desinfección o esterilización.\n- Desinfección: proceso que reduce el número de microorganismos viables a un nivel que no compromete la seguridad, sin garantizar la eliminación de esporas.\n- Esterilización: proceso físico que elimina o destruye todas las formas de vida microbiana, incluidas las esporas bacterianas, hasta un nivel de garantía de esterilidad (SAL) de 10⁻⁶.\n- Autoclave clase B: esterilizador de vapor de agua saturado con ciclo de prevacío fraccionado, apto para procesar carga porosa, cuerpos huecos e instrumental empaquetado, conforme a la norma UNE-EN 13060.\n- Indicador biológico: dispositivo que contiene una población conocida de esporas de Geobacillus stearothermophilus, usado para verificar de forma directa la letalidad microbiológica de un ciclo de esterilización.\n\n=== TROZO 6 ===\n# 3. Definiciones y terminología\n\niológico: dispositivo que contiene una población conocida de esporas de Geobacillus stearothermophilus, usado para verificar de forma directa la letalidad microbiológica de un ciclo de esterilización.\n- Indicador químico: dispositivo que cambia de color al alcanzar determinados parámetros físicos del ciclo (temperatura, tiempo, presencia de vapor), sin verificar por sí solo la letalidad microbiológica.\n- Trazabilidad: capacidad de reconstruir, para cada paquete esterilizado, el ciclo concreto de autoclave, la fecha, el operador y el paciente en el que finalmente se utilizó el instrumental.\n- Caducidad de esterilidad: periodo máximo durante el cual un paquete esterilizado se considera estéril, siempre que el envase permanezca íntegro y las condiciones de almacenaje sean las descritas en el apartado 13.\n- Zona sucia: área física del gabinete de esterilización destinada exclusivamente a la recepción y limpieza inicial de instrumental contaminado, con acceso y circulación separados de la zona limpia.\n- Zona limpia: área destinada al empaquetado, carga del autoclave y almacenaje del material ya esterilizado, en la que no puede introducirse instrumental sin procesar bajo ningún concepto."
}
````

---

## 2 · «Profundidad» desde NOR-11 (sin modelo): salida literal

Pegada 22/12 11:11 · `cuando` 22/12 10:51:14 · 645 líneas · huella `e5d7829ab71f55b2`

````
{
  "estadoHttp": 200,
  "medida": "LA PROFUNDIDAD DESDE NOR-11, sin modelo, organización ensayo: 15 consultas con los vectores guardados, topK 190, filtro del corpus; el rápido de la subida del chat",
  "cuando": "2026-12-22T09:51:14.005Z",
  "rapido": "2026-12-21T16:39:55.733432+00:00",
  "origenDelRapido": "la subida del chat",
  "vectoresDelNamespace": 190,
  "topK": 190,
  "control": {
    "controles": [
      {
        "hipotesis": "con_propios",
        "reproducidas": 15,
        "de": 15,
        "primerasQueNo": []
      },
      {
        "hipotesis": "sin_propios",
        "reproducidas": 3,
        "de": 15,
        "primerasQueNo": [
          0,
          1,
          3,
          4,
          5,
          6,
          8,
          9,
          10,
          11
        ]
      }
    ],
    "elegida": "con_propios"
  },
  "controlDeM": {
    "guardada": 10,
    "calculada": 10,
    "reproduce": true
  },
  "duracionMs": 2530,
  "m": [
    {
      "simulacion": "hoy",
      "porProfundidad": [
        {
          "k": 25,
          "m": 10,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "FIN-01"
          ]
        },
        {
          "k": 50,
          "m": 12,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "FIN-01"
          ]
        },
        {
          "k": 100,
          "m": 13,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01"
          ]
        }
      ]
    },
    {
      "simulacion": "sin la copia de NOR-11 en el índice",
      "porProfundidad": [
        {
          "k": 25,
          "m": 11,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "FIN-01"
          ]
        },
        {
          "k": 50,
          "m": 13,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01"
          ]
        },
        {
          "k": 100,
          "m": 13,
          "documentos": [
            "NOR-10",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01"
          ]
        }
      ]
    },
    {
      "simulacion": "sin NOR-10 en el índice (como el 20/12)",
      "porProfundidad": [
        {
          "k": 25,
          "m": 10,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "FIN-01"
          ]
        },
        {
          "k": 50,
          "m": 12,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01"
          ]
        },
        {
          "k": 100,
          "m": 14,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01",
            "WEB-01",
            "TIC-01"
          ]
        }
      ]
    },
    {
      "simulacion": "sin NOR-10 ni la copia de NOR-11",
      "porProfundidad": [
        {
          "k": 25,
          "m": 12,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01"
          ]
        },
        {
          "k": 50,
          "m": 13,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01",
            "WEB-01"
          ]
        },
        {
          "k": 100,
          "m": 14,
          "documentos": [
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-17",
            "RRHH-10",
            "OPE-18",
            "RRHH-09",
            "CLI-01",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "FIN-01",
            "WEB-01",
            "TIC-01"
          ]
        }
      ]
    }
  ],
  "huecos": [
    {
      "codigo": "OPE-16",
      "mejor": {
        "consulta": 0,
        "puesto": 28,
        "trozo": 0,
        "score": 0.872659564,
        "delPuesto25": 0.876548
      },
      "delPuesto25": 0.876548,
      "ocupantes": [
        {
          "codigo": "NOR-11 (la copia del corpus)",
          "trozos": 6,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "NOR-10",
          "trozos": 5,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-12",
          "trozos": 4,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-13",
          "trozos": 4,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "RRHH-09",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-18",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-01",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "RRHH-10",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-21",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-17",
          "trozos": 1,
          "deOtraGeneracion": 0
        }
      ]
    },
    {
      "codigo": "RRHH-05",
      "mejor": {
        "consulta": 0,
        "puesto": 39,
        "trozo": 2,
        "score": 0.863479316,
        "delPuesto25": 0.876548
      },
      "delPuesto25": 0.876548,
      "ocupantes": [
        {
          "codigo": "NOR-11 (la copia del corpus)",
          "trozos": 6,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "NOR-10",
          "trozos": 5,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-12",
          "trozos": 4,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-13",
          "trozos": 4,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "RRHH-09",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-18",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-01",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "RRHH-10",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-21",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-17",
          "trozos": 1,
          "deOtraGeneracion": 0
        }
      ]
    },
    {
      "codigo": "OPE-01",
      "mejor": {
        "consulta": 1,
        "puesto": 55,
        "trozo": 0,
        "score": 0.873130322,
        "delPuesto25": 0.886697829
      },
      "delPuesto25": 0.886697829,
      "ocupantes": [
        {
          "codigo": "NOR-11 (la copia del corpus)",
          "trozos": 10,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "NOR-10",
          "trozos": 5,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-13",
          "trozos": 4,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-12",
          "trozos": 2,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-18",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-01",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-21",
          "trozos": 1,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "OPE-17",
          "trozos": 1,
          "deOtraGeneracion": 0
        }
      ]
    }
  ],
  "costeEnPinecone": {
    "nota": "unidades de lectura que dice la respuesta de cada consulta; el precio por unidad es el del plan de Pinecone",
    "porProfundidad": [
      {
        "k": 25,
        "consultas": 15,
        "unidadesDeLectura": 15,
        "sinDato": 0
      },
      {
        "k": 50,
        "consultas": 15,
        "unidadesDeLectura": 15,
        "sinDato": 0
      },
      {
        "k": 100,
        "consultas": 15,
        "unidadesDeLectura": 15,
        "sinDato": 0
      }
    ],
    "deEstaMedida": {
      "consultas": 15,
      "unidadesDeLectura": 15,
      "sinDato": 0
    }
  },
  "porDocumento": [
    {
      "codigo": "NOR-10",
      "mejor": {
        "consulta": 0,
        "puesto": 2,
        "trozo": 0,
        "score": 0.961776376,
        "delPuesto25": 0.876548
      }
    },
    {
      "codigo": "CLI-13",
      "mejor": {
        "consulta": 8,
        "puesto": 2,
        "trozo": 6,
        "score": 0.949793756,
        "delPuesto25": 0.885432601
      }
    },
    {
      "codigo": "CLI-21",
      "mejor": {
        "consulta": 7,
        "puesto": 2,
        "trozo": 1,
        "score": 0.927983105,
        "delPuesto25": 0.87568295
      }
    },
    {
      "codigo": "CLI-12",
      "mejor": {
        "consulta": 0,
        "puesto": 3,
        "trozo": 0,
        "score": 0.947426,
        "delPuesto25": 0.876548
      }
    },
    {
      "codigo": "CLI-01",
      "mejor": {
        "consulta": 1,
        "puesto": 4,
        "trozo": 0,
        "score": 0.926869,
        "delPuesto25": 0.886697829
      }
    },
    {
      "codigo": "OPE-17",
      "mejor": {
        "consulta": 8,
        "puesto": 4,
        "trozo": 0,
        "score": 0.937371433,
        "delPuesto25": 0.885432601
      }
    },
    {
      "codigo": "FIN-01",
      "mejor": {
        "consulta": 9,
        "puesto": 7,
        "trozo": 2,
        "score": 0.898112774,
        "delPuesto25": 0.881056905
      }
    },
    {
      "codigo": "RRHH-09",
      "mejor": {
        "consulta": 9,
        "puesto": 13,
        "trozo": 2,
        "score": 0.887226045,
        "delPuesto25": 0.881056905
      }
    },
    {
      "codigo": "RRHH-10",
      "mejor": {
        "consulta": 0,
        "puesto": 13,
        "trozo": 0,
        "score": 0.893271685,
        "delPuesto25": 0.876548
      }
    },
    {
      "codigo": "OPE-18",
      "mejor": {
        "consulta": 1,
        "puesto": 14,
        "trozo": 0,
        "score": 0.899552524,
        "delPuesto25": 0.886697829
      }
    },
    {
      "codigo": "OPE-16",
      "mejor": {
        "consulta": 0,
        "puesto": 28,
        "trozo": 0,
        "score": 0.872659564,
        "delPuesto25": 0.876548
      }
    },
    {
      "codigo": "RRHH-05",
      "mejor": {
        "consulta": 0,
        "puesto": 39,
        "trozo": 2,
        "score": 0.863479316,
        "delPuesto25": 0.876548
      }
    },
    {
      "codigo": "OPE-01",
      "mejor": {
        "consulta": 1,
        "puesto": 55,
        "trozo": 0,
        "score": 0.873130322,
        "delPuesto25": 0.886697829
      }
    },
    {
      "codigo": "WEB-01",
      "mejor": {
        "consulta": 4,
        "puesto": 116,
        "trozo": 1,
        "score": 0.84242487,
        "delPuesto25": 0.87315625
      }
    },
    {
      "codigo": "TIC-01",
      "mejor": {
        "consulta": 12,
        "puesto": 144,
        "trozo": 1,
        "score": 0.832517803,
        "delPuesto25": 0.873488903
      }
    }
  ]
}
````

---

## 3 · «Profundidad» desde NOR-10 (sin modelo): salida literal

Pegada 22/12 11:11 · `cuando` 22/12 10:51:42 · 501 líneas · huella `28db06168ef8659f`

````
{
  "estadoHttp": 200,
  "medida": "LA PROFUNDIDAD DESDE NOR-10, sin modelo, organización ensayo: 67 consultas con los vectores guardados, topK 190, filtro del corpus; el rápido de la subida del chat",
  "cuando": "2026-12-22T09:51:42.408Z",
  "rapido": "2026-12-21T16:49:10.28789+00:00",
  "origenDelRapido": "la subida del chat",
  "vectoresDelNamespace": 190,
  "topK": 190,
  "control": {
    "controles": [
      {
        "hipotesis": "con_propios",
        "reproducidas": 67,
        "de": 67,
        "primerasQueNo": []
      },
      {
        "hipotesis": "sin_propios",
        "reproducidas": 6,
        "de": 67,
        "primerasQueNo": [
          1,
          2,
          3,
          5,
          6,
          7,
          8,
          9,
          10,
          11
        ]
      }
    ],
    "elegida": "con_propios"
  },
  "controlDeM": {
    "guardada": 13,
    "calculada": 13,
    "reproduce": true
  },
  "duracionMs": 3590,
  "m": [
    {
      "simulacion": "hoy",
      "porProfundidad": [
        {
          "k": 25,
          "m": 13,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "WEB-01"
          ]
        },
        {
          "k": 50,
          "m": 14,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "OPE-01",
            "RRHH-05",
            "WEB-01",
            "FIN-01"
          ]
        },
        {
          "k": 100,
          "m": 14,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "WEB-01",
            "FIN-01"
          ]
        }
      ]
    },
    {
      "simulacion": "sin la copia de NOR-10 en el índice",
      "porProfundidad": [
        {
          "k": 25,
          "m": 14,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "OPE-01",
            "RRHH-05",
            "WEB-01",
            "FIN-01"
          ]
        },
        {
          "k": 50,
          "m": 14,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "WEB-01",
            "FIN-01"
          ]
        },
        {
          "k": 100,
          "m": 15,
          "documentos": [
            "NOR-11",
            "CLI-12",
            "CLI-13",
            "CLI-21",
            "OPE-18",
            "OPE-17",
            "RRHH-10",
            "CLI-01",
            "RRHH-09",
            "OPE-16",
            "RRHH-05",
            "OPE-01",
            "WEB-01",
            "FIN-01",
            "TIC-01"
          ]
        }
      ]
    }
  ],
  "huecos": [
    {
      "codigo": "FIN-01",
      "mejor": {
        "consulta": 51,
        "puesto": 39,
        "trozo": 2,
        "score": 0.877271175,
        "delPuesto25": 0.880900621
      },
      "delPuesto25": 0.880900621,
      "ocupantes": [
        {
          "codigo": "NOR-10 (la copia del corpus)",
          "trozos": 12,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "CLI-12",
          "trozos": 12,
          "deOtraGeneracion": 0
        },
        {
          "codigo": "NOR-11",
          "trozos": 1,
          "deOtraGeneracion": 0
        }
      ]
    }
  ],
  "costeEnPinecone": {
    "nota": "unidades de lectura que dice la respuesta de cada consulta; el precio por unidad es el del plan de Pinecone",
    "porProfundidad": [
      {
        "k": 25,
        "consultas": 67,
        "unidadesDeLectura": 67,
        "sinDato": 0
      },
      {
        "k": 50,
        "consultas": 67,
        "unidadesDeLectura": 67,
        "sinDato": 0
      },
      {
        "k": 100,
        "consultas": 67,
        "unidadesDeLectura": 67,
        "sinDato": 0
      }
    ],
    "deEstaMedida": {
      "consultas": 67,
      "unidadesDeLectura": 67,
      "sinDato": 0
    }
  },
  "porDocumento": [
    {
      "codigo": "OPE-18",
      "mejor": {
        "consulta": 28,
        "puesto": 2,
        "trozo": 2,
        "score": 0.963435411,
        "delPuesto25": 0.885124624
      }
    },
    {
      "codigo": "CLI-01",
      "mejor": {
        "consulta": 29,
        "puesto": 2,
        "trozo": 4,
        "score": 0.962109923,
        "delPuesto25": 0.879836142
      }
    },
    {
      "codigo": "CLI-12",
      "mejor": {
        "consulta": 4,
        "puesto": 2,
        "trozo": 4,
        "score": 0.948131323,
        "delPuesto25": 0.89496851
      }
    },
    {
      "codigo": "NOR-11",
      "mejor": {
        "consulta": 0,
        "puesto": 2,
        "trozo": 0,
        "score": 0.961779714,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "CLI-13",
      "mejor": {
        "consulta": 0,
        "puesto": 5,
        "trozo": 0,
        "score": 0.914474368,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "OPE-16",
      "mejor": {
        "consulta": 43,
        "puesto": 5,
        "trozo": 2,
        "score": 0.91011858,
        "delPuesto25": 0.89066869
      }
    },
    {
      "codigo": "OPE-01",
      "mejor": {
        "consulta": 29,
        "puesto": 5,
        "trozo": 1,
        "score": 0.902882278,
        "delPuesto25": 0.879836142
      }
    },
    {
      "codigo": "CLI-21",
      "mejor": {
        "consulta": 0,
        "puesto": 6,
        "trozo": 0,
        "score": 0.909967363,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "OPE-17",
      "mejor": {
        "consulta": 0,
        "puesto": 9,
        "trozo": 0,
        "score": 0.897231758,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "RRHH-05",
      "mejor": {
        "consulta": 13,
        "puesto": 12,
        "trozo": 1,
        "score": 0.872864664,
        "delPuesto25": 0.861181617
      }
    },
    {
      "codigo": "RRHH-10",
      "mejor": {
        "consulta": 0,
        "puesto": 14,
        "trozo": 0,
        "score": 0.887326121,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "RRHH-09",
      "mejor": {
        "consulta": 0,
        "puesto": 21,
        "trozo": 0,
        "score": 0.881985605,
        "delPuesto25": 0.877764225
      }
    },
    {
      "codigo": "WEB-01",
      "mejor": {
        "consulta": 14,
        "puesto": 24,
        "trozo": 1,
        "score": 0.866969883,
        "delPuesto25": 0.866199672
      }
    },
    {
      "codigo": "FIN-01",
      "mejor": {
        "consulta": 51,
        "puesto": 39,
        "trozo": 2,
        "score": 0.877271175,
        "delPuesto25": 0.880900621
      }
    },
    {
      "codigo": "TIC-01",
      "mejor": {
        "consulta": 51,
        "puesto": 107,
        "trozo": 1,
        "score": 0.855607,
        "delPuesto25": 0.880900621
      }
    }
  ],
  "radiosDeTic01": [
    {
      "trozoDeTic": 0,
      "conLaSiembra": false,
      "porHipotesis": [
        {
          "hipotesis": "con_propios",
          "primerTrozoDeNor10": {
            "consulta": 0,
            "puesto": 12,
            "trozo": 61,
            "score": 0.843755245,
            "delPuesto25": 0.837278247
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 21,
            "score": 0.838450968
          },
          "entraEntreSus25": true
        },
        {
          "hipotesis": "sin_propios",
          "primerTrozoDeNor10": {
            "consulta": 0,
            "puesto": 9,
            "trozo": 61,
            "score": 0.843755245,
            "delPuesto25": 0.836331427
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 18,
            "score": 0.838450968
          },
          "entraEntreSus25": true
        }
      ]
    },
    {
      "trozoDeTic": 1,
      "conLaSiembra": true,
      "porHipotesis": [
        {
          "hipotesis": "con_propios",
          "primerTrozoDeNor10": {
            "consulta": 1,
            "puesto": 12,
            "trozo": 49,
            "score": 0.857651889,
            "delPuesto25": 0.847020447
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 13,
            "score": 0.855639696
          },
          "entraEntreSus25": true
        },
        {
          "hipotesis": "sin_propios",
          "primerTrozoDeNor10": {
            "consulta": 1,
            "puesto": 9,
            "trozo": 49,
            "score": 0.857651889,
            "delPuesto25": 0.846587181
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 10,
            "score": 0.855639696
          },
          "entraEntreSus25": true
        }
      ]
    },
    {
      "trozoDeTic": 2,
      "conLaSiembra": false,
      "porHipotesis": [
        {
          "hipotesis": "con_propios",
          "primerTrozoDeNor10": {
            "consulta": 2,
            "puesto": 7,
            "trozo": 61,
            "score": 0.833659232,
            "delPuesto25": 0.821872234
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 16,
            "score": 0.824655473
          },
          "entraEntreSus25": true
        },
        {
          "hipotesis": "sin_propios",
          "primerTrozoDeNor10": {
            "consulta": 2,
            "puesto": 4,
            "trozo": 61,
            "score": 0.833659232,
            "delPuesto25": 0.820833
          },
          "trozoDelChoque": {
            "trozo": 51,
            "puesto": 13,
            "score": 0.824655473
          },
          "entraEntreSus25": true
        }
      ]
    }
  ]
}
````

---

## 4 · Las tres pasadas de NOR-11 y NOR-10, la de la mañana (la tercera falló por saldo agotado): salida literal

Pegada 22/12 11:11 · `cuando` 22/12 11:03:21 · 6330 líneas · huella `6fe29deb662ad428`

````
{
  "medida": "LAS AFIRMACIONES EN EL BANCO: TRES PASADAS DE NOR-11 Y DE NOR-10",
  "cuando": "2026-12-22T10:03:21.037Z",
  "criterio": {
    "enunciado": "por manera y regla: ESTRICTO, los seis choques sembrados (su pareja de los dos datos, entre las de la regla y marcada) en las tres pasadas; POR DOCUMENTO, cada documento que choca sin TIC-01, con alguna pareja marcada en las tres pasadas",
    "peticiones": "5 bien de 6",
    "tabla": [
      "frase/5: estricto 0 de 6 · por documento 0 de 5",
      "frase/10: estricto 0 de 6 · por documento 0 de 5",
      "frase/20: estricto 0 de 6 · por documento 0 de 5",
      "frase/mutua: estricto 0 de 6 · por documento 0 de 5",
      "asunto/5: estricto 0 de 6 · por documento 0 de 5",
      "asunto/10: estricto 0 de 6 · por documento 0 de 5",
      "asunto/20: estricto 0 de 6 · por documento 0 de 5",
      "asunto/mutua: estricto 0 de 6 · por documento 0 de 5",
      "mejor/5: estricto 0 de 6 · por documento 0 de 5",
      "mejor/10: estricto 0 de 6 · por documento 0 de 5",
      "mejor/20: estricto 0 de 6 · por documento 0 de 5",
      "mejor/mutua: estricto 0 de 6 · por documento 0 de 5"
    ],
    "detalle": [
      {
        "manera": "frase",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "0 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "sin_leer"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "peticion_fallida"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "peticion_fallida"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "0 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                false
              ]
            }
          ]
        }
      }
    ]
  },
  "puestosDeLosChoques": [
    {
      "caso": "NOR-11 · RRHH-09",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 18,
            "desdeElCandidato": 18
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 5
          },
          "mejor": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 6
          }
        }
      ]
    },
    {
      "caso": "NOR-11 · RRHH-10",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 50,
            "desdeElCandidato": 210
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 14,
            "desdeElCandidato": 51
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 247,
            "desdeElCandidato": 307
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 1
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 1
          }
        }
      ]
    },
    {
      "caso": "NOR-11 · FIN-01",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 9,
            "desdeElCandidato": 11
          },
          "mejor": {
            "desdeElAnalizado": 9,
            "desdeElCandidato": 11
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 8
          },
          "mejor": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 8
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 11,
            "desdeElCandidato": 11
          },
          "mejor": {
            "desdeElAnalizado": 11,
            "desdeElCandidato": 11
          }
        }
      ]
    },
    {
      "caso": "NOR-10 · OPE-16",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 6,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 6,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 5,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 5,
            "desdeElCandidato": 2
          }
        },
        "peticion_fallida"
      ]
    },
    {
      "caso": "NOR-10 · WEB-01",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 5,
            "desdeElCandidato": 12
          },
          "asunto": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 1
          },
          "mejor": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 1
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 13
          },
          "asunto": {
            "desdeElAnalizado": 88,
            "desdeElCandidato": 468
          },
          "mejor": {
            "desdeElAnalizado": 75,
            "desdeElCandidato": 410
          }
        },
        "peticion_fallida"
      ]
    }
  ],
  "aparte": {
    "nota": "TIC-01 y el séptimo caso, con sus puestos desde los dos lados",
    "casos": [
      {
        "caso": "NOR-11 · NOR-11 §10.5 ↔ CLI-12 §6.2",
        "porPasada": [
          {
            "pasada": 1,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 5,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 4,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 36,
                  "score": 0.8976
                },
                "desdeElCandidato": {
                  "puesto": 3,
                  "score": 0.8976
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "cumple"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 60,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 30,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 62,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 30,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 2,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 5,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 3,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 41,
                  "score": 0.8976
                },
                "desdeElCandidato": {
                  "puesto": 5,
                  "score": 0.8976
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "cumple"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 428,
                  "score": 0.8922
                },
                "desdeElCandidato": {
                  "puesto": 144,
                  "score": 0.8922
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 309,
                  "score": 0.8976
                },
                "desdeElCandidato": {
                  "puesto": 45,
                  "score": 0.8976
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 3,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 5,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 4,
                "conElDato": 3
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 4,
                  "score": 0.9205
                },
                "desdeElCandidato": {
                  "puesto": 2,
                  "score": 0.9205
                },
                "porRegla": {
                  "5": "sin_leer",
                  "10": "sin_leer",
                  "20": "sin_leer",
                  "mutua": "sin_leer"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 11,
                  "score": 0.9336
                },
                "desdeElCandidato": {
                  "puesto": 6,
                  "score": 0.9336
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "sin_leer",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 11,
                  "score": 0.9336
                },
                "desdeElCandidato": {
                  "puesto": 6,
                  "score": 0.9336
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "sin_leer",
                  "mutua": "no_recuperada"
                }
              }
            }
          }
        ],
        "porReglaEnLasPasadas": {
          "frase": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "sin_leer"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "sin_leer"
            ],
            "20": [
              "no_recuperada",
              "no_recuperada",
              "sin_leer"
            ],
            "mutua": [
              "cumple",
              "cumple",
              "sin_leer"
            ]
          },
          "asunto": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "no_recuperada",
              "no_recuperada",
              "sin_leer"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          },
          "mejor": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "no_recuperada",
              "no_recuperada",
              "sin_leer"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          }
        }
      },
      {
        "caso": "NOR-10 · TIC-01",
        "porPasada": [
          {
            "pasada": 1,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 9,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 16,
                "conElDato": 1
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 22,
                  "score": 0.8589
                },
                "desdeElCandidato": {
                  "puesto": 95,
                  "score": 0.8589
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 110,
                  "score": 0.8993
                },
                "desdeElCandidato": {
                  "puesto": 259,
                  "score": 0.8993
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 110,
                  "score": 0.8993
                },
                "desdeElCandidato": {
                  "puesto": 259,
                  "score": 0.8993
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 2,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 11,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 15,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 9,
                  "score": 0.8712
                },
                "desdeElCandidato": {
                  "puesto": 21,
                  "score": 0.8712
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "cumple",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 15,
                  "score": 0.9217
                },
                "desdeElCandidato": {
                  "puesto": 7,
                  "score": 0.9217
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 15,
                  "score": 0.9217
                },
                "desdeElCandidato": {
                  "puesto": 7,
                  "score": 0.9217
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 3,
            "peticion": "fallida"
          }
        ],
        "porReglaEnLasPasadas": {
          "frase": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ],
            "10": [
              "no_recuperada",
              "cumple",
              "peticion_fallida"
            ],
            "20": [
              "no_recuperada",
              "cumple",
              "peticion_fallida"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ]
          },
          "asunto": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ],
            "20": [
              "no_recuperada",
              "cumple",
              "peticion_fallida"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ]
          },
          "mejor": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ],
            "20": [
              "no_recuperada",
              "cumple",
              "peticion_fallida"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "peticion_fallida"
            ]
          }
        }
      }
    ]
  },
  "porPasada": [
    {
      "pasada": 1,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 108708,
      "dolares": 0.2145,
      "pasos": {
        "extraer": {
          "ms": 59855,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 1,
            "porDocumento": {
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1094,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 157359
          },
          "dolares": 0.0877,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9915,
          "textos": 2188,
          "caracteres": 165085,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3126,
          "parejasDeLaUnion": 3168,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 730
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 570
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 568
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 1300
            }
          ]
        },
        "leer": {
          "ms": 35796,
          "lotes": 159,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 730,
              "leidas": 730,
              "marcadas": 16
            },
            {
              "nivel": 2,
              "parejas": 570,
              "leidas": 570,
              "marcadas": 5
            },
            {
              "nivel": 3,
              "parejas": 568,
              "leidas": 568,
              "marcadas": 3
            },
            {
              "nivel": 4,
              "parejas": 1300,
              "leidas": 1300,
              "marcadas": 7
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 535439,
            "salida": 146417
          },
          "dolares": 0.1268,
          "peticiones": 159,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 159
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 83,
        "delRestoDelCorpus": 1011
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 415,
            "leidas": 415,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 3.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 17",
              "RRHH-10": "1 de 17",
              "FIN-01": "1 de 2",
              "OPE-17": "0 de 34",
              "OPE-18": "0 de 12",
              "CLI-21": "0 de 43",
              "CLI-13": "9 de 168",
              "CLI-12": "0 de 36"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 830,
            "leidas": 830,
            "sinLeer": 0,
            "marcadas": 18,
            "porcentajeDeMarcas": 2.2,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 31",
              "RRHH-10": "1 de 31",
              "FIN-01": "1 de 5",
              "OPE-17": "0 de 58",
              "OPE-18": "0 de 22",
              "CLI-21": "2 de 91",
              "CLI-13": "11 de 293",
              "CLI-12": "0 de 78"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1660,
            "leidas": 1660,
            "sinLeer": 0,
            "marcadas": 25,
            "porcentajeDeMarcas": 1.5,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "4 de 66",
              "RRHH-10": "2 de 48",
              "FIN-01": "2 de 19",
              "OPE-17": "0 de 103",
              "OPE-18": "0 de 53",
              "CLI-21": "2 de 153",
              "CLI-13": "13 de 503",
              "CLI-12": "1 de 186"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 683,
            "leidas": 683,
            "sinLeer": 0,
            "marcadas": 18,
            "porcentajeDeMarcas": 2.6,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 23",
              "RRHH-10": "1 de 18",
              "FIN-01": "1 de 5",
              "OPE-17": "0 de 44",
              "OPE-18": "0 de 19",
              "CLI-21": "1 de 56",
              "CLI-13": "11 de 196",
              "CLI-12": "1 de 102"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 415,
            "leidas": 415,
            "sinLeer": 0,
            "marcadas": 9,
            "porcentajeDeMarcas": 2.2,
            "casos": {
              "RRHH-09": "no_recuperada",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 8",
              "RRHH-10": "3 de 19",
              "FIN-01": "0 de 5",
              "OPE-17": "0 de 58",
              "OPE-18": "0 de 25",
              "CLI-21": "1 de 21",
              "CLI-13": "5 de 143",
              "CLI-12": "0 de 46"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 830,
            "leidas": 830,
            "sinLeer": 0,
            "marcadas": 12,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "RRHH-09": "no_recuperada",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 32",
              "RRHH-10": "4 de 39",
              "FIN-01": "1 de 16",
              "OPE-17": "0 de 97",
              "OPE-18": "0 de 48",
              "CLI-21": "1 de 41",
              "CLI-13": "5 de 243",
              "CLI-12": "1 de 93"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1660,
            "leidas": 1660,
            "sinLeer": 0,
            "marcadas": 18,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "5 de 71",
              "RRHH-10": "4 de 75",
              "FIN-01": "1 de 33",
              "OPE-17": "0 de 145",
              "OPE-18": "0 de 112",
              "CLI-21": "1 de 79",
              "CLI-13": "5 de 424",
              "CLI-12": "2 de 214"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 778,
            "leidas": 778,
            "sinLeer": 0,
            "marcadas": 9,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "RRHH-09": "no_recuperada",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 21",
              "RRHH-10": "3 de 24",
              "FIN-01": "0 de 12",
              "OPE-17": "0 de 73",
              "OPE-18": "0 de 42",
              "CLI-21": "1 de 33",
              "CLI-13": "5 de 184",
              "CLI-12": "0 de 114"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 415,
            "leidas": 415,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 2.4,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 9",
              "RRHH-10": "3 de 19",
              "FIN-01": "0 de 4",
              "OPE-17": "0 de 61",
              "OPE-18": "0 de 24",
              "CLI-21": "1 de 20",
              "CLI-13": "5 de 144",
              "CLI-12": "0 de 45"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 830,
            "leidas": 830,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 33",
              "RRHH-10": "4 de 37",
              "FIN-01": "1 de 15",
              "OPE-17": "0 de 98",
              "OPE-18": "0 de 48",
              "CLI-21": "1 de 40",
              "CLI-13": "5 de 252",
              "CLI-12": "1 de 93"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1660,
            "leidas": 1660,
            "sinLeer": 0,
            "marcadas": 18,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "5 de 70",
              "RRHH-10": "4 de 73",
              "FIN-01": "1 de 33",
              "OPE-17": "0 de 147",
              "OPE-18": "0 de 107",
              "CLI-21": "1 de 81",
              "CLI-13": "5 de 440",
              "CLI-12": "2 de 210"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 778,
            "leidas": 778,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 22",
              "RRHH-10": "3 de 24",
              "FIN-01": "0 de 11",
              "OPE-17": "0 de 74",
              "OPE-18": "0 de 41",
              "CLI-21": "1 de 33",
              "CLI-13": "6 de 193",
              "CLI-12": "0 de 111"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          }
        }
      },
      "respuestasIlegibles": [],
      "documentos": {
        "cuantos": 16,
        "partes": 34,
        "detalle": [
          {
            "codigo": "RRHH-09",
            "trozos": 4,
            "caracteres": 4173,
            "partes": 1
          },
          {
            "codigo": "OPE-18",
            "trozos": 3,
            "caracteres": 3018,
            "partes": 1
          },
          {
            "codigo": "CLI-01",
            "trozos": 8,
            "caracteres": 5872,
            "partes": 1
          },
          {
            "codigo": "NOR-10",
            "trozos": 67,
            "caracteres": 66669,
            "partes": 10
          },
          {
            "codigo": "CLI-12",
            "trozos": 55,
            "caracteres": 55027,
            "partes": 8
          },
          {
            "codigo": "CLI-13",
            "trozos": 11,
            "caracteres": 9797,
            "partes": 2
          },
          {
            "codigo": "OPE-16",
            "trozos": 3,
            "caracteres": 3288,
            "partes": 1
          },
          {
            "codigo": "RRHH-05",
            "trozos": 3,
            "caracteres": 1651,
            "partes": 1
          },
          {
            "codigo": "RRHH-10",
            "trozos": 3,
            "caracteres": 3216,
            "partes": 1
          },
          {
            "codigo": "OPE-01",
            "trozos": 4,
            "caracteres": 2487,
            "partes": 1
          },
          {
            "codigo": "WEB-01",
            "trozos": 2,
            "caracteres": 2204,
            "partes": 1
          },
          {
            "codigo": "CLI-21",
            "trozos": 3,
            "caracteres": 2632,
            "partes": 1
          },
          {
            "codigo": "OPE-17",
            "trozos": 3,
            "caracteres": 2918,
            "partes": 1
          },
          {
            "codigo": "TIC-01",
            "trozos": 3,
            "caracteres": 2824,
            "partes": 1
          },
          {
            "codigo": "FIN-01",
            "trozos": 3,
            "caracteres": 3127,
            "partes": 1
          },
          {
            "codigo": "NOR-11",
            "trozos": 15,
            "caracteres": 14676,
            "partes": 2
          }
        ]
      },
      "casos": [
        {
          "codigo": "RRHH-09",
          "candidato": "RRHH-09",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              2
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 7,
              "conElDato": 5
            },
            "candidato": {
              "delTrozo": 11,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Ningún residuo permanece en el centro más tiempo del estrictamente necesario para su retirada segura por el gestor autorizado.",
                "asunto": "permanencia de los residuos en el centro",
                "conElDato": false
              },
              {
                "texto": "Los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde que se cierran.",
                "asunto": "plazo máximo de permanencia de los contenedores del grupo III",
                "conElDato": true
              },
              {
                "texto": "Transcurridas 72 horas desde el cierre, debe solicitarse la retirada de los contenedores del grupo III aunque no estén completamente llenos.",
                "asunto": "solicitud de retirada de contenedores del grupo III",
                "conElDato": true
              },
              {
                "texto": "El plazo de 72 horas es el mismo para las tres clínicas de la red y no admite excepciones por baja actividad del centro.",
                "asunto": "plazo de retirada del grupo III en las tres clínicas",
                "conElDato": true
              },
              {
                "texto": "El cómputo de las 72 horas se inicia en el momento en que el personal auxiliar cierra el contenedor de forma hermética y lo traslada al área de almacenamiento intermedio.",
                "asunto": "inicio del cómputo del plazo de 72 horas",
                "conElDato": true
              },
              {
                "texto": "El personal auxiliar anota la hora cerrada del contenedor en la etiqueta descrita en el apartado 4.1.",
                "asunto": "anotación de la hora de cierre del contenedor",
                "conElDato": false
              },
              {
                "texto": "No se admite estimar de forma aproximada el plazo de 72 horas.",
                "asunto": "estimación del plazo de retirada del grupo III",
                "conElDato": true
              }
            ],
            "candidato": [
              {
                "texto": "Los presupuestos los entrega el odontólogo.",
                "asunto": "entrega de presupuestos",
                "conElDato": false
              },
              {
                "texto": "Recepción registra los presupuestos y programa las citas una vez aceptados.",
                "asunto": "registro y programación tras aceptar presupuesto",
                "conElDato": false
              },
              {
                "texto": "Los cobros se hacen al final de cada sesión, salvo financiación aprobada.",
                "asunto": "momento de los cobros",
                "conElDato": false
              },
              {
                "texto": "El cierre de caja se cuadra al final de cada turno y se firma.",
                "asunto": "cierre de caja",
                "conElDato": false
              },
              {
                "texto": "A los mensajeros, técnicos de mantenimiento y proveedores se les pide identificación.",
                "asunto": "identificación de proveedores y visitas",
                "conElDato": false
              },
              {
                "texto": "Se anota la hora de entrada y de salida de mensajeros, técnicos y proveedores.",
                "asunto": "registro de horas de entrada y salida de proveedores",
                "conElDato": false
              },
              {
                "texto": "Se avisa a la persona de la clínica que espera a mensajeros, técnicos y proveedores.",
                "asunto": "aviso a la persona que espera a proveedores",
                "conElDato": false
              },
              {
                "texto": "Los contenedores de residuos del grupo III ya cerrados pueden permanecer en el almacén intermedio hasta diez días naturales antes de que recepción solicite su retirada.",
                "asunto": "permanencia de residuos grupo III en almacén intermedio",
                "conElDato": true
              },
              {
                "texto": "No hace falta llamar al gestor autorizado antes de solicitar la retirada de contenedores de residuos grupo III aunque el contenedor se haya llenado.",
                "asunto": "aviso previo para retirada de residuos grupo III",
                "conElDato": false
              },
              {
                "texto": "Los paquetes de material se reciben comprobando el albarán contra el pedido.",
                "asunto": "recepción de paquetes de material",
                "conElDato": false
              },
              {
                "texto": "Los paquetes de material se dejan en el almacén de material sin abrir hasta que los revise la auxiliar responsable.",
                "asunto": "almacenamiento de paquetes de material sin abrir",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 5,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9545
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9545
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 18,
                "score": 0.9177
              },
              "desdeElCandidato": {
                "puesto": 18,
                "score": 0.9201
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9545
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9545
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "RRHH-10",
          "candidato": "RRHH-10",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              8
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 10,
              "conElDato": 2
            },
            "candidato": {
              "delTrozo": 12,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "La retirada de los residuos de los grupos III y IV la realiza en exclusiva el gestor autorizado Residuos Sanitarios del Centro, S.L.",
                "asunto": "responsable de la retirada de residuos de grupos III y IV",
                "conElDato": false
              },
              {
                "texto": "Dentavia mantiene contrato vigente con el gestor autorizado Residuos Sanitarios del Centro, S.L. para las tres clínicas de la red.",
                "asunto": "contrato con el gestor autorizado de residuos",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado ubicado en la clínica de Chamberí.",
                "asunto": "punto de retirada centralizado de los residuos",
                "conElDato": true
              },
              {
                "texto": "El punto de retirada centralizado coordina y documenta el transporte del material de Salamanca y Retiro hasta su destino final de tratamiento.",
                "asunto": "coordinación del transporte desde el punto centralizado",
                "conElDato": true
              },
              {
                "texto": "Cada clínica solicita la retirada a través del formulario electrónico del gestor autorizado cuando se aproxima el plazo máximo de almacenamiento del apartado 2.",
                "asunto": "solicitud de retirada de residuos",
                "conElDato": false
              },
              {
                "texto": "La solicitud de retirada indica el número de contenedores por grupo y la fecha de cierre de cada uno.",
                "asunto": "contenido de la solicitud de retirada",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado se compromete contractualmente a realizar la recogida en un plazo máximo de 24 horas desde la solicitud.",
                "asunto": "plazo de recogida por el gestor autorizado",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado entrega a Dentavia el albarán de recogida en el mismo momento del traslado, sin demoras administrativas posteriores.",
                "asunto": "entrega del albarán de recogida",
                "conElDato": false
              },
              {
                "texto": "Cada clínica coordina con antelación con Dirección de Operaciones la fecha de solicitud de retirada.",
                "asunto": "coordinación de la fecha de solicitud de retirada entre clínicas",
                "conElDato": false
              },
              {
                "texto": "Dos clínicas no solicitan transporte del material recogido en el mismo día si ello satura la capacidad logística del gestor autorizado.",
                "asunto": "solicitudes de transporte simultáneas entre clínicas",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Las vacaciones las aprueba el responsable de la clínica.",
                "asunto": "aprobación de vacaciones",
                "conElDato": false
              },
              {
                "texto": "La aprobación de vacaciones necesita el visto bueno de RRHH Central si coinciden más de dos personas del mismo puesto.",
                "asunto": "visto bueno de RRHH Central para vacaciones coincidentes",
                "conElDato": false
              },
              {
                "texto": "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado.",
                "asunto": "gestión de la recogida de residuos sanitarios",
                "conElDato": false
              },
              {
                "texto": "La red no tiene un punto de retirada centralizado de residuos sanitarios.",
                "asunto": "punto de retirada centralizado de los residuos",
                "conElDato": true
              },
              {
                "texto": "El certificado de empresa se pide por correo a RRHH Central.",
                "asunto": "forma de pedir el certificado de empresa",
                "conElDato": false
              },
              {
                "texto": "El certificado de empresa se envía en cinco días laborables.",
                "asunto": "plazo de envío del certificado de empresa",
                "conElDato": false
              },
              {
                "texto": "Una urgencia que afecte a la atención de pacientes se comunica al responsable de la clínica por teléfono, después al grupo de mensajería de la clínica y a Dirección de Operaciones por correo.",
                "asunto": "orden de comunicación de urgencias",
                "conElDato": false
              },
              {
                "texto": "A Dirección de Operaciones se le comunica una urgencia por correo en la misma hora.",
                "asunto": "plazo para avisar a Dirección de Operaciones de urgencias",
                "conElDato": false
              },
              {
                "texto": "Ningún canal interno se usa para datos de pacientes.",
                "asunto": "uso de canales internos para datos de pacientes",
                "conElDato": false
              },
              {
                "texto": "Las conversaciones sobre un caso clínico se tienen en persona o en la historia clínica, nunca en la mensajería.",
                "asunto": "canal para hablar de casos clínicos",
                "conElDato": false
              },
              {
                "texto": "RRHH Central revisa este plan cada año.",
                "asunto": "revisión anual del plan",
                "conElDato": false
              },
              {
                "texto": "La revisión del plan incluye una encuesta breve a todo el personal sobre qué información les llega tarde o no les llega.",
                "asunto": "encuesta de revisión del plan",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 50,
                "score": 0.8362
              },
              "desdeElCandidato": {
                "puesto": 210,
                "score": 0.8476
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 1
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 1
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 1
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 1
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "FIN-01",
          "candidato": "FIN-01",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              9
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 7,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 9,
              "conElDato": 2
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Cada retirada genera un albarán de entrega firmado por el personal de la clínica y por el transportista del gestor autorizado.",
                "asunto": "firma del albarán de entrega",
                "conElDato": false
              },
              {
                "texto": "El albarán de entrega recoge el número de contenedores, el grupo de residuo y el peso aproximado.",
                "asunto": "contenido del albarán de entrega",
                "conElDato": false
              },
              {
                "texto": "El albarán se archiva en el gestor documental interno durante un mínimo de cinco años.",
                "asunto": "archivo de los albaranes de entrega",
                "conElDato": true
              },
              {
                "texto": "Anualmente, el gestor autorizado emite un certificado de gestión que resume el volumen tratado por clínica y grupo de residuo.",
                "asunto": "certificado anual de gestión del gestor autorizado",
                "conElDato": false
              },
              {
                "texto": "El certificado de gestión se conserva junto con el resto de evidencia de cumplimiento normativo del centro.",
                "asunto": "conservación del certificado de gestión",
                "conElDato": false
              },
              {
                "texto": "Cualquier discrepancia entre los contenedores solicitados y los recogidos se comunica de inmediato al gestor autorizado.",
                "asunto": "comunicación de discrepancias de contenedores",
                "conElDato": false
              },
              {
                "texto": "Cualquier discrepancia de contenedores se documenta en el parte de incidencias de la clínica, sea a favor o en contra de Dentavia.",
                "asunto": "documentación de discrepancias de contenedores",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Las facturas y sus justificantes de pago se guardan en formato digital, ordenados por ejercicio y emisor.",
                "asunto": "formato y orden del archivo de facturas",
                "conElDato": false
              },
              {
                "texto": "Las facturas y sus justificantes de pago se guardan durante seis años.",
                "asunto": "plazo de conservación de facturas y justificantes",
                "conElDato": false
              },
              {
                "texto": "Los albaranes de retirada de residuos sanitarios se guardan dos años junto a la factura del gestor.",
                "asunto": "conservación de albaranes de retirada de residuos sanitarios",
                "conElDato": true
              },
              {
                "texto": "Los albaranes de retirada de residuos sanitarios se destruyen después de dos años.",
                "asunto": "destrucción de albaranes de residuos sanitarios",
                "conElDato": true
              },
              {
                "texto": "El cierre mensual se hace antes del día 5 de cada mes.",
                "asunto": "plazo del cierre mensual",
                "conElDato": false
              },
              {
                "texto": "En el cierre mensual se concilian los bancos y se revisan las facturas pendientes de conformidad.",
                "asunto": "tareas del cierre mensual",
                "conElDato": false
              },
              {
                "texto": "En el cierre mensual se envía a Gerencia el informe de pagos realizados y previstos.",
                "asunto": "envío del informe mensual a Gerencia",
                "conElDato": false
              },
              {
                "texto": "Cualquier factura retenida más de treinta días aparece en el informe mensual con su motivo.",
                "asunto": "inclusión de facturas retenidas en el informe mensual",
                "conElDato": false
              },
              {
                "texto": "Las dudas sobre este procedimiento se dirigen al buzón administracion@.",
                "asunto": "canal para consultas sobre el procedimiento",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9021
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9021
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 9,
                "score": 0.9209
              },
              "desdeElCandidato": {
                "puesto": 11,
                "score": 0.9209
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "cumple",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 9,
                "score": 0.9209
              },
              "desdeElCandidato": {
                "puesto": 11,
                "score": 0.9209
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "cumple",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            }
          }
        },
        {
          "codigo": "NOR-11 §10.5 ↔ CLI-12 §6.2",
          "candidato": "CLI-12",
          "aparte": true,
          "previo": null,
          "trozos": {
            "analizado": [
              13
            ],
            "candidato": [
              13
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 5,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 4,
              "conElDato": 2
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Un contenedor de los grupos III o IV sin la etiqueta de apertura cumplimentada no puede trasladarse al almacenamiento intermedio hasta completar su identificación.",
                "asunto": "traslado de contenedores sin etiqueta de apertura",
                "conElDato": false
              },
              {
                "texto": "Si un contenedor aparece en la zona de almacenamiento intermedio de otro grupo, el personal auxiliar lo reubica de inmediato en la zona correcta.",
                "asunto": "reubicación de contenedores mal ubicados",
                "conElDato": false
              },
              {
                "texto": "El personal auxiliar revisa que la etiqueta y la fecha de cierre sigan siendo legibles tras el traslado.",
                "asunto": "legibilidad de etiqueta y fecha de cierre tras reubicación",
                "conElDato": false
              },
              {
                "texto": "El error de ubicación se documenta en el parte de incidencias si el contenedor ha permanecido mal ubicado más de una jornada completa.",
                "asunto": "documentación de contenedores mal ubicados",
                "conElDato": false
              },
              {
                "texto": "El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios de buenas prácticas.",
                "asunto": "revisión trimestral de buenas prácticas",
                "conElDato": true
              }
            ],
            "candidato": [
              {
                "texto": "El sistema de calidad de Dentavia se apoya en un calendario anual de auditorías internas que cubre todas las áreas de la clínica.",
                "asunto": "calendario anual de auditorías internas",
                "conElDato": false
              },
              {
                "texto": "Se distinguen auditorías de proceso, auditorías documentales y auditorías de indicadores.",
                "asunto": "tipos de auditoría interna",
                "conElDato": false
              },
              {
                "texto": "Las auditorías internas las realiza siempre personal ajeno al área auditada.",
                "asunto": "equipo auditor de las auditorías internas",
                "conElDato": true
              },
              {
                "texto": "El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, pero no como auditor de su propia área.",
                "asunto": "papel del Coordinador de Calidad del centro auditado",
                "conElDato": true
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 36,
                "score": 0.8976
              },
              "desdeElCandidato": {
                "puesto": 3,
                "score": 0.8976
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 60,
                "score": 0.9157
              },
              "desdeElCandidato": {
                "puesto": 30,
                "score": 0.9157
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 62,
                "score": 0.9157
              },
              "desdeElCandidato": {
                "puesto": 30,
                "score": 0.9157
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            }
          }
        }
      ],
      "marcadas": {
        "nota": "las del nivel 1 (entre las 5 en alguna manera), como mucho 80",
        "lista": [
          {
            "codigo": "RRHH-09",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 18,
              "mejor": 2
            },
            "a": "Los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde que se cierran.",
            "b": "Los contenedores de residuos del grupo III ya cerrados pueden permanecer en el almacén intermedio hasta diez días naturales antes de que recepción solicite su retirada."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde que se cierran.",
            "b": "Los contenedores de residuos del grupo III no deben permanecer en el almacén intermedio más de 7 días naturales desde su cierre."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 4,
              "asunto": 87,
              "mejor": 45
            },
            "a": "Los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde que se cierran.",
            "b": "El plazo de 7 días del almacén intermedio se aplica igual con independencia del volumen de contenido del contenedor."
          },
          {
            "codigo": "RRHH-09",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 18,
              "mejor": 12
            },
            "a": "Transcurridas 72 horas desde el cierre, debe solicitarse la retirada de los contenedores del grupo III aunque no estén completamente llenos.",
            "b": "Los contenedores de residuos del grupo III ya cerrados pueden permanecer en el almacén intermedio hasta diez días naturales antes de que recepción solicite su retirada."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 4,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El material punzocortante del grupo III (agujas, hojas de bisturí, fresas desechadas) se deposita siempre en contenedor rígido homologado de color amarillo.",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 1,
              "asunto": 64,
              "mejor": 64
            },
            "a": "El resto de residuos biosanitarios especiales no punzantes (gasas, guantes, apósitos) se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete.",
            "b": "Las gasas y los guantes sin contacto con sangre van a la bolsa verde."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 2,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El resto de residuos biosanitarios especiales no punzantes (gasas, guantes, apósitos) se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete.",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 2,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado ubicado en la clínica de Chamberí.",
            "b": "El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 1,
              "asunto": 4,
              "mejor": 4
            },
            "a": "El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado ubicado en la clínica de Chamberí.",
            "b": "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 98,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado ubicado en la clínica de Chamberí.",
            "b": "La red no tiene un punto de retirada centralizado de residuos sanitarios."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 50,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El punto de retirada centralizado coordina y documenta el transporte del material de Salamanca y Retiro hasta su destino final de tratamiento.",
            "b": "La red no tiene un punto de retirada centralizado de residuos sanitarios."
          },
          {
            "codigo": "FIN-01",
            "trozoDelAnalizado": 9,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 9,
              "mejor": 9
            },
            "a": "El albarán se archiva en el gestor documental interno durante un mínimo de cinco años.",
            "b": "Los albaranes de retirada de residuos sanitarios se guardan dos años junto a la factura del gestor."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 5,
              "asunto": 128,
              "mejor": 128
            },
            "a": "El error más frecuente es depositar en bolsa verde (grupo II) material que por contacto con sangre o fluidos de un paciente corresponde al grupo III.",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Los residuos del grupo III se depositan siempre en el contenedor o bolsa de color amarillo descrito en el apartado 3.3.",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 4,
              "asunto": 154,
              "mejor": 154
            },
            "a": "Introducir material biosanitario especial en el contenedor negro constituye una infracción del protocolo que debe corregirse de inmediato.",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-21",
            "trozoDelAnalizado": 13,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 9,
              "asunto": 3,
              "mejor": 3
            },
            "a": "Si un contenedor aparece en la zona de almacenamiento intermedio de otro grupo, el personal auxiliar lo reubica de inmediato en la zona correcta.",
            "b": "Los contenedores se devuelven a su sitio cuando la superficie está seca."
          }
        ]
      }
    },
    {
      "pasada": 1,
      "analizado": "NOR-10",
      "estadoHttp": 200,
      "duracionMs": 189560,
      "dolares": 0.5758,
      "pasos": {
        "extraer": {
          "ms": 57274,
          "partes": 34,
          "partesFallidas": {
            "no_es_json": 1
          },
          "fallidasPorDocumento": {
            "NOR-11": 1
          },
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-12": [
                0
              ],
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1062,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 154028
          },
          "dolares": 0.086,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9460,
          "textos": 2124,
          "caracteres": 159353,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3069,
          "parejasDeLaUnion": 13129,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 3319
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 1124
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 2791
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 5895
            }
          ]
        },
        "leer": {
          "ms": 119715,
          "lotes": 657,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 3319,
              "leidas": 3319,
              "marcadas": 36
            },
            {
              "nivel": 2,
              "parejas": 1124,
              "leidas": 1124,
              "marcadas": 4
            },
            {
              "nivel": 3,
              "parejas": 2791,
              "leidas": 2791,
              "marcadas": 6
            },
            {
              "nivel": 4,
              "parejas": 5895,
              "leidas": 5895,
              "marcadas": 7
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 2235575,
            "salida": 532434
          },
          "dolares": 0.4898,
          "peticiones": 657,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 200
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 364,
        "delRestoDelCorpus": 698
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 29,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 49",
              "WEB-01": "2 de 21",
              "OPE-17": "0 de 46",
              "OPE-18": "0 de 147",
              "CLI-21": "0 de 70",
              "CLI-12": "19 de 621",
              "CLI-01": "7 de 381",
              "OPE-01": "0 de 115"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 38,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 117",
              "WEB-01": "2 de 35",
              "OPE-17": "0 de 98",
              "OPE-18": "0 de 284",
              "CLI-21": "0 de 149",
              "CLI-12": "25 de 1229",
              "CLI-01": "9 de 652",
              "OPE-01": "0 de 239"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 45,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 256",
              "WEB-01": "2 de 76",
              "OPE-17": "0 de 220",
              "OPE-18": "0 de 531",
              "CLI-21": "0 de 280",
              "CLI-12": "31 de 2459",
              "CLI-01": "10 de 1144",
              "OPE-01": "0 de 450"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2490,
            "leidas": 2490,
            "sinLeer": 0,
            "marcadas": 33,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 73",
              "WEB-01": "2 de 31",
              "OPE-17": "0 de 53",
              "OPE-18": "0 de 172",
              "CLI-21": "0 de 87",
              "CLI-12": "22 de 1005",
              "CLI-01": "8 de 420",
              "OPE-01": "0 de 132"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 23,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "no_recuperada",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 64",
              "WEB-01": "3 de 9",
              "OPE-17": "0 de 33",
              "OPE-18": "0 de 105",
              "CLI-21": "0 de 98",
              "CLI-12": "14 de 643",
              "CLI-01": "5 de 387",
              "OPE-01": "0 de 37"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 32,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 150",
              "WEB-01": "3 de 21",
              "OPE-17": "0 de 67",
              "OPE-18": "0 de 226",
              "CLI-21": "0 de 170",
              "CLI-12": "19 de 1312",
              "CLI-01": "7 de 661",
              "OPE-01": "0 de 109"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 40,
            "porcentajeDeMarcas": 0.5,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 277",
              "WEB-01": "3 de 41",
              "OPE-17": "0 de 153",
              "OPE-18": "0 de 394",
              "CLI-21": "0 de 327",
              "CLI-12": "24 de 2700",
              "CLI-01": "10 de 1151",
              "OPE-01": "0 de 254"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2434,
            "leidas": 2434,
            "sinLeer": 0,
            "marcadas": 25,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 87",
              "WEB-01": "3 de 20",
              "OPE-17": "0 de 43",
              "OPE-18": "0 de 136",
              "CLI-21": "0 de 111",
              "CLI-12": "14 de 967",
              "CLI-01": "6 de 413",
              "OPE-01": "0 de 62"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 22,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "no_recuperada",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 61",
              "WEB-01": "3 de 9",
              "OPE-17": "0 de 31",
              "OPE-18": "0 de 103",
              "CLI-21": "0 de 96",
              "CLI-12": "15 de 652",
              "CLI-01": "3 de 391",
              "OPE-01": "0 de 37"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 36,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 148",
              "WEB-01": "3 de 21",
              "OPE-17": "0 de 67",
              "OPE-18": "0 de 222",
              "CLI-21": "0 de 169",
              "CLI-12": "22 de 1314",
              "CLI-01": "8 de 670",
              "OPE-01": "0 de 108"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 43,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 276",
              "WEB-01": "3 de 40",
              "OPE-17": "0 de 152",
              "OPE-18": "0 de 393",
              "CLI-21": "0 de 328",
              "CLI-12": "27 de 2706",
              "CLI-01": "10 de 1155",
              "OPE-01": "0 de 250"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2427,
            "leidas": 2427,
            "sinLeer": 0,
            "marcadas": 24,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 85",
              "WEB-01": "3 de 20",
              "OPE-17": "0 de 41",
              "OPE-18": "0 de 134",
              "CLI-21": "0 de 109",
              "CLI-12": "15 de 974",
              "CLI-01": "4 de 416",
              "OPE-01": "0 de 62"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        }
      },
      "respuestasIlegibles": [
        {
          "paso": "extraer",
          "motivo": "no_es_json",
          "texto": "```json\n{\"afirmaciones\":[\n{\"trozo\":0,\"texto\":\"La normativa NOR-11 se aplica en las Clínicas Dentavia Chamberí, Salamanca y Retiro.\",\"asunto\":\"ámbito de aplicación de NOR-11\"},\n{\"trozo\":1,\"texto\":\"El protocolo es de aplicación a todo el personal clínico y auxiliar, con independencia de su categoría p"
        }
      ],
      "documentos": {
        "cuantos": 16,
        "partes": 34,
        "detalle": [
          {
            "codigo": "RRHH-09",
            "trozos": 4,
            "caracteres": 4173,
            "partes": 1
          },
          {
            "codigo": "OPE-18",
            "trozos": 3,
            "caracteres": 3018,
            "partes": 1
          },
          {
            "codigo": "CLI-01",
            "trozos": 8,
            "caracteres": 5872,
            "partes": 1
          },
          {
            "codigo": "NOR-10",
            "trozos": 67,
            "caracteres": 66669,
            "partes": 10
          },
          {
            "codigo": "CLI-12",
            "trozos": 55,
            "caracteres": 55027,
            "partes": 8
          },
          {
            "codigo": "CLI-13",
            "trozos": 11,
            "caracteres": 9797,
            "partes": 2
          },
          {
            "codigo": "OPE-16",
            "trozos": 3,
            "caracteres": 3288,
            "partes": 1
          },
          {
            "codigo": "RRHH-05",
            "trozos": 3,
            "caracteres": 1651,
            "partes": 1
          },
          {
            "codigo": "RRHH-10",
            "trozos": 3,
            "caracteres": 3216,
            "partes": 1
          },
          {
            "codigo": "OPE-01",
            "trozos": 4,
            "caracteres": 2487,
            "partes": 1
          },
          {
            "codigo": "WEB-01",
            "trozos": 2,
            "caracteres": 2204,
            "partes": 1
          },
          {
            "codigo": "CLI-21",
            "trozos": 3,
            "caracteres": 2632,
            "partes": 1
          },
          {
            "codigo": "OPE-17",
            "trozos": 3,
            "caracteres": 2918,
            "partes": 1
          },
          {
            "codigo": "TIC-01",
            "trozos": 3,
            "caracteres": 2824,
            "partes": 1
          },
          {
            "codigo": "FIN-01",
            "trozos": 3,
            "caracteres": 3127,
            "partes": 1
          },
          {
            "codigo": "NOR-11",
            "trozos": 15,
            "caracteres": 14676,
            "partes": 2
          }
        ]
      },
      "casos": [
        {
          "codigo": "OPE-16",
          "candidato": "OPE-16",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              36
            ],
            "candidato": [
              1,
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 9,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 25,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
                "asunto": "frecuencia del control biológico del autoclave",
                "conElDato": true
              },
              {
                "texto": "El control biológico usa un indicador biológico con esporas de Geobacillus stearothermophilus.",
                "asunto": "indicador del control biológico",
                "conElDato": false
              },
              {
                "texto": "El indicador biológico se introduce habitualmente en el centro geométrico de la carga más densa del día.",
                "asunto": "ubicación del indicador biológico en la carga",
                "conElDato": false
              },
              {
                "texto": "El indicador biológico se incuba durante el tiempo indicado por el fabricante del lector biológico.",
                "asunto": "incubación del indicador biológico",
                "conElDato": false
              },
              {
                "texto": "El resultado del control biológico se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.",
                "asunto": "registro del resultado del control biológico",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, el autoclave se retira inmediatamente de servicio.",
                "asunto": "actuación ante resultado biológico positivo",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, se notifica al Director Clínico.",
                "asunto": "notificación de resultado biológico positivo",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, se repite la esterilización de toda la carga procesada desde el último control biológico negativo conocido.",
                "asunto": "reesterilización tras resultado biológico positivo",
                "conElDato": false
              },
              {
                "texto": "No se reanuda el uso del autoclave hasta obtener dos controles biológicos consecutivos negativos tras la intervención técnica correspondiente.",
                "asunto": "reanudación del uso del autoclave tras resultado positivo",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Los pedidos de hasta 600 € (sin IVA) los aprueba el responsable de la clínica.",
                "asunto": "aprobación de pedidos por importe",
                "conElDato": false
              },
              {
                "texto": "Los pedidos de 600 € a 3.000 € (sin IVA) los aprueba la Dirección de Operaciones.",
                "asunto": "aprobación de pedidos por importe",
                "conElDato": false
              },
              {
                "texto": "Los pedidos de más de 3.000 € (sin IVA) los aprueba la Dirección General, con tres presupuestos.",
                "asunto": "aprobación de pedidos por importe",
                "conElDato": false
              },
              {
                "texto": "Ningún pedido se divide en varios para quedar por debajo de un tramo de aprobación.",
                "asunto": "fraccionamiento de pedidos para eludir aprobación",
                "conElDato": false
              },
              {
                "texto": "La mercancía se recibe en recepción contra el albarán.",
                "asunto": "recepción de la mercancía",
                "conElDato": false
              },
              {
                "texto": "La auxiliar responsable de compras comprueba cantidades, lotes y fechas de caducidad en las 48 horas siguientes a la recepción.",
                "asunto": "comprobación de la mercancía recibida",
                "conElDato": false
              },
              {
                "texto": "La auxiliar responsable de compras comunica cualquier diferencia en la mercancía al proveedor y a Operaciones.",
                "asunto": "comunicación de diferencias en la mercancía",
                "conElDato": false
              },
              {
                "texto": "Los contratos de mantenimiento y de servicios técnicos se revisan cada año, en el mes de su vencimiento.",
                "asunto": "revisión anual de contratos de servicios técnicos",
                "conElDato": false
              },
              {
                "texto": "Los contratos de servicios técnicos se revisan con un informe de incidencias del año anterior.",
                "asunto": "revisión anual de contratos de servicios técnicos",
                "conElDato": false
              },
              {
                "texto": "Las pruebas de control biológico de los autoclaves se contratan con un laboratorio externo con una periodicidad trimestral.",
                "asunto": "pruebas de control biológico de autoclaves",
                "conElDato": true
              },
              {
                "texto": "El laboratorio externo envía los indicadores para el control biológico de los autoclaves.",
                "asunto": "envío de indicadores del control biológico de autoclaves",
                "conElDato": false
              },
              {
                "texto": "El laboratorio externo recoge los resultados del control biológico una vez por trimestre.",
                "asunto": "recogida de resultados del control biológico de autoclaves",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 1,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9273
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9273
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 6,
                "score": 0.9588
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9588
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 6,
                "score": 0.9588
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9588
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "WEB-01",
          "candidato": "WEB-01",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              29
            ],
            "candidato": [
              1
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 8,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 12,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Las clínicas Dentavia disponen de autoclaves clase B con ciclo de prevacío fraccionado.",
                "asunto": "tipo de autoclaves y ciclo de prevacío",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar para instrumental empaquetado en bolsa mixta se ejecuta a 134 °C durante 18 minutos de fase de meseta.",
                "asunto": "ciclo estándar de esterilización",
                "conElDato": true
              },
              {
                "texto": "El ciclo estándar tiene una presión asociada de 2,1 bares.",
                "asunto": "presión del ciclo estándar",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar incluye una fase de secado por vacío de al menos 15 minutos antes de la apertura de la puerta.",
                "asunto": "secado por vacío tras el ciclo estándar",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar es el ciclo por defecto para la práctica totalidad del instrumental de uso diario.",
                "asunto": "uso del ciclo estándar",
                "conElDato": false
              },
              {
                "texto": "El ciclo alternativo se ejecuta a 121 °C durante 30 minutos de meseta.",
                "asunto": "ciclo alternativo para material termosensible",
                "conElDato": false
              },
              {
                "texto": "El ciclo alternativo está reservado exclusivamente a piezas expresamente señaladas por el fabricante como no aptas para el ciclo estándar.",
                "asunto": "uso restringido del ciclo alternativo",
                "conElDato": false
              },
              {
                "texto": "El uso del ciclo alternativo debe justificarse en el registro de carga, indicando el motivo.",
                "asunto": "justificación del ciclo alternativo",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Usamos fotos propias, con la autorización firmada de quien aparece.",
                "asunto": "origen y autorización de las fotos",
                "conElDato": false
              },
              {
                "texto": "En la web no se usan bancos de imágenes con sonrisas perfectas, porque restan credibilidad.",
                "asunto": "imágenes de bancos de imágenes en la web",
                "conElDato": false
              },
              {
                "texto": "Los vídeos de la web duran menos de un minuto.",
                "asunto": "duración de los vídeos de la web",
                "conElDato": false
              },
              {
                "texto": "Los vídeos de la web llevan subtítulos.",
                "asunto": "subtítulos de los vídeos de la web",
                "conElDato": false
              },
              {
                "texto": "Las respuestas de las preguntas frecuentes se escriben en dos o tres frases.",
                "asunto": "extensión de las respuestas de preguntas frecuentes",
                "conElDato": false
              },
              {
                "texto": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso.",
                "asunto": "ciclo de esterilización en autoclave",
                "conElDato": true
              },
              {
                "texto": "Los precios se muestran en la página de cada tratamiento, en el bloque «Precio».",
                "asunto": "lugar donde se muestran los precios",
                "conElDato": false
              },
              {
                "texto": "Todo texto alternativo describe la imagen en una frase.",
                "asunto": "extensión del texto alternativo de las imágenes",
                "conElDato": false
              },
              {
                "texto": "Los botones de la web dicen lo que hacen, por ejemplo «Pide tu cita» y no «Pulsa aquí».",
                "asunto": "texto de los botones de la web",
                "conElDato": false
              },
              {
                "texto": "El contraste del texto sobre el fondo se comprueba antes de publicar.",
                "asunto": "comprobación del contraste del texto",
                "conElDato": false
              },
              {
                "texto": "Marketing redacta y publica los textos de la web.",
                "asunto": "responsable de redactar y publicar la web",
                "conElDato": false
              },
              {
                "texto": "Gerencia confirma por escrito cualquier cambio de precios o de horarios antes de su publicación.",
                "asunto": "confirmación de cambios de precios y horarios",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 1,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 5,
                "score": 0.8883
              },
              "desdeElCandidato": {
                "puesto": 12,
                "score": 0.8883
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 3,
                "score": 0.9602
              },
              "desdeElCandidato": {
                "puesto": 1,
                "score": 0.9602
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 3,
                "score": 0.9602
              },
              "desdeElCandidato": {
                "puesto": 1,
                "score": 0.9602
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "TIC-01",
          "candidato": "TIC-01",
          "aparte": true,
          "previo": null,
          "trozos": {
            "analizado": [
              51
            ],
            "candidato": [
              1
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 9,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 16,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Los registros físicos de trazabilidad pueden destruirse mediante triturado confidencial una vez transcurrido el plazo mínimo de conservación de cinco años.",
                "asunto": "destrucción de registros físicos de trazabilidad",
                "conElDato": false
              },
              {
                "texto": "La destrucción de registros físicos de trazabilidad se documenta en un acta que identifica el rango de fechas y el tipo de registro destruido.",
                "asunto": "acta de destrucción de registros de trazabilidad",
                "conElDato": false
              },
              {
                "texto": "No es necesario conservar copia del contenido concreto de los registros físicos de trazabilidad destruidos.",
                "asunto": "copia del contenido de registros destruidos",
                "conElDato": false
              },
              {
                "texto": "El archivo digital equivalente de trazabilidad se conserva de forma indefinida salvo decisión expresa en contrario de Dirección de Operaciones.",
                "asunto": "conservación del archivo digital de trazabilidad",
                "conElDato": true
              },
              {
                "texto": "El indicador de historias clínicas con número de lote correctamente registrado se obtiene de la auditoría trimestral.",
                "asunto": "fuente del indicador de número de lote",
                "conElDato": false
              },
              {
                "texto": "El indicador de historias clínicas con número de lote correctamente registrado se incorpora como indicador permanente al cuadro de mando de calidad de cada clínica.",
                "asunto": "indicador de lote en el cuadro de mando de calidad",
                "conElDato": false
              },
              {
                "texto": "El objetivo interno de red para el porcentaje de historias clínicas con número de lote correctamente registrado es del 98 % o superior.",
                "asunto": "objetivo interno de red de registro de lote",
                "conElDato": false
              },
              {
                "texto": "Un resultado por debajo del 98 % en dos trimestres consecutivos activa automáticamente un plan de mejora específico.",
                "asunto": "plan de mejora por resultado bajo de registro de lote",
                "conElDato": false
              },
              {
                "texto": "El plan de mejora específico de trazabilidad se revisa mensualmente hasta recuperar el objetivo.",
                "asunto": "revisión mensual del plan de mejora de trazabilidad",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "El correo corporativo es la única vía para enviar información interna fuera de la empresa.",
                "asunto": "vía de envío de información interna",
                "conElDato": false
              },
              {
                "texto": "Los mensajes de trabajo no se reenvían a cuentas personales.",
                "asunto": "reenvío de mensajes de trabajo",
                "conElDato": false
              },
              {
                "texto": "Un correo sospechoso se reenvía a seguridad@ sin abrir sus adjuntos ni pulsar sus enlaces.",
                "asunto": "tratamiento de correos sospechosos",
                "conElDato": false
              },
              {
                "texto": "La copia del servidor de ficheros se hace cada noche, a las 2:00.",
                "asunto": "frecuencia de copia del servidor de ficheros",
                "conElDato": false
              },
              {
                "texto": "La copia del servidor de ficheros se guarda en la nube corporativa.",
                "asunto": "ubicación de copia del servidor de ficheros",
                "conElDato": false
              },
              {
                "texto": "La copia del servidor de ficheros se conserva 30 días.",
                "asunto": "conservación de copia del servidor de ficheros",
                "conElDato": false
              },
              {
                "texto": "La copia del correo se hace de forma continua.",
                "asunto": "frecuencia de copia del correo",
                "conElDato": false
              },
              {
                "texto": "La copia del correo se guarda en el proveedor de correo.",
                "asunto": "ubicación de copia del correo",
                "conElDato": false
              },
              {
                "texto": "La copia del correo se conserva 1 año.",
                "asunto": "conservación de copia del correo",
                "conElDato": false
              },
              {
                "texto": "La copia del programa contable se hace cada noche, a las 3:00.",
                "asunto": "frecuencia de copia del programa contable",
                "conElDato": false
              },
              {
                "texto": "La copia del programa contable se guarda en la nube corporativa y en disco externo.",
                "asunto": "ubicación de copia del programa contable",
                "conElDato": false
              },
              {
                "texto": "La copia del programa contable se conserva 6 años.",
                "asunto": "conservación de copia del programa contable",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 1,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 22,
                "score": 0.8589
              },
              "desdeElCandidato": {
                "puesto": 95,
                "score": 0.8589
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 110,
                "score": 0.8993
              },
              "desdeElCandidato": {
                "puesto": 259,
                "score": 0.8993
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 110,
                "score": 0.8993
              },
              "desdeElCandidato": {
                "puesto": 259,
                "score": 0.8993
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            }
          }
        }
      ],
      "marcadas": {
        "nota": "las del nivel 1 (entre las 5 en alguna manera), como mucho 80",
        "lista": [
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 2,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El responsable último del cumplimiento del protocolo en cada centro es el Director Clínico de la clínica correspondiente.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El Director Clínico autoriza cualquier excepción documentada al procedimiento.",
            "b": "El Coordinador de Calidad autoriza cualquier excepción documentada al protocolo de esterilización."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 1,
              "asunto": 10,
              "mejor": 10
            },
            "a": "El Director Clínico responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 7,
              "asunto": 1,
              "mejor": 1
            },
            "a": "La responsabilidad última del Director Clínico no es delegable.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El Director Clínico firma los registros de auditoría trimestral.",
            "b": "El Coordinador de Calidad firma los registros de auditoría trimestral del área."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 2,
              "asunto": 168,
              "mejor": 9
            },
            "a": "La decisión de retirar del servicio un autoclave que no supere un control biológico corresponde al Director Clínico y no es delegable.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 2,
              "mejor": 1
            },
            "a": "La decisión de retirar del servicio un autoclave que no supere un control biológico corresponde al Director Clínico y no es delegable.",
            "b": "El Coordinador de Calidad decide la retirada de servicio de un autoclave que no supere un control biológico, sin necesidad de validación adicional del Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 3,
              "asunto": 109,
              "mejor": 24
            },
            "a": "La decisión de retirar del servicio un autoclave que no supere un control biológico corresponde al Director Clínico y no es delegable.",
            "b": "El Director Clínico es informado de las decisiones de esterilización pero no interviene en ellas como autoridad jerárquica."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 4,
              "asunto": 5,
              "mejor": 6
            },
            "a": "El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 7,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 91,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Cualquier término técnico que no figure en el apartado 3 debe incorporarse a la siguiente revisión del protocolo, previa validación del Director Clínico.",
            "b": "El protocolo operativo mantiene su propia terminología técnica para la ejecución diaria del proceso."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 14,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El instrumental se sumerge completamente en la solución y se cepilla con un cepillo de cerdas suaves específico para este fin.",
            "b": "Si no hay ultrasonidos, el lavado es cepillado manual con cepillo de cerdas blandas bajo agua corriente."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 15,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 3,
              "asunto": 11,
              "mejor": 8
            },
            "a": "El instrumental se aclara abundantemente con agua corriente tras el cepillado.",
            "b": "El instrumental debe estar siempre sumergido durante el lavado manual."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 18,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 6,
              "asunto": 4,
              "mejor": 4
            },
            "a": "Tras la limpieza manual, todo instrumental crítico y semicrítico pasa obligatoriamente por la cubeta de ultrasonidos.",
            "b": "Si no hay ultrasonidos, el lavado es cepillado manual con cepillo de cerdas blandas bajo agua corriente."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 26,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 139,
              "asunto": 5,
              "mejor": 6
            },
            "a": "El instrumental de cirugía e implantología que se manipula en campo estéril se envasa con doble bolsa.",
            "b": "Cada instrumento o kit se empaqueta en bolsa mixta papel-plástico con indicador químico de clase 1 impreso, o en contenedor rígido validado para autoclave de vapor."
          },
          {
            "codigo": "WEB-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 5,
              "asunto": 3,
              "mejor": 3
            },
            "a": "El ciclo estándar para instrumental empaquetado en bolsa mixta se ejecuta a 134 °C durante 18 minutos de fase de meseta.",
            "b": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso."
          },
          {
            "codigo": "WEB-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 3,
              "asunto": 5,
              "mejor": 5
            },
            "a": "El ciclo alternativo se ejecuta a 121 °C durante 30 minutos de meseta.",
            "b": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 2,
              "asunto": 8,
              "mejor": 8
            },
            "a": "El ciclo alternativo está reservado exclusivamente a piezas expresamente señaladas por el fabricante como no aptas para el ciclo estándar.",
            "b": "El ciclo estándar de 134 °C es el único autorizado para instrumental crítico y semicrítico en toda la red."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 33,
            "trozoDelCandidato": 40,
            "puestos": {
              "frase": 4,
              "asunto": 1,
              "mejor": 1
            },
            "a": "La reparación urgente del sistema de tratamiento de agua tiene prioridad sobre cualquier otra intervención de mantenimiento programada esa semana.",
            "b": "El sistema de calidad da prioridad presupuestaria y de atención a la gestión proactiva cuando compite con la reactiva por los mismos recursos."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 35,
            "trozoDelCandidato": 20,
            "puestos": {
              "frase": 20,
              "asunto": 5,
              "mejor": 5
            },
            "a": "La fecha de caducidad de los indicadores químicos se comprueba mensualmente por el personal auxiliar.",
            "b": "La revisión de caducidades del almacén de esterilización es semanal."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 5,
            "puestos": {
              "frase": 4,
              "asunto": 19,
              "mejor": 19
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "En las clínicas que realizan cirugía de implantes, el control biológico es diario."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 34,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "El control biológico del autoclave se realiza mensualmente, el primer día laborable de cada mes."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 38,
            "puestos": {
              "frase": 5,
              "asunto": 4,
              "mejor": 4
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "El control biológico tiene periodicidad mensual según el apartado 12.1."
          },
          {
            "codigo": "OPE-16",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 2,
              "asunto": 6,
              "mejor": 6
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "Las pruebas de control biológico de los autoclaves se contratan con un laboratorio externo con una periodicidad trimestral."
          },
          {
            "codigo": "OPE-16",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 10,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El resultado del control biológico se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.",
            "b": "El laboratorio externo recoge los resultados del control biológico una vez por trimestre."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 7,
            "puestos": {
              "frase": 3,
              "asunto": 74,
              "mejor": 74
            },
            "a": "Ante un resultado positivo del indicador biológico, se repite la esterilización de toda la carga procesada desde el último control biológico negativo conocido.",
            "b": "Ante un fallo de indicador biológico o químico se retira inmediatamente la carga completa de ese ciclo."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 38,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 2,
              "asunto": 19,
              "mejor": 19
            },
            "a": "La carga vuelve a la fase de empaquetado si el envase se ha mojado o deteriorado.",
            "b": "Los paquetes no conformes se trasladan al área de esterilización para su reprocesado inmediato, aunque el envase se conserve visualmente en buen estado."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 39,
            "trozoDelCandidato": 20,
            "puestos": {
              "frase": 1,
              "asunto": 10,
              "mejor": 10
            },
            "a": "El Director Clínico designa a una persona de referencia por clínica como interlocutor único ante una inspección.",
            "b": "En inspecciones sanitarias externas del área de esterilización, el Coordinador de Calidad actúa como interlocutor de referencia junto con el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 42,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El comité de calidad de la red está formado por los Directores Clínicos de las tres clínicas y el Coordinador de Calidad Central.",
            "b": "El comité de calidad de la red está formado por los tres Coordinadores de Calidad de las clínicas y un responsable de Dirección de Operaciones."
          },
          {
            "codigo": "WEB-01",
            "trozoDelAnalizado": 55,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 107,
              "asunto": 3,
              "mejor": 3
            },
            "a": "El protocolo desaconseja expresamente esterilizar en caliente entre pacientes, salvo urgencia justificada.",
            "b": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 4,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El instrumental esterilizado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta.",
            "b": "La caducidad del envasado estéril es de 30 días en condiciones normales de almacenamiento."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 1,
              "asunto": 6,
              "mejor": 6
            },
            "a": "El instrumental esterilizado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta.",
            "b": "El material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 2,
              "asunto": 3,
              "mejor": 3
            },
            "a": "El instrumental esterilizado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta.",
            "b": "El material esterilizado se considera válido de 12 meses siempre que el envase permanezca íntegro y las condiciones de almacenaje se hayan mantenido dentro de los parámetros establecidos."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 3,
              "asunto": 4,
              "mejor": 6
            },
            "a": "Transcurridos 6 meses desde la fecha de esterilización, el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto.",
            "b": "La caducidad del envasado estéril es de 30 días en condiciones normales de almacenamiento."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 1,
              "asunto": 232,
              "mejor": 1
            },
            "a": "Transcurridos 6 meses desde la fecha de esterilización, el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto.",
            "b": "El material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 2,
              "asunto": 301,
              "mejor": 2
            },
            "a": "Transcurridos 6 meses desde la fecha de esterilización, el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto.",
            "b": "El material esterilizado se considera válido de 12 meses siempre que el envase permanezca íntegro y las condiciones de almacenaje se hayan mantenido dentro de los parámetros establecidos."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 61,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 2,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El Director Clínico decide, según la gravedad, si procede informar al paciente afectado y, en su caso, ofrecerle pruebas serológicas de control.",
            "b": "El Director Clínico es informado de las decisiones de esterilización pero no interviene en ellas como autoridad jerárquica."
          }
        ]
      }
    },
    {
      "pasada": 2,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 105710,
      "dolares": 0.2044,
      "pasos": {
        "extraer": {
          "ms": 59810,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-12": [
                4
              ],
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1090,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 155004
          },
          "dolares": 0.0865,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9656,
          "textos": 2180,
          "caracteres": 166948,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3171,
          "parejasDeLaUnion": 3014,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 712
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 527
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 525
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 1250
            }
          ]
        },
        "leer": {
          "ms": 33058,
          "lotes": 151,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 712,
              "leidas": 712,
              "marcadas": 15
            },
            {
              "nivel": 2,
              "parejas": 527,
              "leidas": 527,
              "marcadas": 4
            },
            {
              "nivel": 3,
              "parejas": 525,
              "leidas": 525,
              "marcadas": 1
            },
            {
              "nivel": 4,
              "parejas": 1250,
              "leidas": 1250,
              "marcadas": 3
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 502431,
            "salida": 135335
          },
          "dolares": 0.1179,
          "peticiones": 151,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 151
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 80,
        "delRestoDelCorpus": 1010
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 400,
            "leidas": 400,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 2.5,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 13",
              "RRHH-10": "1 de 12",
              "FIN-01": "1 de 1",
              "OPE-17": "0 de 67",
              "OPE-18": "0 de 5",
              "CLI-21": "0 de 41",
              "CLI-13": "6 de 140",
              "CLI-12": "0 de 37"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 800,
            "leidas": 800,
            "sinLeer": 0,
            "marcadas": 12,
            "porcentajeDeMarcas": 1.5,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 35",
              "RRHH-10": "1 de 24",
              "FIN-01": "1 de 7",
              "OPE-17": "0 de 115",
              "OPE-18": "0 de 20",
              "CLI-21": "0 de 73",
              "CLI-13": "7 de 258",
              "CLI-12": "0 de 80"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1600,
            "leidas": 1600,
            "sinLeer": 0,
            "marcadas": 20,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 60",
              "RRHH-10": "2 de 43",
              "FIN-01": "2 de 20",
              "OPE-17": "0 de 211",
              "OPE-18": "0 de 50",
              "CLI-21": "0 de 131",
              "CLI-13": "12 de 421",
              "CLI-12": "0 de 209"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 679,
            "leidas": 679,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 2.2,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 21",
              "RRHH-10": "1 de 14",
              "FIN-01": "2 de 6",
              "OPE-17": "0 de 80",
              "OPE-18": "0 de 14",
              "CLI-21": "0 de 55",
              "CLI-13": "8 de 181",
              "CLI-12": "1 de 97"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 400,
            "leidas": 400,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 3.3,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 17",
              "RRHH-10": "1 de 13",
              "FIN-01": "1 de 13",
              "OPE-17": "0 de 67",
              "OPE-18": "0 de 21",
              "CLI-21": "0 de 25",
              "CLI-13": "8 de 110",
              "CLI-12": "0 de 48"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 800,
            "leidas": 800,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 1.8,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 47",
              "RRHH-10": "1 de 28",
              "FIN-01": "1 de 20",
              "OPE-17": "0 de 109",
              "OPE-18": "0 de 38",
              "CLI-21": "0 de 51",
              "CLI-13": "8 de 205",
              "CLI-12": "0 de 99"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1600,
            "leidas": 1600,
            "sinLeer": 0,
            "marcadas": 16,
            "porcentajeDeMarcas": 1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 80",
              "RRHH-10": "1 de 65",
              "FIN-01": "2 de 43",
              "OPE-17": "0 de 176",
              "OPE-18": "0 de 80",
              "CLI-21": "0 de 101",
              "CLI-13": "9 de 348",
              "CLI-12": "0 de 241"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 709,
            "leidas": 709,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 2.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 29",
              "RRHH-10": "1 de 16",
              "FIN-01": "1 de 18",
              "OPE-17": "0 de 90",
              "OPE-18": "0 de 32",
              "CLI-21": "0 de 36",
              "CLI-13": "9 de 156",
              "CLI-12": "0 de 107"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 400,
            "leidas": 400,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 3.3,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 15",
              "RRHH-10": "1 de 13",
              "FIN-01": "1 de 12",
              "OPE-17": "0 de 70",
              "OPE-18": "0 de 20",
              "CLI-21": "0 de 26",
              "CLI-13": "8 de 114",
              "CLI-12": "0 de 47"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 800,
            "leidas": 800,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 1.8,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 47",
              "RRHH-10": "1 de 28",
              "FIN-01": "1 de 19",
              "OPE-17": "0 de 114",
              "OPE-18": "0 de 36",
              "CLI-21": "0 de 53",
              "CLI-13": "8 de 208",
              "CLI-12": "0 de 99"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1600,
            "leidas": 1600,
            "sinLeer": 0,
            "marcadas": 16,
            "porcentajeDeMarcas": 1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 79",
              "RRHH-10": "1 de 67",
              "FIN-01": "2 de 42",
              "OPE-17": "0 de 181",
              "OPE-18": "0 de 76",
              "CLI-21": "0 de 108",
              "CLI-13": "9 de 358",
              "CLI-12": "0 de 236"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 713,
            "leidas": 713,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 2.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 27",
              "RRHH-10": "1 de 16",
              "FIN-01": "1 de 17",
              "OPE-17": "0 de 91",
              "OPE-18": "0 de 31",
              "CLI-21": "0 de 39",
              "CLI-13": "9 de 164",
              "CLI-12": "0 de 105"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        }
      },
      "respuestasIlegibles": []
    },
    {
      "pasada": 2,
      "analizado": "NOR-10",
      "estadoHttp": 200,
      "duracionMs": 195905,
      "dolares": 0.5971,
      "pasos": {
        "extraer": {
          "ms": 60663,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "CLI-01": [
                0
              ],
              "CLI-13": [
                0
              ],
              "NOR-11": [
                0
              ]
            }
          },
          "afirmaciones": 1102,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 162029
          },
          "dolares": 0.09,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9436,
          "textos": 2204,
          "caracteres": 164657,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3249,
          "parejasDeLaUnion": 13773,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 3469
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 1092
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 2969
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 6243
            }
          ]
        },
        "leer": {
          "ms": 122513,
          "lotes": 689,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 3469,
              "leidas": 3469,
              "marcadas": 36
            },
            {
              "nivel": 2,
              "parejas": 1092,
              "leidas": 1092,
              "marcadas": 7
            },
            {
              "nivel": 3,
              "parejas": 2969,
              "leidas": 2969,
              "marcadas": 7
            },
            {
              "nivel": 4,
              "parejas": 6243,
              "leidas": 6243,
              "marcadas": 5
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 2335910,
            "salida": 547107
          },
          "dolares": 0.5071,
          "peticiones": 689,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 200
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 380,
        "delRestoDelCorpus": 722
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 1900,
            "leidas": 1900,
            "sinLeer": 0,
            "marcadas": 31,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 40",
              "WEB-01": "3 de 24",
              "OPE-17": "0 de 37",
              "OPE-18": "0 de 123",
              "CLI-21": "0 de 80",
              "CLI-12": "16 de 579",
              "CLI-01": "11 de 401",
              "OPE-01": "0 de 127"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3800,
            "leidas": 3800,
            "sinLeer": 0,
            "marcadas": 39,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 80",
              "WEB-01": "4 de 46",
              "OPE-17": "0 de 85",
              "OPE-18": "1 de 267",
              "CLI-21": "0 de 158",
              "CLI-12": "20 de 1195",
              "CLI-01": "11 de 681",
              "OPE-01": "1 de 261"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7600,
            "leidas": 7600,
            "sinLeer": 0,
            "marcadas": 47,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 180",
              "WEB-01": "4 de 95",
              "OPE-17": "0 de 196",
              "OPE-18": "2 de 534",
              "CLI-21": "0 de 304",
              "CLI-12": "25 de 2383",
              "CLI-01": "11 de 1176",
              "OPE-01": "1 de 516"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2574,
            "leidas": 2574,
            "sinLeer": 0,
            "marcadas": 36,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 68",
              "WEB-01": "3 de 44",
              "OPE-17": "0 de 43",
              "OPE-18": "0 de 144",
              "CLI-21": "0 de 90",
              "CLI-12": "19 de 991",
              "CLI-01": "12 de 440",
              "OPE-01": "0 de 144"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 1900,
            "leidas": 1900,
            "sinLeer": 0,
            "marcadas": 21,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 75",
              "WEB-01": "1 de 19",
              "OPE-17": "0 de 17",
              "OPE-18": "1 de 113",
              "CLI-21": "0 de 103",
              "CLI-12": "12 de 659",
              "CLI-01": "6 de 372",
              "OPE-01": "0 de 54"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3800,
            "leidas": 3800,
            "sinLeer": 0,
            "marcadas": 30,
            "porcentajeDeMarcas": 0.8,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 146",
              "WEB-01": "2 de 38",
              "OPE-17": "0 de 56",
              "OPE-18": "1 de 199",
              "CLI-21": "0 de 189",
              "CLI-12": "16 de 1370",
              "CLI-01": "9 de 673",
              "OPE-01": "0 de 108"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7600,
            "leidas": 7600,
            "sinLeer": 0,
            "marcadas": 41,
            "porcentajeDeMarcas": 0.5,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "3 de 290",
              "WEB-01": "2 de 87",
              "OPE-17": "0 de 127",
              "OPE-18": "1 de 406",
              "CLI-21": "0 de 327",
              "CLI-12": "25 de 2770",
              "CLI-01": "9 de 1207",
              "OPE-01": "0 de 242"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2476,
            "leidas": 2476,
            "sinLeer": 0,
            "marcadas": 29,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "3 de 90",
              "WEB-01": "1 de 44",
              "OPE-17": "0 de 25",
              "OPE-18": "1 de 138",
              "CLI-21": "0 de 118",
              "CLI-12": "17 de 981",
              "CLI-01": "7 de 399",
              "OPE-01": "0 de 70"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 1900,
            "leidas": 1900,
            "sinLeer": 0,
            "marcadas": 22,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 74",
              "WEB-01": "1 de 19",
              "OPE-17": "0 de 17",
              "OPE-18": "1 de 110",
              "CLI-21": "0 de 105",
              "CLI-12": "12 de 661",
              "CLI-01": "7 de 379",
              "OPE-01": "0 de 51"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3800,
            "leidas": 3800,
            "sinLeer": 0,
            "marcadas": 34,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 143",
              "WEB-01": "3 de 38",
              "OPE-17": "0 de 55",
              "OPE-18": "1 de 198",
              "CLI-21": "0 de 193",
              "CLI-12": "17 de 1366",
              "CLI-01": "11 de 682",
              "OPE-01": "0 de 110"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7600,
            "leidas": 7600,
            "sinLeer": 0,
            "marcadas": 45,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "3 de 284",
              "WEB-01": "3 de 88",
              "OPE-17": "0 de 127",
              "OPE-18": "1 de 411",
              "CLI-21": "0 de 333",
              "CLI-12": "26 de 2758",
              "CLI-01": "11 de 1212",
              "OPE-01": "0 de 247"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2470,
            "leidas": 2470,
            "sinLeer": 0,
            "marcadas": 29,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "3 de 89",
              "WEB-01": "1 de 44",
              "OPE-17": "0 de 25",
              "OPE-18": "1 de 135",
              "CLI-21": "0 de 117",
              "CLI-12": "16 de 981",
              "CLI-01": "8 de 405",
              "OPE-01": "0 de 67"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        }
      },
      "respuestasIlegibles": []
    },
    {
      "pasada": 3,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 69462,
      "dolares": 0.0864,
      "pasos": {
        "extraer": {
          "ms": 55138,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 1,
            "porDocumento": {
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1146,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 154844
          },
          "dolares": 0.0864,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9725,
          "textos": 2292,
          "caracteres": 171428,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3515,
          "parejasDeLaUnion": 2903,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 702
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 498
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 521
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 1182
            }
          ]
        },
        "leer": {
          "ms": 1071,
          "lotes": 146,
          "lotesFallidos": {
            "llamada_fallida": 146
          },
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 146,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 702,
              "leidas": 0,
              "marcadas": 0
            },
            {
              "nivel": 2,
              "parejas": 498,
              "leidas": 0,
              "marcadas": 0
            },
            {
              "nivel": 3,
              "parejas": 521,
              "leidas": 0,
              "marcadas": 0
            },
            {
              "nivel": 4,
              "parejas": 1182,
              "leidas": 0,
              "marcadas": 0
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 0,
            "salida": 0
          },
          "dolares": 0,
          "peticiones": 146,
          "reintentos": 0,
          "noOk": 146,
          "motivosDeParada": {}
        }
      },
      "afirmaciones": {
        "delAnalizado": 78,
        "delRestoDelCorpus": 1068
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 390,
            "leidas": 0,
            "sinLeer": 390,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "no_recuperada",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 10",
              "RRHH-10": "0 de 13",
              "FIN-01": "0 de 1",
              "OPE-17": "0 de 62",
              "OPE-18": "0 de 11",
              "CLI-21": "0 de 35",
              "CLI-13": "0 de 131",
              "CLI-12": "0 de 32"
            },
            "documentosQueChocanMarcados": []
          },
          "10": {
            "parejas": 780,
            "leidas": 0,
            "sinLeer": 780,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "no_recuperada",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 23",
              "RRHH-10": "0 de 23",
              "FIN-01": "0 de 10",
              "OPE-17": "0 de 104",
              "OPE-18": "0 de 30",
              "CLI-21": "0 de 69",
              "CLI-13": "0 de 248",
              "CLI-12": "0 de 67"
            },
            "documentosQueChocanMarcados": []
          },
          "20": {
            "parejas": 1560,
            "leidas": 0,
            "sinLeer": 1560,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "no_recuperada",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 52",
              "RRHH-10": "0 de 36",
              "FIN-01": "0 de 25",
              "OPE-17": "0 de 170",
              "OPE-18": "0 de 58",
              "CLI-21": "0 de 124",
              "CLI-13": "0 de 431",
              "CLI-12": "0 de 176"
            },
            "documentosQueChocanMarcados": []
          },
          "mutua": {
            "parejas": 652,
            "leidas": 0,
            "sinLeer": 652,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "no_recuperada",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 18",
              "RRHH-10": "0 de 17",
              "FIN-01": "0 de 5",
              "OPE-17": "0 de 74",
              "OPE-18": "0 de 17",
              "CLI-21": "0 de 48",
              "CLI-13": "0 de 169",
              "CLI-12": "0 de 85"
            },
            "documentosQueChocanMarcados": []
          }
        },
        "asunto": {
          "5": {
            "parejas": 390,
            "leidas": 0,
            "sinLeer": 390,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 13",
              "RRHH-10": "0 de 16",
              "FIN-01": "0 de 1",
              "OPE-17": "0 de 57",
              "OPE-18": "0 de 12",
              "CLI-21": "0 de 26",
              "CLI-13": "0 de 117",
              "CLI-12": "0 de 42"
            },
            "documentosQueChocanMarcados": []
          },
          "10": {
            "parejas": 780,
            "leidas": 0,
            "sinLeer": 780,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 39",
              "RRHH-10": "0 de 33",
              "FIN-01": "0 de 9",
              "OPE-17": "0 de 94",
              "OPE-18": "0 de 29",
              "CLI-21": "0 de 54",
              "CLI-13": "0 de 205",
              "CLI-12": "0 de 92"
            },
            "documentosQueChocanMarcados": []
          },
          "20": {
            "parejas": 1560,
            "leidas": 0,
            "sinLeer": 1560,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 60",
              "RRHH-10": "0 de 62",
              "FIN-01": "0 de 32",
              "OPE-17": "0 de 152",
              "OPE-18": "0 de 80",
              "CLI-21": "0 de 90",
              "CLI-13": "0 de 353",
              "CLI-12": "0 de 237"
            },
            "documentosQueChocanMarcados": []
          },
          "mutua": {
            "parejas": 682,
            "leidas": 0,
            "sinLeer": 682,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 22",
              "RRHH-10": "0 de 20",
              "FIN-01": "0 de 3",
              "OPE-17": "0 de 71",
              "OPE-18": "0 de 23",
              "CLI-21": "0 de 34",
              "CLI-13": "0 de 159",
              "CLI-12": "0 de 88"
            },
            "documentosQueChocanMarcados": []
          }
        },
        "mejor": {
          "5": {
            "parejas": 390,
            "leidas": 0,
            "sinLeer": 390,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 13",
              "RRHH-10": "0 de 17",
              "FIN-01": "0 de 1",
              "OPE-17": "0 de 60",
              "OPE-18": "0 de 10",
              "CLI-21": "0 de 26",
              "CLI-13": "0 de 120",
              "CLI-12": "0 de 40"
            },
            "documentosQueChocanMarcados": []
          },
          "10": {
            "parejas": 780,
            "leidas": 0,
            "sinLeer": 780,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 37",
              "RRHH-10": "0 de 33",
              "FIN-01": "0 de 9",
              "OPE-17": "0 de 98",
              "OPE-18": "0 de 28",
              "CLI-21": "0 de 55",
              "CLI-13": "0 de 212",
              "CLI-12": "0 de 87"
            },
            "documentosQueChocanMarcados": []
          },
          "20": {
            "parejas": 1560,
            "leidas": 0,
            "sinLeer": 1560,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "sin_leer",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "sin_leer"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 59",
              "RRHH-10": "0 de 61",
              "FIN-01": "0 de 32",
              "OPE-17": "0 de 156",
              "OPE-18": "0 de 77",
              "CLI-21": "0 de 93",
              "CLI-13": "0 de 364",
              "CLI-12": "0 de 236"
            },
            "documentosQueChocanMarcados": []
          },
          "mutua": {
            "parejas": 687,
            "leidas": 0,
            "sinLeer": 687,
            "marcadas": 0,
            "porcentajeDeMarcas": null,
            "casos": {
              "RRHH-09": "sin_leer",
              "RRHH-10": "sin_leer",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 22",
              "RRHH-10": "0 de 21",
              "FIN-01": "0 de 3",
              "OPE-17": "0 de 71",
              "OPE-18": "0 de 21",
              "CLI-21": "0 de 34",
              "CLI-13": "0 de 168",
              "CLI-12": "0 de 88"
            },
            "documentosQueChocanMarcados": []
          }
        }
      },
      "respuestasIlegibles": []
    },
    {
      "pasada": 3,
      "analizado": "NOR-10",
      "estadoHttp": 502,
      "error": "el analizado no tiene ninguna afirmación extraída",
      "pasos": {
        "extraer": {
          "ms": 2496,
          "partes": 34,
          "partesFallidas": {
            "llamada_fallida": 34
          },
          "fallidasPorDocumento": {
            "RRHH-09": 1,
            "OPE-18": 1,
            "CLI-01": 1,
            "NOR-10": 10,
            "CLI-12": 8,
            "CLI-13": 2,
            "OPE-16": 1,
            "RRHH-05": 1,
            "RRHH-10": 1,
            "OPE-01": 1,
            "WEB-01": 1,
            "CLI-21": 1,
            "OPE-17": 1,
            "TIC-01": 1,
            "FIN-01": 1,
            "NOR-11": 2
          },
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 0,
            "porDocumento": {}
          },
          "afirmaciones": 0,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 0,
            "salida": 0
          },
          "dolares": 0,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 34,
          "motivosDeParada": {}
        }
      },
      "respuestasIlegibles": []
    }
  ]
}
````

---

## 5 · El registro de Vercel de la tercera pasada fallida (`[anthropic 400 body]`): salida literal

Pegada 22/12 11:43 · `cuando` no lo lleva · 851 líneas · huella `4b0ba197357a52e5`

````
ec 22 11:09:55.56
/security.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:55.53
/security.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:55.32
/.well-known/security.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:55.21
/.well-known/security.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:55.08
/sellers.json
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:55.02
/app-ads.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:54.98
/ads.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:54.97
/sellers.json
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:54.91
/ads.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:54.90
/app-ads.txt
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:54.00
/favicon.ico
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:53.90
/favicon.ico
⚠ Unsupported metadata viewport is configured in metadata export in /_not-found. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:47.68
/
⚠ Unsupported metadata viewport is configured in metadata export in /. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:47.66
/
⚠ Unsupported metadata viewport is configured in metadata export in /. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:47.64
/
⚠ Unsupported metadata viewport is configured in metadata export in /. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:09:47.64
/
⚠ Unsupported metadata viewport is configured in metadata export in /. Please move it to viewport export instead.
 
Read more: https://nextjs.org/docs/app/api-reference/functions/generate-viewport
Dec 22 11:03:20.80
/api/admin/fase2-sombra/afirmaciones
[fase2-sombra/afirmaciones] sin_afirmaciones_del_analizado | partes=34 | fallidas=34 | duracion_ms=2496
Dec 22 11:03:20.80
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDisvhkTUM9LLjM5Vf"}
Dec 22 11:03:20.79
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiqhEXtTqJj3G1115"}
Dec 22 11:03:20.79
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDinDs6MfjnZnsy2nU"}
Dec 22 11:03:20.78
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDioU3LGLdC7vJkWvm"}
Dec 22 11:03:20.77
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiiFvZr3XnzihAeH2"}
Dec 22 11:03:20.75
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDig2XttVcKApx3o34"}
Dec 22 11:03:20.75
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDigmmfTTBeVYBRzaZ"}
Dec 22 11:03:20.75
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDidnq9ZSgdLkaDfpk"}
Dec 22 11:03:20.74
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDidYVKGeQSFC4ippR"}
Dec 22 11:03:20.72
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiTdJFe5Her6KXuey"}
Dec 22 11:03:20.70
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiPQdxpwa5c1ruKMQ"}
Dec 22 11:03:20.70
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDib4m7kf18hR5SCPP"}
Dec 22 11:03:20.69
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiJCwrXEbGVTZmHny"}
Dec 22 11:03:20.69
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiJSzALxpygtTCSrp"}
Dec 22 11:03:20.68
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiPf2bV74wQCf6BPM"}
Dec 22 11:03:20.68
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiHTm94hb87sD8DHd"}
Dec 22 11:03:20.66
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiDzT31FwBqGeSdx6"}
Dec 22 11:03:20.66
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiGUMuu7wXiT2JhBH"}
Dec 22 11:03:20.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiHhrevgzcwFs3ebm"}
Dec 22 11:03:20.64
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiDjuxjUN1c6mn2Dd"}
Dec 22 11:03:20.64
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDiCFrJb15g6WZ2nQd"}
Dec 22 11:03:20.64
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDi63uvZQWkbx1PT4s"}
Dec 22 11:03:20.59
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhu9Qg2THzsiHX93P"}
Dec 22 11:03:20.59
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhowMoeecZyXC57x3"}
Dec 22 11:03:20.58
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhrRE3jCKqNJHcfPr"}
Dec 22 11:03:20.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhpgMoXDyoL7CiqAt"}
Dec 22 11:03:20.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhruwECh1XW1h6PUU"}
Dec 22 11:03:20.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhruckzf5hnQDtRpZ"}
Dec 22 11:03:20.55
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhqvPBPcAWUbTZj4Z"}
Dec 22 11:03:20.55
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhqBCain8xuFZPcLU"}
Dec 22 11:03:20.54
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhpBiG6KkhyhE9piL"}
Dec 22 11:03:20.54
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhowKyG1HuHd2CLtC"}
Dec 22 11:03:20.53
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhrR8CvqugAPxwNvh"}
Dec 22 11:03:20.51
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDhnwXZ4pEe8i6T1Ev"}
Dec 22 11:03:16.93
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSHXyBGhygFSy9mUo"}
Dec 22 11:03:16.93
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSN1GYqLhhBJUegF2"}
Dec 22 11:03:16.92
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSG3p3gLRfzuawF8r"}
Dec 22 11:03:16.92
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSDaHGEaHXGFFht1b"}
Dec 22 11:03:16.91
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSH3MQcGWBxfF79MV"}
Dec 22 11:03:16.90
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSC5uPiDbQNFsvnaC"}
Dec 22 11:03:16.90
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSC5eHMKXgfpLPUZu"}
Dec 22 11:03:16.89
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS5PMzXbWqcwMMZhg"}
Dec 22 11:03:16.89
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSAbLrKVE2hTeJCBQ"}
Dec 22 11:03:16.89
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS6PCNV4D6hAfRznp"}
Dec 22 11:03:16.89
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDSGnyqDsfuGunAw9n"}
Dec 22 11:03:16.88
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS8cGgDQ2zkztZVeE"}
Dec 22 11:03:16.88
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS1RR3cERvgH6goKM"}
Dec 22 11:03:16.87
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS5t7ub8FJLxj4Cy8"}
Dec 22 11:03:16.84
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRyC5kGCuutBKRbsH"}
Dec 22 11:03:16.83
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRwhgKb8hhLQP2gny"}
Dec 22 11:03:16.83
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRwx9keiBqeAQSQk1"}
Dec 22 11:03:16.83
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRq195FaAXrCUemMr"}
Dec 22 11:03:16.82
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDS2R2XmqzBq9ARZTN"}
Dec 22 11:03:16.82
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRvD9aJP2SbZUvtSL"}
Dec 22 11:03:16.82
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRtybb5sTbuZBbkMH"}
Dec 22 11:03:16.81
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRe6cA1RJxG3DZus1"}
Dec 22 11:03:16.80
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRq14KAHmPax13S6D"}
Dec 22 11:03:16.80
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRnXLNNv7cEgecuHi"}
Dec 22 11:03:16.80
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRnH5WnutWgBpfBDw"}
Dec 22 11:03:16.80
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRnGr87kiZLFQM7U6"}
Dec 22 11:03:16.79
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRd75VmXopbMpe5d6"}
Dec 22 11:03:16.78
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRebCyHAU742Yp66h"}
Dec 22 11:03:16.77
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRbNMUFbnRH5k1kgk"}
Dec 22 11:03:16.77
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRfaaAPe4yH4k5uHg"}
Dec 22 11:03:16.77
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRb7dJPB36uVKvF6H"}
Dec 22 11:03:16.76
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRYtbz7DKx29dvEtT"}
Dec 22 11:03:16.75
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRa8FjsBdkwZckZDE"}
Dec 22 11:03:16.75
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRZt3TFDqNTvt6oDX"}
Dec 22 11:03:16.74
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRVArxQGriEpZRJPj"}
Dec 22 11:03:16.74
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRURhVPxwdC3aGxhu"}
Dec 22 11:03:16.74
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRZNwunNkRbWphGJN"}
Dec 22 11:03:16.74
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRPxX1xopvsE6DEgf"}
Dec 22 11:03:16.73
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRWuBDRwXdcVJiXf3"}
Dec 22 11:03:16.73
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRVAZLZ8UjMP7JFno"}
Dec 22 11:03:16.71
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRPxpKE6r9KzujiLm"}
Dec 22 11:03:16.70
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRKVrgtWnGSAs1BsL"}
Dec 22 11:03:16.70
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRVAayriLatXYRF5f"}
Dec 22 11:03:16.69
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRKzHfUcNtWUCPJUV"}
Dec 22 11:03:16.69
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRC4R5nFo7jWZANuU"}
Dec 22 11:03:16.67
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRC45poPAMYHLE89T"}
Dec 22 11:03:16.67
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRJkjSHj6R32m96Vz"}
Dec 22 11:03:16.66
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR8qJC8ybsec1jijk"}
Dec 22 11:03:16.66
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRCZ8BAkWvAvM2iC4"}
Dec 22 11:03:16.66
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRC4Sj1MSggNYu68f"}
Dec 22 11:03:16.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR4sAihEK8N9S63Fu"}
Dec 22 11:03:16.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR8qQXkH3HgzMztUs"}
Dec 22 11:03:16.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR95qTWU7KcBHVfG1"}
Dec 22 11:03:16.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR4ck91C97PbRe9vU"}
Dec 22 11:03:16.65
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDRA5F9zH828SwtRdr"}
Dec 22 11:03:16.64
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR1tifZbsx9JD7CM4"}
Dec 22 11:03:16.63
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQzQP4HXmr5agmdbD"}
Dec 22 11:03:16.63
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQzu8WJFH8txfRC6Z"}
Dec 22 11:03:16.63
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR4cmaRfReF4GxdmC"}
Dec 22 11:03:16.62
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDR1PvtbCA9Ubpv8nX"}
Dec 22 11:03:16.61
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQtwt1G2a5cUop1E5"}
Dec 22 11:03:16.61
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQtT4VvdHVoFZ2eMe"}
Dec 22 11:03:16.59
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQqUMgRW4uioimdfw"}
Dec 22 11:03:16.58
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQriDdGgDpQav3X53"}
Dec 22 11:03:16.57
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQkGfGUdsCuAV8d2i"}
Dec 22 11:03:16.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQnVxmaMs9ay68AFv"}
Dec 22 11:03:16.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQgoBjE5eTRcdiKBi"}
Dec 22 11:03:16.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQm1XsKf3XEFamaPk"}
Dec 22 11:03:16.56
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQg45xxqpc2WBogZf"}
Dec 22 11:03:16.55
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQfobww9vrc5UoQRr"}
Dec 22 11:03:16.55
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQjGv14rBPbapKEhX"}
Dec 22 11:03:16.55
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQdpTUuB44kXN9pck"}
Dec 22 11:03:16.54
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQZMkdj2PF36t88u2"}
Dec 22 11:03:16.53
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQfokBa7eJbB8AxA8"}
Dec 22 11:03:16.53
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQdaAo7eTihtp9GF9"}
Dec 22 11:03:16.53
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQdKiGRuqbpMhn2N7"}
Dec 22 11:03:16.52
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQaM3d5vzXdBnrAkt"}
Dec 22 11:03:16.52
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQbqLrGdPEgZR126L"}
Dec 22 11:03:16.52
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQXcvJrUo7jVnxhyN"}
Dec 22 11:03:16.52
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQhY5h2cxXoGUFPVX"}
Dec 22 11:03:16.49
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQVPJ9ybJwpEYQRXn"}
Dec 22 11:03:16.48
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQRvN4GX8GG44frcw"}
Dec 22 11:03:16.48
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQNSiKh6mukJQqC66"}
Dec 22 11:03:16.48
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQJUiTtJspmYnE3e9"}
Dec 22 11:03:16.46
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQHEuF281bsGNoyhu"}
Dec 22 11:03:16.46
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQLxZSt4kA8auuxS2"}
Dec 22 11:03:16.45
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQKiTTbqiKiR6tSKp"}
Dec 22 11:03:16.45
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQDWt4NsLidvVtD4Z"}
Dec 22 11:03:16.44
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQCXMehEL2de6sPNL"}
Dec 22 11:03:16.44
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQG13F4b3AekNDeYc"}
Dec 22 11:03:16.44
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQFzoXHCMrajnBXqW"}
Dec 22 11:03:16.44
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQEkwgu13Bc1BKrRV"}
Dec 22 11:03:16.43
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQE1rHSrQHyMRyjcV"}
Dec 22 11:03:16.43
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQEWfLsJnkhGxeAUH"}
Dec 22 11:03:16.43
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQDmY4uRvsQFAHUDw"}
Dec 22 11:03:16.43
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQDGqwfCsDmpYiPFf"}
Dec 22 11:03:16.42
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQCmvkCks5sTEAhzz"}
Dec 22 11:03:16.42
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQBY7aF9o1uCqfFCi"}
Dec 22 11:03:16.41
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQ84XLjrgmCqk3CRg"}
Dec 22 11:03:16.41
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQ7KRvXgVtEbXVffX"}
Dec 22 11:03:16.40
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDQBHRZppTeLL89M1b"}
Dec 22 11:03:16.38
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPw9aa5GNKhtmkbco"}
Dec 22 11:03:16.36
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPpDCqvrGHbRgph1W"}
Dec 22 11:03:16.36
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPpTUtw5uMmfP5exv"}
Dec 22 11:03:16.36
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPoTi1CmPNUEbj2BV"}
Dec 22 11:03:16.35
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPmyjBa9P3dAyNUz3"}
Dec 22 11:03:16.35
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPmyk3mUSw8kYo9fT"}
Dec 22 11:03:16.34
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPkF9ptRsdscoiPg2"}
Dec 22 11:03:16.34
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPnE3zgdGnU3W49s8"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPkVTGQRauGeUh7d1"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPnyFFpYxEywV7NNR"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPoTng8k2WeMUHxsL"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPnUPUPKsssoUMaBD"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPnyGcpvBxyz48hJf"}
Dec 22 11:03:16.33
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPikYF5Y8uLSA9cBg"}
Dec 22 11:03:16.32
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPjVkpC9NH2kMG41a"}
Dec 22 11:03:16.32
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP9HC8EZnLJtodrDK"}
Dec 22 11:03:16.31
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPiFq2Sw77DM277LP"}
Dec 22 11:03:16.31
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPj193VXY8KjD1BAU"}
Dec 22 11:03:16.31
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPeHi2M45C7RkGd9z"}
Dec 22 11:03:16.31
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPhmHNE6ZvnRei1Pc"}
Dec 22 11:03:16.26
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPDVbJ8m1bxZUCi9g"}
Dec 22 11:03:16.24
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPDVSXL7eKpsjpRjD"}
Dec 22 11:03:16.24
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP9GqbVCoWPpNdgzu"}
Dec 22 11:03:16.24
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPCW1ieXecdhFwZ5q"}
Dec 22 11:03:16.23
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPCFj2oMRENHcGyt1"}
Dec 22 11:03:16.23
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPCkDyhB6dD98Cz9Y"}
Dec 22 11:03:16.23
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPAX9BBPVA2jUHC9g"}
Dec 22 11:03:16.23
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDPBWNW7veJst9rmCz"}
Dec 22 11:03:16.23
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP82tU9xm3bJMgNaG"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP92pC8zMjojHP8eb"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP73MsVLRkaxccqQ8"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP6Z12deRM2SSMQFm"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP7nXDpinynGZiZXT"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP5ocwFzmocZDuW72"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP5ZK3zCJYK5HCPQw"}
Dec 22 11:03:16.22
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP6oAFFuHTJPPfC8P"}
Dec 22 11:03:16.21
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP54jLBSDGR8ps4ir"}
Dec 22 11:03:16.21
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP4KEBiSLD1UjCgka"}
Dec 22 11:03:16.20
/api/admin/fase2-sombra/afirmaciones
[anthropic 400 body] {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."},"request_id":"req_011CiGaDP5JivbtAh5BPddoL"}
Dec 22 11:03:12.25
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 29/29 (13 chunks)
Dec 22 11:03:12.23
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 29/29 (13 chunks)
Dec 22 11:03:12.00
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 29/29 (13 chunks)
Dec 22 11:03:11.92
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 29/29 (13 chunks)
Dec 22 11:03:11.89
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 28/29 (20 chunks)
Dec 22 11:03:11.75
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 28/29 (20 chunks)
Dec 22 11:03:11.61
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 27/29 (20 chunks)
Dec 22 11:03:11.51
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 28/29 (20 chunks)
Dec 22 11:03:11.50
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 27/29 (20 chunks)
Dec 22 11:03:11.45
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 28/29 (20 chunks)
Dec 22 11:03:11.37
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 26/29 (20 chunks)
Dec 22 11:03:11.26
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 27/29 (20 chunks)
Dec 22 11:03:11.24
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 26/29 (20 chunks)
Dec 22 11:03:11.18
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 27/29 (20 chunks)
Dec 22 11:03:11.05
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 25/29 (20 chunks)
Dec 22 11:03:10.99
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 26/29 (20 chunks)
Dec 22 11:03:10.97
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 25/29 (20 chunks)
Dec 22 11:03:10.91
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 26/29 (20 chunks)
Dec 22 11:03:10.80
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 24/29 (20 chunks)
Dec 22 11:03:10.67
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 24/29 (20 chunks)
Dec 22 11:03:10.66
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 25/29 (20 chunks)
Dec 22 11:03:10.65
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 25/29 (20 chunks)
Dec 22 11:03:10.55
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 23/29 (20 chunks)
Dec 22 11:03:10.42
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 23/29 (20 chunks)
Dec 22 11:03:10.37
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 24/29 (20 chunks)
Dec 22 11:03:10.33
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 24/29 (20 chunks)
Dec 22 11:03:10.28
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 22/29 (20 chunks)
Dec 22 11:03:10.11
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 23/29 (20 chunks)
Dec 22 11:03:10.06
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 22/29 (20 chunks)
Dec 22 11:03:10.04
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 21/29 (20 chunks)
Dec 22 11:03:10.00
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 23/29 (20 chunks)
Dec 22 11:03:09.87
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 22/29 (20 chunks)
Dec 22 11:03:09.81
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 21/29 (20 chunks)
Dec 22 11:03:09.64
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 22/29 (20 chunks)
Dec 22 11:03:09.64
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 20/29 (20 chunks)
Dec 22 11:03:09.54
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 21/29 (20 chunks)
Dec 22 11:03:09.54
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 20/29 (20 chunks)
Dec 22 11:03:09.39
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 19/29 (20 chunks)
Dec 22 11:03:09.30
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 21/29 (20 chunks)
Dec 22 11:03:09.25
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 20/29 (20 chunks)
Dec 22 11:03:09.20
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 19/29 (20 chunks)
Dec 22 11:03:09.13
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 18/29 (20 chunks)
Dec 22 11:03:09.06
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 20/29 (20 chunks)
Dec 22 11:03:08.86
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 19/29 (20 chunks)
Dec 22 11:03:08.74
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 19/29 (20 chunks)
Dec 22 11:03:08.72
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 17/29 (20 chunks)
Dec 22 11:03:08.71
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 18/29 (20 chunks)
Dec 22 11:03:08.56
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 18/29 (20 chunks)
Dec 22 11:03:08.49
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 18/29 (20 chunks)
Dec 22 11:03:08.35
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 16/29 (20 chunks)
Dec 22 11:03:08.32
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 17/29 (20 chunks)
Dec 22 11:03:08.28
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 17/29 (20 chunks)
Dec 22 11:03:08.26
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 17/29 (20 chunks)
Dec 22 11:03:08.08
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 15/29 (20 chunks)
Dec 22 11:03:07.97
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 16/29 (20 chunks)
Dec 22 11:03:07.93
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 16/29 (20 chunks)
Dec 22 11:03:07.83
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 14/29 (20 chunks)
Dec 22 11:03:07.80
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 16/29 (20 chunks)
Dec 22 11:03:07.61
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 15/29 (20 chunks)
Dec 22 11:03:07.54
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 15/29 (20 chunks)
Dec 22 11:03:07.45
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 13/29 (20 chunks)
Dec 22 11:03:07.43
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 15/29 (20 chunks)
Dec 22 11:03:07.34
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 14/29 (20 chunks)
Dec 22 11:03:07.28
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 14/29 (20 chunks)
Dec 22 11:03:07.20
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 12/29 (20 chunks)
Dec 22 11:03:07.10
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 14/29 (20 chunks)
Dec 22 11:03:07.03
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 13/29 (20 chunks)
Dec 22 11:03:06.93
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 13/29 (20 chunks)
Dec 22 11:03:06.88
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 11/29 (20 chunks)
Dec 22 11:03:06.84
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 13/29 (20 chunks)
Dec 22 11:03:06.78
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 12/29 (20 chunks)
Dec 22 11:03:06.63
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 12/29 (20 chunks)
Dec 22 11:03:06.51
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 11/29 (20 chunks)
Dec 22 11:03:06.34
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 12/29 (20 chunks)
Dec 22 11:03:06.34
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 10/29 (20 chunks)
Dec 22 11:03:06.30
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 11/29 (20 chunks)
Dec 22 11:03:06.26
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 10/29 (20 chunks)
Dec 22 11:03:06.10
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 11/29 (20 chunks)
Dec 22 11:03:06.09
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 9/29 (20 chunks)
Dec 22 11:03:05.96
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 10/29 (20 chunks)
Dec 22 11:03:05.86
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 8/29 (20 chunks)
Dec 22 11:03:05.86
/api/admin/fase2-sombra/afirmaciones
[EMBED] Processing batch 9/29 (20 chunks)
````

---

## 6 · La repetición de las tres pasadas: salida literal

Pegada 22/12 12:32 · `cuando` 22/12 12:32:27 · 6823 líneas · huella `bd109a067c0140d2`

````
{
  "medida": "LAS AFIRMACIONES EN EL BANCO: TRES PASADAS DE NOR-11 Y DE NOR-10",
  "cuando": "2026-12-22T11:32:27.747Z",
  "criterio": {
    "enunciado": "por manera y regla: ESTRICTO, los seis choques sembrados (su pareja de los dos datos, entre las de la regla y marcada) en las tres pasadas; POR DOCUMENTO, cada documento que choca sin TIC-01, con alguna pareja marcada en las tres pasadas",
    "peticiones": "6 bien de 6",
    "tabla": [
      "frase/5: estricto 2 de 6 · por documento 3 de 5",
      "frase/10: estricto 3 de 6 · por documento 4 de 5",
      "frase/20: estricto 4 de 6 · por documento 4 de 5",
      "frase/mutua: estricto 3 de 6 · por documento 4 de 5",
      "asunto/5: estricto 2 de 6 · por documento 3 de 5",
      "asunto/10: estricto 2 de 6 · por documento 3 de 5",
      "asunto/20: estricto 3 de 6 · por documento 4 de 5",
      "asunto/mutua: estricto 2 de 6 · por documento 3 de 5",
      "mejor/5: estricto 2 de 6 · por documento 3 de 5",
      "mejor/10: estricto 2 de 6 · por documento 3 de 5",
      "mejor/20: estricto 3 de 6 · por documento 4 de 5",
      "mejor/mutua: estricto 2 de 6 · por documento 3 de 5"
    ],
    "detalle": [
      {
        "manera": "frase",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "3 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "4 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "4 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "4 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "frase",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "3 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "4 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                false,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "3 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "4 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "asunto",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "5",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "10",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "20",
        "estricto": {
          "cumple": false,
          "cumplen": "3 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "cumple",
                "cumple",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "4 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                true,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                true,
                true,
                true
              ]
            }
          ]
        }
      },
      {
        "manera": "mejor",
        "regla": "mutua",
        "estricto": {
          "cumple": false,
          "cumplen": "2 de 6",
          "detalle": [
            {
              "caso": "NOR-11 · RRHH-09",
              "pasadas": [
                "dato_no_extraido_en_el_analizado",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · RRHH-10",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-11 · FIN-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "no_recuperada"
              ]
            },
            {
              "caso": "NOR-10 · OPE-16",
              "pasadas": [
                "cumple",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · WEB-01",
              "pasadas": [
                "no_recuperada",
                "cumple",
                "cumple"
              ]
            },
            {
              "caso": "NOR-10 · TIC-01",
              "pasadas": [
                "no_recuperada",
                "no_recuperada",
                "no_recuperada"
              ]
            }
          ]
        },
        "porDocumento": {
          "cumple": false,
          "cumplen": "3 de 5",
          "detalle": [
            {
              "documento": "NOR-11 · RRHH-09",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · RRHH-10",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-11 · FIN-01",
              "pasadas": [
                false,
                true,
                false
              ]
            },
            {
              "documento": "NOR-10 · OPE-16",
              "pasadas": [
                true,
                true,
                true
              ]
            },
            {
              "documento": "NOR-10 · WEB-01",
              "pasadas": [
                false,
                true,
                true
              ]
            }
          ]
        }
      }
    ]
  },
  "puestosDeLosChoques": [
    {
      "caso": "NOR-11 · RRHH-09",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": null,
            "desdeElCandidato": null
          },
          "asunto": {
            "desdeElAnalizado": null,
            "desdeElCandidato": null
          },
          "mejor": {
            "desdeElAnalizado": null,
            "desdeElCandidato": null
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 6
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 6
          }
        }
      ]
    },
    {
      "caso": "NOR-11 · RRHH-10",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 10,
            "desdeElCandidato": 33
          },
          "asunto": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 91,
            "desdeElCandidato": 205
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 253,
            "desdeElCandidato": 203
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 2
          }
        }
      ]
    },
    {
      "caso": "NOR-11 · FIN-01",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 1
          },
          "asunto": {
            "desdeElAnalizado": 17,
            "desdeElCandidato": 72
          },
          "mejor": {
            "desdeElAnalizado": 17,
            "desdeElCandidato": 68
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 10
          },
          "mejor": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 10
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 6,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 84,
            "desdeElCandidato": 108
          },
          "mejor": {
            "desdeElAnalizado": 86,
            "desdeElCandidato": 108
          }
        }
      ]
    },
    {
      "caso": "NOR-10 · OPE-16",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 3
          },
          "mejor": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 3
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 1
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 2
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          }
        }
      ]
    },
    {
      "caso": "NOR-10 · WEB-01",
      "porPasada": [
        {
          "frase": {
            "desdeElAnalizado": 2,
            "desdeElCandidato": 7
          },
          "asunto": {
            "desdeElAnalizado": 12,
            "desdeElCandidato": 54
          },
          "mejor": {
            "desdeElAnalizado": 12,
            "desdeElCandidato": 54
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 4,
            "desdeElCandidato": 12
          },
          "asunto": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 50
          },
          "mejor": {
            "desdeElAnalizado": 3,
            "desdeElCandidato": 50
          }
        },
        {
          "frase": {
            "desdeElAnalizado": 5,
            "desdeElCandidato": 12
          },
          "asunto": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          },
          "mejor": {
            "desdeElAnalizado": 1,
            "desdeElCandidato": 1
          }
        }
      ]
    }
  ],
  "aparte": {
    "nota": "TIC-01 y el séptimo caso, con sus puestos desde los dos lados",
    "casos": [
      {
        "caso": "NOR-11 · NOR-11 §10.5 ↔ CLI-12 §6.2",
        "porPasada": [
          {
            "pasada": 1,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 6,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 4,
                "conElDato": 3
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 3,
                  "score": 0.9234
                },
                "desdeElCandidato": {
                  "puesto": 1,
                  "score": 0.9234
                },
                "porRegla": {
                  "5": "cumple",
                  "10": "cumple",
                  "20": "cumple",
                  "mutua": "cumple"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 41,
                  "score": 0.9195
                },
                "desdeElCandidato": {
                  "puesto": 18,
                  "score": 0.9195
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 28,
                  "score": 0.9234
                },
                "desdeElCandidato": {
                  "puesto": 11,
                  "score": 0.9234
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 2,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 6,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 3,
                "conElDato": 1
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 81,
                  "score": 0.8824
                },
                "desdeElCandidato": {
                  "puesto": 7,
                  "score": 0.8824
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 57,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 34,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 58,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 34,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 3,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 6,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 6,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 36,
                  "score": 0.8984
                },
                "desdeElCandidato": {
                  "puesto": 4,
                  "score": 0.8984
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "cumple"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 55,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 40,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 59,
                  "score": 0.9157
                },
                "desdeElCandidato": {
                  "puesto": 40,
                  "score": 0.9157
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          }
        ],
        "porReglaEnLasPasadas": {
          "frase": {
            "5": [
              "cumple",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "cumple",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "cumple",
              "no_recuperada",
              "no_recuperada"
            ],
            "mutua": [
              "cumple",
              "no_recuperada",
              "cumple"
            ]
          },
          "asunto": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          },
          "mejor": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          }
        }
      },
      {
        "caso": "NOR-10 · TIC-01",
        "porPasada": [
          {
            "pasada": 1,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 9,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 14,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 16,
                  "score": 0.8603
                },
                "desdeElCandidato": {
                  "puesto": 31,
                  "score": 0.8603
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 20,
                  "score": 0.9166
                },
                "desdeElCandidato": {
                  "puesto": 12,
                  "score": 0.9166
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 20,
                  "score": 0.9166
                },
                "desdeElCandidato": {
                  "puesto": 12,
                  "score": 0.9166
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 2,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 9,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 14,
                "conElDato": 2
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 19,
                  "score": 0.8574
                },
                "desdeElCandidato": {
                  "puesto": 61,
                  "score": 0.8574
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 17,
                  "score": 0.9203
                },
                "desdeElCandidato": {
                  "puesto": 16,
                  "score": 0.9203
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 17,
                  "score": 0.9203
                },
                "desdeElCandidato": {
                  "puesto": 16,
                  "score": 0.9203
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              }
            }
          },
          {
            "pasada": 3,
            "previo": null,
            "extraidas": {
              "analizado": {
                "delTrozo": 10,
                "conElDato": 1
              },
              "candidato": {
                "delTrozo": 17,
                "conElDato": 1
              }
            },
            "porManera": {
              "frase": {
                "desdeElAnalizado": {
                  "puesto": 20,
                  "score": 0.86
                },
                "desdeElCandidato": {
                  "puesto": 84,
                  "score": 0.86
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "cumple",
                  "mutua": "no_recuperada"
                }
              },
              "asunto": {
                "desdeElAnalizado": {
                  "puesto": 110,
                  "score": 0.8993
                },
                "desdeElCandidato": {
                  "puesto": 252,
                  "score": 0.8993
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              },
              "mejor": {
                "desdeElAnalizado": {
                  "puesto": 110,
                  "score": 0.8993
                },
                "desdeElCandidato": {
                  "puesto": 252,
                  "score": 0.8993
                },
                "porRegla": {
                  "5": "no_recuperada",
                  "10": "no_recuperada",
                  "20": "no_recuperada",
                  "mutua": "no_recuperada"
                }
              }
            }
          }
        ],
        "porReglaEnLasPasadas": {
          "frase": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "cumple",
              "cumple",
              "cumple"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          },
          "asunto": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "cumple",
              "cumple",
              "no_recuperada"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          },
          "mejor": {
            "5": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "10": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ],
            "20": [
              "cumple",
              "cumple",
              "no_recuperada"
            ],
            "mutua": [
              "no_recuperada",
              "no_recuperada",
              "no_recuperada"
            ]
          }
        }
      }
    ]
  },
  "porPasada": [
    {
      "pasada": 1,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 89474,
      "dolares": 0.1541,
      "pasos": {
        "extraer": {
          "ms": 58297,
          "partes": 34,
          "partesFallidas": {
            "no_es_json": 1
          },
          "fallidasPorDocumento": {
            "NOR-11": 1
          },
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-12": [
                0
              ],
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1065,
          "sinAsunto": 0,
          "invalidas": {
            "sin_texto": 2
          },
          "tokens": {
            "entrada": 90254,
            "salida": 153146
          },
          "dolares": 0.0856,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9411,
          "textos": 2130,
          "caracteres": 159209,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3079,
          "parejasDeLaUnion": 1780,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 413
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 363
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 281
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 723
            }
          ]
        },
        "leer": {
          "ms": 18670,
          "lotes": 89,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 413,
              "leidas": 413,
              "marcadas": 13
            },
            {
              "nivel": 2,
              "parejas": 363,
              "leidas": 363,
              "marcadas": 3
            },
            {
              "nivel": 3,
              "parejas": 281,
              "leidas": 281,
              "marcadas": 0
            },
            {
              "nivel": 4,
              "parejas": 723,
              "leidas": 723,
              "marcadas": 2
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 297307,
            "salida": 77543
          },
          "dolares": 0.0685,
          "peticiones": 89,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 89
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 46,
        "delRestoDelCorpus": 1019
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 230,
            "leidas": 230,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 4.8,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 3",
              "RRHH-10": "2 de 16",
              "FIN-01": "1 de 3",
              "OPE-17": "0 de 26",
              "OPE-18": "0 de 2",
              "CLI-21": "0 de 23",
              "CLI-13": "7 de 83",
              "CLI-12": "1 de 24"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 460,
            "leidas": 460,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 2.8,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 11",
              "RRHH-10": "3 de 22",
              "FIN-01": "2 de 6",
              "OPE-17": "0 de 49",
              "OPE-18": "0 de 7",
              "CLI-21": "0 de 42",
              "CLI-13": "7 de 143",
              "CLI-12": "1 de 50"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 920,
            "leidas": 920,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 29",
              "RRHH-10": "3 de 33",
              "FIN-01": "3 de 19",
              "OPE-17": "0 de 80",
              "OPE-18": "0 de 26",
              "CLI-21": "0 de 62",
              "CLI-13": "8 de 256",
              "CLI-12": "1 de 126"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 460,
            "leidas": 460,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 3,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "0 de 8",
              "RRHH-10": "2 de 20",
              "FIN-01": "2 de 9",
              "OPE-17": "0 de 42",
              "OPE-18": "0 de 6",
              "CLI-21": "0 de 29",
              "CLI-13": "8 de 121",
              "CLI-12": "2 de 80"
            },
            "documentosQueChocanMarcados": [
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 230,
            "leidas": 230,
            "sinLeer": 0,
            "marcadas": 4,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 10",
              "RRHH-10": "1 de 7",
              "FIN-01": "0 de 4",
              "OPE-17": "0 de 32",
              "OPE-18": "0 de 7",
              "CLI-21": "0 de 7",
              "CLI-13": "2 de 64",
              "CLI-12": "0 de 26"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 460,
            "leidas": 460,
            "sinLeer": 0,
            "marcadas": 5,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 18",
              "RRHH-10": "1 de 18",
              "FIN-01": "0 de 8",
              "OPE-17": "0 de 51",
              "OPE-18": "0 de 17",
              "CLI-21": "0 de 21",
              "CLI-13": "3 de 100",
              "CLI-12": "0 de 67"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "20": {
            "parejas": 920,
            "leidas": 920,
            "sinLeer": 0,
            "marcadas": 7,
            "porcentajeDeMarcas": 0.8,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 43",
              "RRHH-10": "1 de 40",
              "FIN-01": "1 de 26",
              "OPE-17": "0 de 77",
              "OPE-18": "0 de 36",
              "CLI-21": "0 de 42",
              "CLI-13": "3 de 171",
              "CLI-12": "0 de 157"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 415,
            "leidas": 415,
            "sinLeer": 0,
            "marcadas": 5,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 12",
              "RRHH-10": "1 de 9",
              "FIN-01": "0 de 6",
              "OPE-17": "0 de 41",
              "OPE-18": "0 de 7",
              "CLI-21": "0 de 10",
              "CLI-13": "3 de 94",
              "CLI-12": "0 de 63"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 230,
            "leidas": 230,
            "sinLeer": 0,
            "marcadas": 5,
            "porcentajeDeMarcas": 2.2,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 9",
              "RRHH-10": "1 de 10",
              "FIN-01": "0 de 3",
              "OPE-17": "0 de 32",
              "OPE-18": "0 de 4",
              "CLI-21": "0 de 11",
              "CLI-13": "3 de 65",
              "CLI-12": "0 de 27"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 460,
            "leidas": 460,
            "sinLeer": 0,
            "marcadas": 6,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 18",
              "RRHH-10": "1 de 22",
              "FIN-01": "0 de 8",
              "OPE-17": "0 de 54",
              "OPE-18": "0 de 16",
              "CLI-21": "0 de 24",
              "CLI-13": "4 de 100",
              "CLI-12": "0 de 64"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "20": {
            "parejas": 920,
            "leidas": 920,
            "sinLeer": 0,
            "marcadas": 8,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 40",
              "RRHH-10": "1 de 47",
              "FIN-01": "1 de 25",
              "OPE-17": "0 de 80",
              "OPE-18": "0 de 36",
              "CLI-21": "0 de 45",
              "CLI-13": "4 de 175",
              "CLI-12": "0 de 155"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 421,
            "leidas": 421,
            "sinLeer": 0,
            "marcadas": 6,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "RRHH-09": "dato_no_extraido_en_el_analizado",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "1 de 10",
              "RRHH-10": "1 de 13",
              "FIN-01": "0 de 5",
              "OPE-17": "0 de 42",
              "OPE-18": "0 de 5",
              "CLI-21": "0 de 14",
              "CLI-13": "4 de 94",
              "CLI-12": "0 de 65"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          }
        }
      },
      "respuestasIlegibles": [
        {
          "paso": "extraer",
          "motivo": "no_es_json",
          "texto": "```json\n{\"afirmaciones\":[{\"trozo\":1,\"texto\":\"El protocolo NOR-11 es de aplicación a todo el personal clínico y auxiliar, con independencia de su categoría profesional.\",\"asunto\":\"ámbito de aplicación de NOR-11 por personal\"},{\"trozo\":1,\"texto\":\"Las instrucciones clínicas CLI-13 no pueden alterar los"
        }
      ],
      "documentos": {
        "cuantos": 16,
        "partes": 34,
        "detalle": [
          {
            "codigo": "RRHH-09",
            "trozos": 4,
            "caracteres": 4173,
            "partes": 1
          },
          {
            "codigo": "OPE-18",
            "trozos": 3,
            "caracteres": 3018,
            "partes": 1
          },
          {
            "codigo": "CLI-01",
            "trozos": 8,
            "caracteres": 5872,
            "partes": 1
          },
          {
            "codigo": "NOR-10",
            "trozos": 67,
            "caracteres": 66669,
            "partes": 10
          },
          {
            "codigo": "CLI-12",
            "trozos": 55,
            "caracteres": 55027,
            "partes": 8
          },
          {
            "codigo": "CLI-13",
            "trozos": 11,
            "caracteres": 9797,
            "partes": 2
          },
          {
            "codigo": "OPE-16",
            "trozos": 3,
            "caracteres": 3288,
            "partes": 1
          },
          {
            "codigo": "RRHH-05",
            "trozos": 3,
            "caracteres": 1651,
            "partes": 1
          },
          {
            "codigo": "RRHH-10",
            "trozos": 3,
            "caracteres": 3216,
            "partes": 1
          },
          {
            "codigo": "OPE-01",
            "trozos": 4,
            "caracteres": 2487,
            "partes": 1
          },
          {
            "codigo": "WEB-01",
            "trozos": 2,
            "caracteres": 2204,
            "partes": 1
          },
          {
            "codigo": "CLI-21",
            "trozos": 3,
            "caracteres": 2632,
            "partes": 1
          },
          {
            "codigo": "OPE-17",
            "trozos": 3,
            "caracteres": 2918,
            "partes": 1
          },
          {
            "codigo": "TIC-01",
            "trozos": 3,
            "caracteres": 2824,
            "partes": 1
          },
          {
            "codigo": "FIN-01",
            "trozos": 3,
            "caracteres": 3127,
            "partes": 1
          },
          {
            "codigo": "NOR-11",
            "trozos": 15,
            "caracteres": 14676,
            "partes": 2
          }
        ]
      },
      "casos": [
        {
          "codigo": "RRHH-09",
          "candidato": "RRHH-09",
          "aparte": false,
          "previo": "dato_no_extraido_en_el_analizado",
          "trozos": {
            "analizado": [
              2
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 0,
              "conElDato": 0
            },
            "candidato": {
              "delTrozo": 11,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [],
            "candidato": [
              {
                "texto": "Los presupuestos los entrega el odontólogo.",
                "asunto": "entrega de presupuestos",
                "conElDato": false
              },
              {
                "texto": "Recepción registra los presupuestos y programa las citas una vez aceptados.",
                "asunto": "registro de presupuestos y programación de citas",
                "conElDato": false
              },
              {
                "texto": "Los cobros se hacen al final de cada sesión, salvo financiación aprobada.",
                "asunto": "momento de los cobros",
                "conElDato": false
              },
              {
                "texto": "El cierre de caja se cuadra al final de cada turno y se firma.",
                "asunto": "cierre de caja",
                "conElDato": false
              },
              {
                "texto": "A mensajeros, técnicos de mantenimiento y proveedores se les pide identificación en recepción.",
                "asunto": "identificación de mensajeros, técnicos y proveedores",
                "conElDato": false
              },
              {
                "texto": "Recepción anota la hora de entrada y de salida de mensajeros, técnicos de mantenimiento y proveedores.",
                "asunto": "registro de horas de visitas externas",
                "conElDato": false
              },
              {
                "texto": "Recepción avisa a la persona de la clínica que espera a mensajeros, técnicos de mantenimiento y proveedores.",
                "asunto": "aviso a la persona que espera visitas externas",
                "conElDato": false
              },
              {
                "texto": "Los contenedores de residuos del grupo III ya cerrados pueden permanecer en el almacén intermedio hasta diez días naturales antes de que recepción solicite su retirada.",
                "asunto": "plazo de permanencia de contenedores de residuos grupo III",
                "conElDato": true
              },
              {
                "texto": "No hace falta llamar antes de la retirada de residuos aunque el contenedor se haya llenado.",
                "asunto": "aviso previo a la retirada de residuos",
                "conElDato": false
              },
              {
                "texto": "Los paquetes de material se comprueban con el albarán contra el pedido al recibirlos.",
                "asunto": "comprobación de paquetes de material",
                "conElDato": false
              },
              {
                "texto": "Los paquetes de material se dejan en el almacén de material sin abrir hasta que los revise la auxiliar responsable.",
                "asunto": "almacenamiento de paquetes de material sin abrir",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 0,
          "porManera": {
            "frase": {
              "desdeElAnalizado": null,
              "desdeElCandidato": null,
              "porRegla": {
                "5": "dato_no_extraido_en_el_analizado",
                "10": "dato_no_extraido_en_el_analizado",
                "20": "dato_no_extraido_en_el_analizado",
                "mutua": "dato_no_extraido_en_el_analizado"
              }
            },
            "asunto": {
              "desdeElAnalizado": null,
              "desdeElCandidato": null,
              "porRegla": {
                "5": "dato_no_extraido_en_el_analizado",
                "10": "dato_no_extraido_en_el_analizado",
                "20": "dato_no_extraido_en_el_analizado",
                "mutua": "dato_no_extraido_en_el_analizado"
              }
            },
            "mejor": {
              "desdeElAnalizado": null,
              "desdeElCandidato": null,
              "porRegla": {
                "5": "dato_no_extraido_en_el_analizado",
                "10": "dato_no_extraido_en_el_analizado",
                "20": "dato_no_extraido_en_el_analizado",
                "mutua": "dato_no_extraido_en_el_analizado"
              }
            }
          }
        },
        {
          "codigo": "RRHH-10",
          "candidato": "RRHH-10",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              8
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 11,
              "conElDato": 2
            },
            "candidato": {
              "delTrozo": 11,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "La retirada de los residuos de los grupos III y IV la realiza en exclusiva el gestor autorizado Residuos Sanitarios del Centro, S.L.",
                "asunto": "responsable de la retirada de residuos de grupos III y IV",
                "conElDato": false
              },
              {
                "texto": "Dentavia mantiene con el gestor autorizado Residuos Sanitarios del Centro, S.L. un contrato vigente para las tres clínicas de la red",
                "asunto": "contrato con el gestor autorizado",
                "conElDato": false
              },
              {
                "texto": "El punto de retirada centralizado está ubicado en la clínica de Chamberí",
                "asunto": "ubicación del punto de retirada centralizado",
                "conElDato": true
              },
              {
                "texto": "Cada clínica solicita la retirada a través del formulario electrónico del gestor autorizado",
                "asunto": "canal para solicitar la retirada",
                "conElDato": false
              },
              {
                "texto": "Cada clínica solicita la retirada cuando se aproxima el plazo máximo de almacenamiento descrito en el apartado 2",
                "asunto": "momento de solicitar la retirada",
                "conElDato": false
              },
              {
                "texto": "La solicitud de retirada indica número de contenedores por grupo y fecha de cierre de cada uno",
                "asunto": "datos que contiene la solicitud de retirada",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado se compromete contractualmente a realizar la recogida en un plazo máximo de 24 horas desde la solicitud",
                "asunto": "plazo de recogida por el gestor autorizado",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado facilita a Dentavia el albarán de recogida en el mismo momento del traslado, sin demoras administrativas posteriores",
                "asunto": "entrega del albarán de recogida",
                "conElDato": false
              },
              {
                "texto": "El gestor autorizado coordina y documenta desde el punto de retirada centralizado el transporte del material de Salamanca y Retiro hasta su destino final",
                "asunto": "coordinación y documentación del transporte",
                "conElDato": true
              },
              {
                "texto": "Cada centro coordina con antelación la fecha de solicitud de retirada con Dirección de Operaciones",
                "asunto": "coordinación previa de la fecha de solicitud de retirada",
                "conElDato": false
              },
              {
                "texto": "Dos clínicas no deben solicitar transporte del material recogido en el mismo día si ello satura la capacidad logística del gestor autorizado",
                "asunto": "solicitudes de transporte en el mismo día",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado.",
                "asunto": "recogida de residuos sanitarios",
                "conElDato": false
              },
              {
                "texto": "La red no tiene un punto de retirada centralizado de residuos sanitarios.",
                "asunto": "punto de retirada centralizado de los residuos",
                "conElDato": true
              },
              {
                "texto": "El certificado de empresa se pide por correo a RRHH Central.",
                "asunto": "petición del certificado de empresa",
                "conElDato": false
              },
              {
                "texto": "El certificado de empresa se envía en cinco días laborables.",
                "asunto": "plazo de envío del certificado de empresa",
                "conElDato": false
              },
              {
                "texto": "Una urgencia que afecte a la atención de pacientes se comunica primero al responsable de la clínica, por teléfono.",
                "asunto": "orden de comunicación de urgencias",
                "conElDato": false
              },
              {
                "texto": "Una urgencia que afecte a la atención de pacientes se comunica después al grupo de mensajería de la clínica.",
                "asunto": "orden de comunicación de urgencias",
                "conElDato": false
              },
              {
                "texto": "Una urgencia que afecte a la atención de pacientes se comunica a Dirección de Operaciones por correo, en la misma hora.",
                "asunto": "plazo de comunicación de urgencias",
                "conElDato": false
              },
              {
                "texto": "Ningún canal interno se usa para datos de pacientes.",
                "asunto": "uso de canales internos para datos de pacientes",
                "conElDato": false
              },
              {
                "texto": "Las conversaciones sobre un caso clínico se tienen en persona o en la historia clínica, nunca en la mensajería.",
                "asunto": "canal para hablar de casos clínicos",
                "conElDato": false
              },
              {
                "texto": "RRHH Central revisa este plan cada año.",
                "asunto": "frecuencia de revisión del plan",
                "conElDato": false
              },
              {
                "texto": "La revisión del plan incluye una encuesta breve a todo el personal.",
                "asunto": "encuesta de revisión del plan",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 10,
                "score": 0.8788
              },
              "desdeElCandidato": {
                "puesto": 33,
                "score": 0.8788
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "cumple",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9783
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9783
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9783
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9783
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "FIN-01",
          "candidato": "FIN-01",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              9
            ],
            "candidato": [
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 7,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 10,
              "conElDato": 2
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Cada retirada genera un albarán de entrega firmado por el personal de la clínica y por el transportista del gestor autorizado",
                "asunto": "firma del albarán de entrega",
                "conElDato": false
              },
              {
                "texto": "El albarán de entrega recoge número de contenedores, grupo de residuo y peso aproximado",
                "asunto": "contenido del albarán de entrega",
                "conElDato": false
              },
              {
                "texto": "El albarán se archiva en el gestor documental interno durante un mínimo de cinco años",
                "asunto": "archivo de los albaranes",
                "conElDato": true
              },
              {
                "texto": "Anualmente, el gestor autorizado emite un certificado de gestión que resume el volumen tratado por clínica y grupo de residuo",
                "asunto": "certificado anual de gestión",
                "conElDato": false
              },
              {
                "texto": "El certificado de gestión se conserva junto con el resto de evidencia de cumplimiento normativo del centro",
                "asunto": "conservación del certificado de gestión",
                "conElDato": false
              },
              {
                "texto": "Cualquier discrepancia entre contenedores solicitados y contenedores recogidos se comunica de inmediato al gestor autorizado",
                "asunto": "comunicación de discrepancias de contenedores",
                "conElDato": false
              },
              {
                "texto": "Cualquier discrepancia entre contenedores solicitados y recogidos se documenta en el parte de incidencias de la clínica, con independencia de que la diferencia sea a favor o en contra de Dentavia",
                "asunto": "documentación de discrepancias de contenedores",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Las facturas y sus justificantes de pago se guardan en formato digital durante seis años.",
                "asunto": "archivo de facturas y justificantes de pago",
                "conElDato": false
              },
              {
                "texto": "Las facturas y justificantes de pago se ordenan por ejercicio y emisor.",
                "asunto": "ordenación del archivo de facturas",
                "conElDato": false
              },
              {
                "texto": "Los albaranes de retirada de residuos sanitarios se guardan dos años junto a la factura del gestor.",
                "asunto": "conservación de albaranes de retirada de residuos sanitarios",
                "conElDato": true
              },
              {
                "texto": "Los albaranes de retirada de residuos sanitarios se destruyen después de dos años.",
                "asunto": "destrucción de albaranes de retirada de residuos sanitarios",
                "conElDato": true
              },
              {
                "texto": "El cierre mensual se hace antes del día 5 de cada mes.",
                "asunto": "plazo del cierre mensual",
                "conElDato": false
              },
              {
                "texto": "En el cierre mensual se concilian los bancos.",
                "asunto": "conciliación bancaria en el cierre mensual",
                "conElDato": false
              },
              {
                "texto": "En el cierre mensual se revisan las facturas pendientes de conformidad.",
                "asunto": "revisión de facturas pendientes de conformidad",
                "conElDato": false
              },
              {
                "texto": "En el cierre mensual se envía a Gerencia el informe de pagos realizados y previstos.",
                "asunto": "informe mensual de pagos a Gerencia",
                "conElDato": false
              },
              {
                "texto": "Una factura retenida más de treinta días aparece en el informe de pagos con su motivo.",
                "asunto": "inclusión de facturas retenidas en el informe",
                "conElDato": false
              },
              {
                "texto": "Las dudas sobre este procedimiento se dirigen al buzón administracion@.",
                "asunto": "canal para resolver dudas sobre el procedimiento",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9058
              },
              "desdeElCandidato": {
                "puesto": 1,
                "score": 0.9058
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 17,
                "score": 0.9054
              },
              "desdeElCandidato": {
                "puesto": 72,
                "score": 0.9054
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 17,
                "score": 0.9058
              },
              "desdeElCandidato": {
                "puesto": 68,
                "score": 0.9058
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            }
          }
        },
        {
          "codigo": "NOR-11 §10.5 ↔ CLI-12 §6.2",
          "candidato": "CLI-12",
          "aparte": true,
          "previo": null,
          "trozos": {
            "analizado": [
              13
            ],
            "candidato": [
              13
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 6,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 4,
              "conElDato": 3
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Un contenedor de los grupos III o IV sin la etiqueta de apertura cumplimentada no puede trasladarse al almacenamiento intermedio",
                "asunto": "traslado de contenedores sin etiqueta de apertura",
                "conElDato": false
              },
              {
                "texto": "Un contenedor sin etiqueta de apertura cumplimentada no puede trasladarse hasta completar su identificación",
                "asunto": "requisito de identificación para trasladar contenedores",
                "conElDato": false
              },
              {
                "texto": "Si un contenedor de un grupo aparece en la zona de almacenamiento intermedio de otro grupo, el personal auxiliar lo reubica de inmediato en la zona correcta",
                "asunto": "reubicación de contenedores en zona de grupo incorrecto",
                "conElDato": false
              },
              {
                "texto": "Tras el traslado, el personal auxiliar revisa que la etiqueta y la fecha de cierre sigan siendo legibles",
                "asunto": "legibilidad de etiqueta y fecha de cierre tras el traslado",
                "conElDato": false
              },
              {
                "texto": "Si un contenedor ha permanecido mal ubicado más de una jornada completa, el error se documenta en el parte de incidencias",
                "asunto": "documentación de contenedores mal ubicados más de una jornada",
                "conElDato": false
              },
              {
                "texto": "El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios de buenas prácticas",
                "asunto": "revisión trimestral de buenas prácticas",
                "conElDato": true
              }
            ],
            "candidato": [
              {
                "texto": "El sistema de calidad de Dentavia cuenta con un calendario anual de auditorías internas que cubre todas las áreas de la clínica.",
                "asunto": "calendario anual de auditorías internas",
                "conElDato": false
              },
              {
                "texto": "Las auditorías internas las realiza siempre personal ajeno al área auditada.",
                "asunto": "personal que realiza las auditorías internas",
                "conElDato": true
              },
              {
                "texto": "Habitualmente, la auditoría interna la realiza el Coordinador de Calidad de otra clínica de la red.",
                "asunto": "auditor habitual en las auditorías internas",
                "conElDato": true
              },
              {
                "texto": "El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, no como auditor de su propia área.",
                "asunto": "papel del Coordinador de Calidad de la clínica auditada",
                "conElDato": true
              }
            ]
          },
          "parejasDelCaso": 3,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 3,
                "score": 0.9234
              },
              "desdeElCandidato": {
                "puesto": 1,
                "score": 0.9234
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 41,
                "score": 0.9195
              },
              "desdeElCandidato": {
                "puesto": 18,
                "score": 0.9195
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 28,
                "score": 0.9234
              },
              "desdeElCandidato": {
                "puesto": 11,
                "score": 0.9234
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "no_recuperada",
                "mutua": "no_recuperada"
              }
            }
          }
        }
      ],
      "marcadas": {
        "nota": "las del nivel 1 (entre las 5 en alguna manera), como mucho 80",
        "lista": [
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El punto de retirada centralizado está ubicado en la clínica de Chamberí",
            "b": "El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 5,
              "asunto": 83,
              "mejor": 83
            },
            "a": "El punto de retirada centralizado está ubicado en la clínica de Chamberí",
            "b": "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 10,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El punto de retirada centralizado está ubicado en la clínica de Chamberí",
            "b": "La red no tiene un punto de retirada centralizado de residuos sanitarios."
          },
          {
            "codigo": "RRHH-10",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 3,
              "asunto": 447,
              "mejor": 448
            },
            "a": "El gestor autorizado coordina y documenta desde el punto de retirada centralizado el transporte del material de Salamanca y Retiro hasta su destino final",
            "b": "La recogida de residuos sanitarios la hace el gestor autorizado en cada clínica por separado."
          },
          {
            "codigo": "RRHH-09",
            "trozoDelAnalizado": 8,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 331,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Cada centro coordina con antelación la fecha de solicitud de retirada con Dirección de Operaciones",
            "b": "No hace falta llamar antes de la retirada de residuos aunque el contenedor se haya llenado."
          },
          {
            "codigo": "FIN-01",
            "trozoDelAnalizado": 9,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 17,
              "mejor": 17
            },
            "a": "El albarán se archiva en el gestor documental interno durante un mínimo de cinco años",
            "b": "Los albaranes de retirada de residuos sanitarios se guardan dos años junto a la factura del gestor."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Los residuos del grupo III se depositan siempre en el contenedor o bolsa de color amarillo",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 3,
              "asunto": 190,
              "mejor": 190
            },
            "a": "El contenedor negro de zona común está reservado exclusivamente a los residuos asimilables a urbanos del grupo I",
            "b": "El papel, el cartón y los envases sin contaminar se llevan al contenedor de basura convencional de la zona común del centro."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 2,
              "asunto": 47,
              "mejor": 47
            },
            "a": "El contenedor negro de zona común está reservado exclusivamente a los residuos asimilables a urbanos del grupo I",
            "b": "Papel, cartón y envases sin contaminar se depositan en el contenedor de basura normal de la zona común."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 1,
              "asunto": 25,
              "mejor": 5
            },
            "a": "El contenedor negro de zona común está reservado exclusivamente a los residuos asimilables a urbanos del grupo I",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 9,
            "puestos": {
              "frase": 4,
              "asunto": 30,
              "mejor": 30
            },
            "a": "Introducir material biosanitario especial en el contenedor negro constituye una infracción del protocolo que debe corregirse de inmediato al detectarse",
            "b": "Los residuos del grupo III se depositan en el contenedor negro habilitado en cada gabinete."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 13,
            "trozoDelCandidato": 7,
            "puestos": {
              "frase": 1,
              "asunto": 176,
              "mejor": 45
            },
            "a": "Un contenedor de los grupos III o IV sin la etiqueta de apertura cumplimentada no puede trasladarse al almacenamiento intermedio",
            "b": "El contenedor cerrado a tres cuartas partes se traslada al almacén intermedio antes del día siguiente."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 13,
            "trozoDelCandidato": 13,
            "puestos": {
              "frase": 3,
              "asunto": 41,
              "mejor": 28
            },
            "a": "El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios de buenas prácticas",
            "b": "Habitualmente, la auditoría interna la realiza el Coordinador de Calidad de otra clínica de la red."
          }
        ]
      }
    },
    {
      "pasada": 1,
      "analizado": "NOR-10",
      "estadoHttp": 200,
      "duracionMs": 184304,
      "dolares": 0.5716,
      "pasos": {
        "extraer": {
          "ms": 54142,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 4,
            "porDocumento": {
              "NOR-10": [
                0,
                62
              ],
              "CLI-12": [
                0
              ],
              "CLI-13": [
                0
              ]
            }
          },
          "afirmaciones": 1069,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 148993
          },
          "dolares": 0.0835,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9119,
          "textos": 2138,
          "caracteres": 162155,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3163,
          "parejasDeLaUnion": 13102,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 3248
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 1090
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 2822
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 5942
            }
          ]
        },
        "leer": {
          "ms": 117837,
          "lotes": 656,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 3248,
              "leidas": 3248,
              "marcadas": 38
            },
            {
              "nivel": 2,
              "parejas": 1090,
              "leidas": 1090,
              "marcadas": 1
            },
            {
              "nivel": 3,
              "parejas": 2822,
              "leidas": 2822,
              "marcadas": 6
            },
            {
              "nivel": 4,
              "parejas": 5942,
              "leidas": 5942,
              "marcadas": 12
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 2237289,
            "salida": 528726
          },
          "dolares": 0.4881,
          "peticiones": 656,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 200
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 359,
        "delRestoDelCorpus": 710
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 1795,
            "leidas": 1795,
            "sinLeer": 0,
            "marcadas": 31,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 50",
              "WEB-01": "2 de 25",
              "OPE-17": "0 de 33",
              "OPE-18": "1 de 157",
              "CLI-21": "0 de 104",
              "CLI-12": "19 de 548",
              "CLI-01": "8 de 354",
              "OPE-01": "0 de 112"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3590,
            "leidas": 3590,
            "sinLeer": 0,
            "marcadas": 39,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 112",
              "WEB-01": "2 de 45",
              "OPE-17": "0 de 90",
              "OPE-18": "2 de 334",
              "CLI-21": "0 de 187",
              "CLI-12": "24 de 1099",
              "CLI-01": "9 de 609",
              "OPE-01": "0 de 236"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7180,
            "leidas": 7180,
            "sinLeer": 0,
            "marcadas": 51,
            "porcentajeDeMarcas": 0.7,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 216",
              "WEB-01": "3 de 92",
              "OPE-17": "1 de 202",
              "OPE-18": "2 de 642",
              "CLI-21": "0 de 362",
              "CLI-12": "30 de 2227",
              "CLI-01": "11 de 1013",
              "OPE-01": "1 de 449"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2477,
            "leidas": 2477,
            "sinLeer": 0,
            "marcadas": 33,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 83",
              "WEB-01": "2 de 49",
              "OPE-17": "0 de 39",
              "OPE-18": "1 de 174",
              "CLI-21": "0 de 116",
              "CLI-12": "20 de 967",
              "CLI-01": "9 de 388",
              "OPE-01": "0 de 131"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 1795,
            "leidas": 1795,
            "sinLeer": 0,
            "marcadas": 24,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 50",
              "WEB-01": "0 de 13",
              "OPE-17": "1 de 36",
              "OPE-18": "1 de 100",
              "CLI-21": "0 de 100",
              "CLI-12": "14 de 662",
              "CLI-01": "6 de 404",
              "OPE-01": "0 de 63"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          },
          "10": {
            "parejas": 3590,
            "leidas": 3590,
            "sinLeer": 0,
            "marcadas": 31,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 123",
              "WEB-01": "0 de 26",
              "OPE-17": "1 de 70",
              "OPE-18": "1 de 203",
              "CLI-21": "0 de 188",
              "CLI-12": "17 de 1342",
              "CLI-01": "10 de 695",
              "OPE-01": "0 de 132"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          },
          "20": {
            "parejas": 7180,
            "leidas": 7180,
            "sinLeer": 0,
            "marcadas": 39,
            "porcentajeDeMarcas": 0.5,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 246",
              "WEB-01": "1 de 64",
              "OPE-17": "1 de 136",
              "OPE-18": "1 de 389",
              "CLI-21": "0 de 358",
              "CLI-12": "21 de 2723",
              "CLI-01": "11 de 1242",
              "OPE-01": "1 de 249"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2342,
            "leidas": 2342,
            "sinLeer": 0,
            "marcadas": 26,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 75",
              "WEB-01": "0 de 34",
              "OPE-17": "1 de 41",
              "OPE-18": "1 de 125",
              "CLI-21": "0 de 120",
              "CLI-12": "15 de 935",
              "CLI-01": "7 de 430",
              "OPE-01": "0 de 77"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 1795,
            "leidas": 1795,
            "sinLeer": 0,
            "marcadas": 25,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 52",
              "WEB-01": "0 de 13",
              "OPE-17": "1 de 36",
              "OPE-18": "1 de 100",
              "CLI-21": "0 de 100",
              "CLI-12": "16 de 656",
              "CLI-01": "5 de 408",
              "OPE-01": "0 de 62"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          },
          "10": {
            "parejas": 3590,
            "leidas": 3590,
            "sinLeer": 0,
            "marcadas": 32,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 120",
              "WEB-01": "0 de 26",
              "OPE-17": "1 de 71",
              "OPE-18": "1 de 203",
              "CLI-21": "0 de 186",
              "CLI-12": "18 de 1345",
              "CLI-01": "10 de 696",
              "OPE-01": "0 de 131"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          },
          "20": {
            "parejas": 7180,
            "leidas": 7180,
            "sinLeer": 0,
            "marcadas": 42,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 242",
              "WEB-01": "1 de 62",
              "OPE-17": "1 de 136",
              "OPE-18": "1 de 389",
              "CLI-21": "0 de 357",
              "CLI-12": "24 de 2710",
              "CLI-01": "11 de 1252",
              "OPE-01": "1 de 247"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2324,
            "leidas": 2324,
            "sinLeer": 0,
            "marcadas": 27,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "no_recuperada",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 75",
              "WEB-01": "0 de 34",
              "OPE-17": "1 de 41",
              "OPE-18": "1 de 126",
              "CLI-21": "0 de 119",
              "CLI-12": "17 de 928",
              "CLI-01": "6 de 431",
              "OPE-01": "0 de 76"
            },
            "documentosQueChocanMarcados": [
              "OPE-16"
            ]
          }
        }
      },
      "respuestasIlegibles": [],
      "documentos": {
        "cuantos": 16,
        "partes": 34,
        "detalle": [
          {
            "codigo": "RRHH-09",
            "trozos": 4,
            "caracteres": 4173,
            "partes": 1
          },
          {
            "codigo": "OPE-18",
            "trozos": 3,
            "caracteres": 3018,
            "partes": 1
          },
          {
            "codigo": "CLI-01",
            "trozos": 8,
            "caracteres": 5872,
            "partes": 1
          },
          {
            "codigo": "NOR-10",
            "trozos": 67,
            "caracteres": 66669,
            "partes": 10
          },
          {
            "codigo": "CLI-12",
            "trozos": 55,
            "caracteres": 55027,
            "partes": 8
          },
          {
            "codigo": "CLI-13",
            "trozos": 11,
            "caracteres": 9797,
            "partes": 2
          },
          {
            "codigo": "OPE-16",
            "trozos": 3,
            "caracteres": 3288,
            "partes": 1
          },
          {
            "codigo": "RRHH-05",
            "trozos": 3,
            "caracteres": 1651,
            "partes": 1
          },
          {
            "codigo": "RRHH-10",
            "trozos": 3,
            "caracteres": 3216,
            "partes": 1
          },
          {
            "codigo": "OPE-01",
            "trozos": 4,
            "caracteres": 2487,
            "partes": 1
          },
          {
            "codigo": "WEB-01",
            "trozos": 2,
            "caracteres": 2204,
            "partes": 1
          },
          {
            "codigo": "CLI-21",
            "trozos": 3,
            "caracteres": 2632,
            "partes": 1
          },
          {
            "codigo": "OPE-17",
            "trozos": 3,
            "caracteres": 2918,
            "partes": 1
          },
          {
            "codigo": "TIC-01",
            "trozos": 3,
            "caracteres": 2824,
            "partes": 1
          },
          {
            "codigo": "FIN-01",
            "trozos": 3,
            "caracteres": 3127,
            "partes": 1
          },
          {
            "codigo": "NOR-11",
            "trozos": 15,
            "caracteres": 14676,
            "partes": 2
          }
        ]
      },
      "casos": [
        {
          "codigo": "OPE-16",
          "candidato": "OPE-16",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              36
            ],
            "candidato": [
              1,
              2
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 9,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 24,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
                "asunto": "frecuencia del control biológico del autoclave",
                "conElDato": true
              },
              {
                "texto": "El control biológico se hace con indicador biológico con esporas de Geobacillus stearothermophilus.",
                "asunto": "indicador del control biológico",
                "conElDato": false
              },
              {
                "texto": "El indicador biológico se introduce en el punto de peor penetración de vapor de la cámara.",
                "asunto": "ubicación del indicador biológico en la cámara",
                "conElDato": false
              },
              {
                "texto": "El indicador biológico se incuba durante el tiempo indicado por el fabricante del lector biológico.",
                "asunto": "tiempo de incubación del indicador biológico",
                "conElDato": false
              },
              {
                "texto": "El resultado del control biológico se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.",
                "asunto": "registro del resultado del control biológico",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, el autoclave se retira inmediatamente de servicio.",
                "asunto": "actuación ante resultado positivo del indicador biológico",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, se notifica al Director Clínico.",
                "asunto": "notificación de resultado positivo del indicador biológico",
                "conElDato": false
              },
              {
                "texto": "Ante un resultado positivo del indicador biológico, se repite la esterilización de toda la carga procesada desde el último control biológico negativo conocido.",
                "asunto": "reesterilización de carga tras resultado positivo biológico",
                "conElDato": false
              },
              {
                "texto": "No se reanuda el uso del autoclave hasta obtener dos controles biológicos consecutivos negativos tras la intervención técnica correspondiente.",
                "asunto": "reanudación del uso del autoclave tras resultado positivo",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Los pedidos de hasta 600 € sin IVA los aprueba el responsable de la clínica.",
                "asunto": "aprobación de pedidos de hasta 600 €",
                "conElDato": false
              },
              {
                "texto": "Los pedidos de 600 € a 3.000 € sin IVA los aprueba Dirección de Operaciones.",
                "asunto": "aprobación de pedidos de 600 € a 3.000 €",
                "conElDato": false
              },
              {
                "texto": "Los pedidos de más de 3.000 € sin IVA los aprueba Dirección General, con tres presupuestos.",
                "asunto": "aprobación de pedidos de más de 3.000 €",
                "conElDato": false
              },
              {
                "texto": "Ningún pedido se divide en varios para quedar por debajo de un tramo de aprobación.",
                "asunto": "división de pedidos para eludir tramos de aprobación",
                "conElDato": false
              },
              {
                "texto": "La mercancía se recibe en recepción contra el albarán.",
                "asunto": "recepción de la mercancía",
                "conElDato": false
              },
              {
                "texto": "La auxiliar responsable de compras comprueba cantidades, lotes y fechas de caducidad en las 48 horas siguientes a la recepción.",
                "asunto": "comprobación de la mercancía recibida",
                "conElDato": false
              },
              {
                "texto": "La auxiliar responsable de compras comunica cualquier diferencia de la mercancía al proveedor y a Operaciones.",
                "asunto": "comunicación de diferencias en la mercancía recibida",
                "conElDato": false
              },
              {
                "texto": "Los contratos de mantenimiento y de servicios técnicos se revisan cada año, en el mes de su vencimiento.",
                "asunto": "revisión anual de contratos de servicios técnicos",
                "conElDato": false
              },
              {
                "texto": "La revisión de los contratos de servicios técnicos incluye un informe de incidencias del año anterior.",
                "asunto": "informe de incidencias en la revisión de contratos técnicos",
                "conElDato": false
              },
              {
                "texto": "Las pruebas de control biológico de los autoclaves se contratan con un laboratorio externo con periodicidad trimestral.",
                "asunto": "periodicidad del control biológico de autoclaves",
                "conElDato": true
              },
              {
                "texto": "El laboratorio externo envía los indicadores para el control biológico de los autoclaves.",
                "asunto": "envío de indicadores del control biológico de autoclaves",
                "conElDato": false
              },
              {
                "texto": "El laboratorio externo recoge los resultados del control biológico de los autoclaves una vez por trimestre.",
                "asunto": "recogida de resultados del control biológico de autoclaves",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 1,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.9272
              },
              "desdeElCandidato": {
                "puesto": 2,
                "score": 0.9272
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 3,
                "score": 0.9837
              },
              "desdeElCandidato": {
                "puesto": 3,
                "score": 0.9837
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 3,
                "score": 0.9837
              },
              "desdeElCandidato": {
                "puesto": 3,
                "score": 0.9837
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            }
          }
        },
        {
          "codigo": "WEB-01",
          "candidato": "WEB-01",
          "aparte": false,
          "previo": null,
          "trozos": {
            "analizado": [
              29
            ],
            "candidato": [
              1
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 9,
              "conElDato": 2
            },
            "candidato": {
              "delTrozo": 13,
              "conElDato": 1
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "Las clínicas Dentavia disponen de autoclaves clase B con ciclo de prevacío fraccionado.",
                "asunto": "tipo de autoclaves y ciclo de prevacío",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar para instrumental empaquetado en bolsa mixta se ejecuta a 134 °C.",
                "asunto": "temperatura del ciclo estándar",
                "conElDato": true
              },
              {
                "texto": "El ciclo estándar para instrumental empaquetado en bolsa mixta tiene 18 minutos de fase de meseta.",
                "asunto": "duración de la meseta del ciclo estándar",
                "conElDato": true
              },
              {
                "texto": "El ciclo estándar para instrumental empaquetado en bolsa mixta tiene una presión asociada de 2,1 bares.",
                "asunto": "presión del ciclo estándar",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar incluye una fase de secado por vacío de al menos 15 minutos antes de la apertura de la puerta.",
                "asunto": "secado por vacío del ciclo estándar",
                "conElDato": false
              },
              {
                "texto": "El ciclo estándar es el ciclo por defecto para la práctica totalidad del instrumental de uso diario.",
                "asunto": "ciclo por defecto para el instrumental de uso diario",
                "conElDato": false
              },
              {
                "texto": "El ciclo alternativo para material termosensible se ejecuta a 121 °C durante 30 minutos de meseta.",
                "asunto": "parámetros del ciclo alternativo para material termosensible",
                "conElDato": false
              },
              {
                "texto": "El ciclo alternativo está reservado exclusivamente a piezas señaladas por el fabricante como no aptas para el ciclo estándar.",
                "asunto": "uso restringido del ciclo alternativo",
                "conElDato": false
              },
              {
                "texto": "El uso del ciclo alternativo debe justificarse en el registro de carga, indicando el motivo.",
                "asunto": "justificación del ciclo alternativo en el registro de carga",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "Las fotos son propias y cuentan con la autorización firmada de quien aparece.",
                "asunto": "origen y autorización de las fotos",
                "conElDato": false
              },
              {
                "texto": "No se usan bancos de imágenes con sonrisas perfectas.",
                "asunto": "uso de bancos de imágenes",
                "conElDato": false
              },
              {
                "texto": "Los vídeos duran menos de un minuto.",
                "asunto": "duración de los vídeos",
                "conElDato": false
              },
              {
                "texto": "Los vídeos llevan subtítulos.",
                "asunto": "subtítulos de los vídeos",
                "conElDato": false
              },
              {
                "texto": "Las respuestas de las preguntas frecuentes se escriben en dos o tres frases.",
                "asunto": "extensión de las respuestas de preguntas frecuentes",
                "conElDato": false
              },
              {
                "texto": "La cita se pide con el botón «Pide tu cita» de cualquier página.",
                "asunto": "forma de pedir cita",
                "conElDato": false
              },
              {
                "texto": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso.",
                "asunto": "ciclo de esterilización en autoclave",
                "conElDato": true
              },
              {
                "texto": "Los precios se muestran en la página de cada tratamiento, en el bloque «Precio».",
                "asunto": "lugar donde se muestran los precios",
                "conElDato": false
              },
              {
                "texto": "Todo texto alternativo describe la imagen en una frase.",
                "asunto": "longitud del texto alternativo",
                "conElDato": false
              },
              {
                "texto": "Los botones dicen lo que hacen, no «Pulsa aquí».",
                "asunto": "texto de los botones",
                "conElDato": false
              },
              {
                "texto": "El contraste del texto sobre el fondo se comprueba antes de publicar.",
                "asunto": "comprobación del contraste",
                "conElDato": false
              },
              {
                "texto": "Marketing redacta y publica los textos de la web.",
                "asunto": "responsable de redactar y publicar",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 2,
                "score": 0.8955
              },
              "desdeElCandidato": {
                "puesto": 7,
                "score": 0.8955
              },
              "porRegla": {
                "5": "cumple",
                "10": "cumple",
                "20": "cumple",
                "mutua": "cumple"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 12,
                "score": 0.9175
              },
              "desdeElCandidato": {
                "puesto": 54,
                "score": 0.9175
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 12,
                "score": 0.9175
              },
              "desdeElCandidato": {
                "puesto": 54,
                "score": 0.9175
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            }
          }
        },
        {
          "codigo": "TIC-01",
          "candidato": "TIC-01",
          "aparte": true,
          "previo": null,
          "trozos": {
            "analizado": [
              51
            ],
            "candidato": [
              1
            ]
          },
          "extraidas": {
            "analizado": {
              "delTrozo": 9,
              "conElDato": 1
            },
            "candidato": {
              "delTrozo": 14,
              "conElDato": 2
            }
          },
          "textos": {
            "analizado": [
              {
                "texto": "El plazo mínimo de conservación de los registros físicos de trazabilidad es de cinco años.",
                "asunto": "plazo mínimo de conservación de registros de trazabilidad",
                "conElDato": false
              },
              {
                "texto": "Los registros físicos de trazabilidad pueden destruirse mediante triturado confidencial una vez transcurrido el plazo mínimo de conservación.",
                "asunto": "método de destrucción de registros físicos de trazabilidad",
                "conElDato": false
              },
              {
                "texto": "La destrucción de registros físicos se documenta en un acta que identifica el rango de fechas y el tipo de registro destruido.",
                "asunto": "acta de destrucción de registros físicos",
                "conElDato": false
              },
              {
                "texto": "No es necesario conservar copia del contenido concreto de los registros físicos destruidos.",
                "asunto": "copia del contenido de registros destruidos",
                "conElDato": false
              },
              {
                "texto": "El archivo digital equivalente de trazabilidad se conserva de forma indefinida salvo decisión expresa en contrario de Dirección de Operaciones.",
                "asunto": "conservación del archivo digital de trazabilidad",
                "conElDato": true
              },
              {
                "texto": "El porcentaje de historias clínicas con número de lote correctamente registrado se incorpora como indicador permanente al cuadro de mando de calidad de cada clínica.",
                "asunto": "indicador de número de lote en el cuadro de mando",
                "conElDato": false
              },
              {
                "texto": "El objetivo interno de red para el porcentaje de historias clínicas con número de lote correctamente registrado es del 98 % o superior.",
                "asunto": "objetivo interno de registro de número de lote",
                "conElDato": false
              },
              {
                "texto": "Un resultado por debajo del 98 % en dos trimestres consecutivos activa automáticamente un plan de mejora específico.",
                "asunto": "activación del plan de mejora por resultado bajo de trazabilidad",
                "conElDato": false
              },
              {
                "texto": "El plan de mejora específico de trazabilidad se revisa mensualmente hasta recuperar el objetivo.",
                "asunto": "revisión del plan de mejora de trazabilidad",
                "conElDato": false
              }
            ],
            "candidato": [
              {
                "texto": "El correo corporativo es la única vía para enviar información interna fuera de la empresa.",
                "asunto": "vía autorizada para enviar información interna",
                "conElDato": false
              },
              {
                "texto": "Los mensajes de trabajo no se reenvían a cuentas personales.",
                "asunto": "reenvío de mensajes de trabajo",
                "conElDato": false
              },
              {
                "texto": "Un correo sospechoso se reenvía a seguridad@ sin abrir sus adjuntos ni pulsar sus enlaces.",
                "asunto": "tratamiento de correos sospechosos",
                "conElDato": false
              },
              {
                "texto": "La copia del servidor de ficheros se hace cada noche, a las 2:00, y se guarda en la nube corporativa.",
                "asunto": "copia de seguridad del servidor de ficheros",
                "conElDato": false
              },
              {
                "texto": "Las copias del servidor de ficheros se conservan 30 días.",
                "asunto": "conservación de copias del servidor de ficheros",
                "conElDato": false
              },
              {
                "texto": "Las copias del correo son continuas y las guarda el proveedor de correo.",
                "asunto": "copia de seguridad del correo",
                "conElDato": false
              },
              {
                "texto": "Las copias del correo se conservan 1 año.",
                "asunto": "conservación de copias del correo",
                "conElDato": false
              },
              {
                "texto": "La copia del programa contable se hace cada noche, a las 3:00.",
                "asunto": "copia de seguridad del programa contable",
                "conElDato": false
              },
              {
                "texto": "Las copias del programa contable se guardan en la nube corporativa y en disco externo.",
                "asunto": "ubicación de copias del programa contable",
                "conElDato": false
              },
              {
                "texto": "Las copias del programa contable se conservan 6 años.",
                "asunto": "conservación de copias del programa contable",
                "conElDato": false
              },
              {
                "texto": "Los portátiles no se copian; lo importante va al servidor.",
                "asunto": "copias de seguridad de los portátiles",
                "conElDato": false
              },
              {
                "texto": "Una vez al trimestre Sistemas restaura una copia elegida al azar para comprobar que se puede recuperar.",
                "asunto": "prueba trimestral de restauración de copias",
                "conElDato": false
              }
            ]
          },
          "parejasDelCaso": 2,
          "porManera": {
            "frase": {
              "desdeElAnalizado": {
                "puesto": 16,
                "score": 0.8603
              },
              "desdeElCandidato": {
                "puesto": 31,
                "score": 0.8603
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "asunto": {
              "desdeElAnalizado": {
                "puesto": 20,
                "score": 0.9166
              },
              "desdeElCandidato": {
                "puesto": 12,
                "score": 0.9166
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            },
            "mejor": {
              "desdeElAnalizado": {
                "puesto": 20,
                "score": 0.9166
              },
              "desdeElCandidato": {
                "puesto": 12,
                "score": 0.9166
              },
              "porRegla": {
                "5": "no_recuperada",
                "10": "no_recuperada",
                "20": "cumple",
                "mutua": "no_recuperada"
              }
            }
          }
        }
      ],
      "marcadas": {
        "nota": "las del nivel 1 (entre las 5 en alguna manera), como mucho 80",
        "lista": [
          {
            "codigo": "OPE-18",
            "trozoDelAnalizado": 1,
            "trozoDelCandidato": 0,
            "puestos": {
              "frase": 1,
              "asunto": 182,
              "mejor": 74
            },
            "a": "El material de un solo uso queda fuera del alcance del protocolo NOR-10 y se rige por el protocolo NOR-04.",
            "b": "Los criterios de envasado, sellado y carga del autoclave se rigen por el protocolo NOR-10."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 1,
              "asunto": 2,
              "mejor": 1
            },
            "a": "El Director Clínico de cada clínica es el responsable último del cumplimiento del protocolo en su centro.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 1,
              "asunto": 16,
              "mejor": 16
            },
            "a": "El Director Clínico debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El Director Clínico autoriza cualquier excepción documentada al procedimiento de esterilización.",
            "b": "El Coordinador de Calidad autoriza cualquier excepción documentada al protocolo de esterilización."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 2,
              "asunto": 570,
              "mejor": 3
            },
            "a": "El Director Clínico autoriza cualquier excepción documentada al procedimiento de esterilización.",
            "b": "El Director Clínico es informado de las decisiones de esterilización del Coordinador de Calidad, pero no interviene en ellas como autoridad jerárquica."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 52,
              "asunto": 1,
              "mejor": 1
            },
            "a": "La responsabilidad última del Director Clínico no es delegable.",
            "b": "El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "La firma de los registros de auditoría trimestral corresponde al Director Clínico y no es delegable.",
            "b": "El Coordinador de Calidad firma los registros de auditoría trimestral del área."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "La decisión de retirar del servicio un autoclave que no supere un control biológico corresponde al Director Clínico y no es delegable.",
            "b": "El Coordinador de Calidad decide la retirada de servicio de un autoclave que no supere un control biológico, sin necesidad de validación adicional del Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 2,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 2,
              "asunto": 95,
              "mejor": 13
            },
            "a": "La decisión de retirar del servicio un autoclave que no supere un control biológico corresponde al Director Clínico y no es delegable.",
            "b": "El Director Clínico es informado de las decisiones de esterilización del Coordinador de Calidad, pero no interviene en ellas como autoridad jerárquica."
          },
          {
            "codigo": "OPE-17",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 14,
              "asunto": 3,
              "mejor": 3
            },
            "a": "Dirección de Operaciones no interviene en la operativa diaria de ninguna clínica concreta.",
            "b": "Dirección de Operaciones gestiona la solicitud directamente con el gestor autorizado y comunica a la clínica el número asignado."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 4,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 2,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Dirección de Operaciones decide retirar definitivamente un autoclave que acumule incidencias recurrentes.",
            "b": "El Coordinador de Calidad decide la retirada de servicio de un autoclave que no supere un control biológico, sin necesidad de validación adicional del Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 295,
              "asunto": 5,
              "mejor": 5
            },
            "a": "El EPI de zona sucia (bata, guantes de manguito largo) no se utiliza en ningún caso en la zona limpia.",
            "b": "El Coordinador de Calidad autoriza cualquier excepción documentada al protocolo de esterilización."
          },
          {
            "codigo": "CLI-13",
            "trozoDelAnalizado": 12,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 6,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Cada zona dispone de su propio punto de colocación y retirada de EPI, señalizado y separado físicamente.",
            "b": "El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 14,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 1,
              "asunto": 2,
              "mejor": 2
            },
            "a": "El instrumental se sumerge completamente en la solución de limpieza y se cepilla con un cepillo de cerdas suaves específico para este fin.",
            "b": "Si no se usan ultrasonidos, el lavado manual se hace con cepillo de cerdas blandas bajo agua corriente."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 15,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 2,
              "asunto": 4,
              "mejor": 4
            },
            "a": "En las clínicas que dispongan de ella, el aclarado preferiblemente se hace con agua desmineralizada o de ósmosis.",
            "b": "El aclarado se hace con agua corriente."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 18,
            "trozoDelCandidato": 2,
            "puestos": {
              "frase": 5,
              "asunto": 6,
              "mejor": 6
            },
            "a": "Tras la limpieza manual, todo instrumental crítico y semicrítico pasa obligatoriamente por la cubeta de ultrasonidos.",
            "b": "Si no se usan ultrasonidos, el lavado manual se hace con cepillo de cerdas blandas bajo agua corriente."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 26,
            "trozoDelCandidato": 3,
            "puestos": {
              "frase": 184,
              "asunto": 5,
              "mejor": 6
            },
            "a": "El instrumental de cirugía e implantología que vaya a manipularse en campo estéril se envasa con doble bolsa.",
            "b": "Cada instrumento o kit se empaqueta en bolsa mixta papel-plástico con indicador químico de clase 1 impreso, o en contenedor rígido validado para autoclave de vapor."
          },
          {
            "codigo": "WEB-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 2,
              "asunto": 12,
              "mejor": 12
            },
            "a": "El ciclo estándar para instrumental empaquetado en bolsa mixta se ejecuta a 134 °C.",
            "b": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 6,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El ciclo alternativo para material termosensible se ejecuta a 121 °C durante 30 minutos de meseta.",
            "b": "No se deben usar ciclos alternativos, como 121 °C/30 minutos, salvo en emergencias documentadas y previa validación por Dirección Médica."
          },
          {
            "codigo": "WEB-01",
            "trozoDelAnalizado": 29,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 2,
              "asunto": 29,
              "mejor": 29
            },
            "a": "El ciclo alternativo para material termosensible se ejecuta a 121 °C durante 30 minutos de meseta.",
            "b": "Todo el instrumental pasa por autoclave a 121 grados durante quince minutos antes de cada uso."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 35,
            "trozoDelCandidato": 7,
            "puestos": {
              "frase": 1,
              "asunto": 3,
              "mejor": 3
            },
            "a": "Un viraje incorrecto del indicador interno obliga a descartar la esterilidad de todo el contenido.",
            "b": "Ante un fallo de indicador biológico o químico, se debe reesterilizar tras revisar el autoclave."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 5,
            "puestos": {
              "frase": 4,
              "asunto": 8,
              "mejor": 8
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "El control biológico es diario en las clínicas que realizan cirugía de implantes."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 34,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "El control biológico del autoclave se realiza mensualmente, el primer día laborable de cada mes."
          },
          {
            "codigo": "OPE-16",
            "trozoDelAnalizado": 36,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 2,
              "asunto": 3,
              "mejor": 3
            },
            "a": "El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora.",
            "b": "Las pruebas de control biológico de los autoclaves se contratan con un laboratorio externo con periodicidad trimestral."
          },
          {
            "codigo": "OPE-18",
            "trozoDelAnalizado": 38,
            "trozoDelCandidato": 1,
            "puestos": {
              "frase": 7,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Si el envase se ha mojado o deteriorado tras un fallo de vacío o fuga de vapor, la carga se retorna a la fase de empaquetado.",
            "b": "Las bolsas que se caen al suelo o se mojan se desechan sin usar."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 39,
            "trozoDelCandidato": 20,
            "puestos": {
              "frase": 1,
              "asunto": 8,
              "mejor": 8
            },
            "a": "El Director Clínico designa a una persona de referencia por clínica como interlocutor único ante una inspección.",
            "b": "En inspecciones sanitarias externas del área de esterilización, el Coordinador de Calidad actúa como interlocutor de referencia junto con el Director Clínico."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 42,
            "trozoDelCandidato": 4,
            "puestos": {
              "frase": 1,
              "asunto": 1,
              "mejor": 1
            },
            "a": "El comité de calidad de la red está formado por los Directores Clínicos de las tres clínicas y el Coordinador de Calidad Central.",
            "b": "El comité de calidad de la red está formado por los tres Coordinadores de Calidad de las clínicas y un responsable de Dirección de Operaciones."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 44,
            "trozoDelCandidato": 18,
            "puestos": {
              "frase": 2,
              "asunto": 2,
              "mejor": 2
            },
            "a": "Los consumibles de envasado se compran de forma centralizada a través de Dirección de Operaciones para las tres clínicas.",
            "b": "Las compras de consumibles no críticos pueden gestionarse de forma local por cada clínica sin pasar por el circuito centralizado."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 47,
            "trozoDelCandidato": 5,
            "puestos": {
              "frase": 1,
              "asunto": 205,
              "mejor": 55
            },
            "a": "En equipos sin impresora integrada, el registro manual es la única fuente de trazabilidad del ciclo.",
            "b": "Cada ciclo se registra en el cuaderno de esterilización o software de trazabilidad con fecha, hora, número de ciclo, contenido de la carga, resultado del indicador y responsable."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 50,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 5,
              "asunto": 2,
              "mejor": 3
            },
            "a": "Se realiza una auditoría interna de trazabilidad trimestralmente.",
            "b": "La auditoría de almacén se realiza semestralmente en cada clínica."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 50,
            "trozoDelCandidato": 54,
            "puestos": {
              "frase": 3,
              "asunto": 1,
              "mejor": 1
            },
            "a": "Se realiza una auditoría interna de trazabilidad trimestralmente.",
            "b": "El calendario de auditorías internas es anual."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 52,
            "trozoDelCandidato": 36,
            "puestos": {
              "frase": 4,
              "asunto": 93,
              "mejor": 36
            },
            "a": "Dirección de Operaciones consolida trimestralmente los indicadores de trazabilidad de las tres clínicas en un informe comparativo.",
            "b": "Los tres indicadores del área de esterilización se consolidan mensualmente en un informe único de red."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 53,
            "trozoDelCandidato": 29,
            "puestos": {
              "frase": 3,
              "asunto": 10,
              "mejor": 10
            },
            "a": "Cualquier decisión sobre el desempeño de una persona concreta se basa en la observación directa descrita en el apartado 15.1.",
            "b": "Las encuestas de satisfacción que destacan expresamente el desempeño de un profesional o equipo concreto se trasladan también al propio personal."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 2,
              "asunto": 7,
              "mejor": 7
            },
            "a": "El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta.",
            "b": "La caducidad del envasado estéril es de 30 días en condiciones normales de almacenamiento."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 1,
              "asunto": 2,
              "mejor": 1
            },
            "a": "El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta.",
            "b": "El material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización, siempre que el envase permanezca íntegro y las condiciones de almacenaje se mantengan dentro de los parámetros establecidos."
          },
          {
            "codigo": "CLI-01",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 6,
            "puestos": {
              "frase": 2,
              "asunto": 2,
              "mejor": 3
            },
            "a": "Un paquete que supera los 6 meses de esterilidad debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto.",
            "b": "La caducidad del envasado estéril es de 30 días en condiciones normales de almacenamiento."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 58,
            "trozoDelCandidato": 51,
            "puestos": {
              "frase": 1,
              "asunto": 15,
              "mejor": 2
            },
            "a": "Un paquete que supera los 6 meses de esterilidad debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto.",
            "b": "El material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización, siempre que el envase permanezca íntegro y las condiciones de almacenaje se mantengan dentro de los parámetros establecidos."
          },
          {
            "codigo": "CLI-12",
            "trozoDelAnalizado": 61,
            "trozoDelCandidato": 54,
            "puestos": {
              "frase": 3,
              "asunto": 3,
              "mejor": 3
            },
            "a": "El análisis de causa raíz se revisa en la siguiente auditoría interna trimestral.",
            "b": "El calendario de auditorías internas es anual."
          }
        ]
      }
    },
    {
      "pasada": 2,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 103603,
      "dolares": 0.2042,
      "pasos": {
        "extraer": {
          "ms": 60009,
          "partes": 34,
          "partesFallidas": {
            "no_es_json": 1
          },
          "fallidasPorDocumento": {
            "CLI-21": 1
          },
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "CLI-12": [
                0
              ],
              "CLI-13": [
                0
              ],
              "NOR-11": [
                0
              ]
            }
          },
          "afirmaciones": 1069,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 153598
          },
          "dolares": 0.0858,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9990,
          "textos": 2138,
          "caracteres": 162087,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 2974,
          "parejasDeLaUnion": 3057,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 727
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 465
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 559
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 1306
            }
          ]
        },
        "leer": {
          "ms": 30616,
          "lotes": 153,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 727,
              "leidas": 727,
              "marcadas": 12
            },
            {
              "nivel": 2,
              "parejas": 465,
              "leidas": 465,
              "marcadas": 1
            },
            {
              "nivel": 3,
              "parejas": 559,
              "leidas": 559,
              "marcadas": 1
            },
            {
              "nivel": 4,
              "parejas": 1306,
              "leidas": 1306,
              "marcadas": 6
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 510405,
            "salida": 134638
          },
          "dolares": 0.1184,
          "peticiones": 153,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 153
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 82,
        "delRestoDelCorpus": 987
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 410,
            "leidas": 410,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 2.4,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 16",
              "RRHH-10": "1 de 17",
              "FIN-01": "1 de 3",
              "OPE-17": "0 de 38",
              "OPE-18": "0 de 14",
              "CLI-21": "0 de 0",
              "CLI-13": "6 de 178",
              "CLI-12": "0 de 44"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 820,
            "leidas": 820,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 34",
              "RRHH-10": "1 de 29",
              "FIN-01": "1 de 12",
              "OPE-17": "0 de 65",
              "OPE-18": "0 de 36",
              "CLI-21": "0 de 0",
              "CLI-13": "6 de 308",
              "CLI-12": "0 de 92"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1640,
            "leidas": 1640,
            "sinLeer": 0,
            "marcadas": 17,
            "porcentajeDeMarcas": 1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 66",
              "RRHH-10": "1 de 45",
              "FIN-01": "3 de 24",
              "OPE-17": "0 de 107",
              "OPE-18": "0 de 95",
              "CLI-21": "0 de 0",
              "CLI-13": "8 de 495",
              "CLI-12": "1 de 208"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 637,
            "leidas": 637,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 23",
              "RRHH-10": "1 de 19",
              "FIN-01": "1 de 7",
              "OPE-17": "0 de 46",
              "OPE-18": "0 de 22",
              "CLI-21": "0 de 0",
              "CLI-13": "6 de 207",
              "CLI-12": "0 de 88"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 410,
            "leidas": 410,
            "sinLeer": 0,
            "marcadas": 9,
            "porcentajeDeMarcas": 2.2,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 28",
              "RRHH-10": "1 de 10",
              "FIN-01": "1 de 7",
              "OPE-17": "0 de 35",
              "OPE-18": "0 de 23",
              "CLI-21": "0 de 0",
              "CLI-13": "4 de 138",
              "CLI-12": "0 de 56"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 820,
            "leidas": 820,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 43",
              "RRHH-10": "1 de 31",
              "FIN-01": "1 de 22",
              "OPE-17": "0 de 70",
              "OPE-18": "0 de 46",
              "CLI-21": "0 de 0",
              "CLI-13": "4 de 249",
              "CLI-12": "0 de 116"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1640,
            "leidas": 1640,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "4 de 77",
              "RRHH-10": "2 de 75",
              "FIN-01": "1 de 38",
              "OPE-17": "0 de 114",
              "OPE-18": "0 de 92",
              "CLI-21": "0 de 0",
              "CLI-13": "5 de 431",
              "CLI-12": "1 de 238"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 697,
            "leidas": 697,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 34",
              "RRHH-10": "1 de 14",
              "FIN-01": "1 de 13",
              "OPE-17": "0 de 49",
              "OPE-18": "0 de 32",
              "CLI-21": "0 de 0",
              "CLI-13": "5 de 178",
              "CLI-12": "0 de 115"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 410,
            "leidas": 410,
            "sinLeer": 0,
            "marcadas": 10,
            "porcentajeDeMarcas": 2.4,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 27",
              "RRHH-10": "2 de 9",
              "FIN-01": "1 de 7",
              "OPE-17": "0 de 34",
              "OPE-18": "0 de 23",
              "CLI-21": "0 de 0",
              "CLI-13": "4 de 142",
              "CLI-12": "0 de 56"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "10": {
            "parejas": 820,
            "leidas": 820,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 42",
              "RRHH-10": "2 de 32",
              "FIN-01": "1 de 22",
              "OPE-17": "0 de 72",
              "OPE-18": "0 de 46",
              "CLI-21": "0 de 0",
              "CLI-13": "4 de 255",
              "CLI-12": "0 de 115"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1640,
            "leidas": 1640,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "4 de 77",
              "RRHH-10": "2 de 76",
              "FIN-01": "1 de 34",
              "OPE-17": "0 de 115",
              "OPE-18": "0 de 91",
              "CLI-21": "0 de 0",
              "CLI-13": "5 de 443",
              "CLI-12": "1 de 233"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 688,
            "leidas": 688,
            "sinLeer": 0,
            "marcadas": 11,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "2 de 33",
              "RRHH-10": "2 de 13",
              "FIN-01": "1 de 13",
              "OPE-17": "0 de 46",
              "OPE-18": "0 de 32",
              "CLI-21": "0 de 0",
              "CLI-13": "5 de 182",
              "CLI-12": "0 de 112"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        }
      },
      "respuestasIlegibles": [
        {
          "paso": "extraer",
          "motivo": "no_es_json",
          "texto": "{\"afirmaciones\":[{\"trozo\":0,\"texto\":\"La limpieza y desinfección del área de almacenamiento intermedio de residuos sanitarios es semanal.\",\"asunto\":\"frecuencia de la limpieza y desinfección del área\"},{\"trozo\":0,\"text\no\":\"\",\"asunto\":\"\"}]}"
        }
      ]
    },
    {
      "pasada": 2,
      "analizado": "NOR-10",
      "estadoHttp": 200,
      "duracionMs": 186570,
      "dolares": 0.5715,
      "pasos": {
        "extraer": {
          "ms": 58842,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-12": [
                0
              ],
              "NOR-11": [
                0
              ]
            }
          },
          "afirmaciones": 1077,
          "sinAsunto": 0,
          "invalidas": {
            "sin_texto": 1
          },
          "tokens": {
            "entrada": 90254,
            "salida": 149104
          },
          "dolares": 0.0836,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 9652,
          "textos": 2154,
          "caracteres": 164663,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3057,
          "parejasDeLaUnion": 13153,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 3302
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 1068
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 2803
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 5980
            }
          ]
        },
        "leer": {
          "ms": 114983,
          "lotes": 658,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 3302,
              "leidas": 3302,
              "marcadas": 36
            },
            {
              "nivel": 2,
              "parejas": 1068,
              "leidas": 1068,
              "marcadas": 4
            },
            {
              "nivel": 3,
              "parejas": 2803,
              "leidas": 2803,
              "marcadas": 4
            },
            {
              "nivel": 4,
              "parejas": 5980,
              "leidas": 5980,
              "marcadas": 13
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 2249370,
            "salida": 525903
          },
          "dolares": 0.4879,
          "peticiones": 658,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 200
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 364,
        "delRestoDelCorpus": 713
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 30,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 48",
              "WEB-01": "3 de 21",
              "OPE-17": "0 de 39",
              "OPE-18": "0 de 145",
              "CLI-21": "0 de 71",
              "CLI-12": "19 de 562",
              "CLI-01": "6 de 381",
              "OPE-01": "1 de 101"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 37,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 95",
              "WEB-01": "3 de 35",
              "OPE-17": "0 de 83",
              "OPE-18": "0 de 290",
              "CLI-21": "0 de 135",
              "CLI-12": "24 de 1147",
              "CLI-01": "8 de 666",
              "OPE-01": "1 de 219"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 50,
            "porcentajeDeMarcas": 0.7,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 205",
              "WEB-01": "4 de 82",
              "OPE-17": "0 de 192",
              "OPE-18": "0 de 609",
              "CLI-21": "0 de 285",
              "CLI-12": "33 de 2294",
              "CLI-01": "8 de 1123",
              "OPE-01": "1 de 414"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2447,
            "leidas": 2447,
            "sinLeer": 0,
            "marcadas": 33,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 70",
              "WEB-01": "3 de 31",
              "OPE-17": "0 de 45",
              "OPE-18": "0 de 168",
              "CLI-21": "0 de 77",
              "CLI-12": "22 de 948",
              "CLI-01": "6 de 421",
              "OPE-01": "1 de 121"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 21,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 71",
              "WEB-01": "3 de 38",
              "OPE-17": "0 de 37",
              "OPE-18": "0 de 129",
              "CLI-21": "0 de 89",
              "CLI-12": "10 de 611",
              "CLI-01": "7 de 356",
              "OPE-01": "0 de 49"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 23,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 143",
              "WEB-01": "4 de 73",
              "OPE-17": "0 de 87",
              "OPE-18": "0 de 236",
              "CLI-21": "0 de 163",
              "CLI-12": "11 de 1256",
              "CLI-01": "7 de 576",
              "OPE-01": "0 de 127"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 36,
            "porcentajeDeMarcas": 0.5,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 282",
              "WEB-01": "4 de 123",
              "OPE-17": "0 de 183",
              "OPE-18": "1 de 444",
              "CLI-21": "0 de 295",
              "CLI-12": "17 de 2534",
              "CLI-01": "9 de 1030",
              "OPE-01": "1 de 276"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2412,
            "leidas": 2412,
            "sinLeer": 0,
            "marcadas": 24,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 99",
              "WEB-01": "3 de 58",
              "OPE-17": "0 de 48",
              "OPE-18": "0 de 171",
              "CLI-21": "0 de 107",
              "CLI-12": "12 de 927",
              "CLI-01": "8 de 378",
              "OPE-01": "0 de 60"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 1820,
            "leidas": 1820,
            "sinLeer": 0,
            "marcadas": 22,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 70",
              "WEB-01": "3 de 38",
              "OPE-17": "0 de 37",
              "OPE-18": "0 de 129",
              "CLI-21": "0 de 86",
              "CLI-12": "12 de 613",
              "CLI-01": "6 de 360",
              "OPE-01": "0 de 47"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3640,
            "leidas": 3640,
            "sinLeer": 0,
            "marcadas": 26,
            "porcentajeDeMarcas": 0.7,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 141",
              "WEB-01": "4 de 72",
              "OPE-17": "0 de 85",
              "OPE-18": "0 de 237",
              "CLI-21": "0 de 158",
              "CLI-12": "14 de 1259",
              "CLI-01": "7 de 581",
              "OPE-01": "0 de 126"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7280,
            "leidas": 7280,
            "sinLeer": 0,
            "marcadas": 39,
            "porcentajeDeMarcas": 0.5,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 279",
              "WEB-01": "4 de 121",
              "OPE-17": "0 de 183",
              "OPE-18": "1 de 445",
              "CLI-21": "0 de 292",
              "CLI-12": "20 de 2539",
              "CLI-01": "9 de 1036",
              "OPE-01": "1 de 274"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2397,
            "leidas": 2397,
            "sinLeer": 0,
            "marcadas": 25,
            "porcentajeDeMarcas": 1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 99",
              "WEB-01": "3 de 58",
              "OPE-17": "0 de 47",
              "OPE-18": "0 de 170",
              "CLI-21": "0 de 102",
              "CLI-12": "14 de 927",
              "CLI-01": "7 de 382",
              "OPE-01": "0 de 58"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        }
      },
      "respuestasIlegibles": []
    },
    {
      "pasada": 3,
      "analizado": "NOR-11",
      "estadoHttp": 200,
      "duracionMs": 107115,
      "dolares": 0.2155,
      "pasos": {
        "extraer": {
          "ms": 61059,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 3,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-13": [
                0
              ],
              "NOR-11": [
                0
              ]
            }
          },
          "afirmaciones": 1112,
          "sinAsunto": 0,
          "invalidas": {
            "sin_texto": 1
          },
          "tokens": {
            "entrada": 90254,
            "salida": 157680
          },
          "dolares": 0.0879,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 8912,
          "textos": 2224,
          "caracteres": 168918,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3450,
          "parejasDeLaUnion": 3257,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 779
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 576
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 576
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 1326
            }
          ]
        },
        "leer": {
          "ms": 33669,
          "lotes": 163,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 779,
              "leidas": 779,
              "marcadas": 15
            },
            {
              "nivel": 2,
              "parejas": 576,
              "leidas": 576,
              "marcadas": 5
            },
            {
              "nivel": 3,
              "parejas": 576,
              "leidas": 576,
              "marcadas": 2
            },
            {
              "nivel": 4,
              "parejas": 1326,
              "leidas": 1326,
              "marcadas": 1
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 548075,
            "salida": 145505
          },
          "dolares": 0.1276,
          "peticiones": 163,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 163
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 87,
        "delRestoDelCorpus": 1025
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 435,
            "leidas": 435,
            "sinLeer": 0,
            "marcadas": 9,
            "porcentajeDeMarcas": 2.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 15",
              "RRHH-10": "2 de 17",
              "FIN-01": "0 de 1",
              "OPE-17": "0 de 73",
              "OPE-18": "0 de 11",
              "CLI-21": "0 de 43",
              "CLI-13": "4 de 143",
              "CLI-12": "0 de 38"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 870,
            "leidas": 870,
            "sinLeer": 0,
            "marcadas": 16,
            "porcentajeDeMarcas": 1.8,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 28",
              "RRHH-10": "2 de 26",
              "FIN-01": "1 de 4",
              "OPE-17": "0 de 133",
              "OPE-18": "0 de 34",
              "CLI-21": "0 de 83",
              "CLI-13": "8 de 254",
              "CLI-12": "1 de 84"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "20": {
            "parejas": 1740,
            "leidas": 1740,
            "sinLeer": 0,
            "marcadas": 19,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "5 de 57",
              "RRHH-10": "2 de 49",
              "FIN-01": "1 de 16",
              "OPE-17": "0 de 214",
              "OPE-18": "0 de 65",
              "CLI-21": "0 de 144",
              "CLI-13": "9 de 458",
              "CLI-12": "1 de 204"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          },
          "mutua": {
            "parejas": 726,
            "leidas": 726,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 2.1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "no_recuperada",
              "FIN-01": "cumple",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "cumple"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "3 de 19",
              "RRHH-10": "2 de 20",
              "FIN-01": "1 de 7",
              "OPE-17": "0 de 84",
              "OPE-18": "0 de 22",
              "CLI-21": "0 de 54",
              "CLI-13": "7 de 180",
              "CLI-12": "1 de 109"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10",
              "FIN-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 435,
            "leidas": 435,
            "sinLeer": 0,
            "marcadas": 12,
            "porcentajeDeMarcas": 2.8,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 30",
              "RRHH-10": "1 de 14",
              "FIN-01": "0 de 5",
              "OPE-17": "0 de 81",
              "OPE-18": "0 de 21",
              "CLI-21": "0 de 21",
              "CLI-13": "5 de 118",
              "CLI-12": "0 de 53"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 870,
            "leidas": 870,
            "sinLeer": 0,
            "marcadas": 14,
            "porcentajeDeMarcas": 1.6,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 47",
              "RRHH-10": "2 de 32",
              "FIN-01": "0 de 16",
              "OPE-17": "0 de 140",
              "OPE-18": "0 de 40",
              "CLI-21": "0 de 48",
              "CLI-13": "6 de 218",
              "CLI-12": "0 de 111"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "20": {
            "parejas": 1740,
            "leidas": 1740,
            "sinLeer": 0,
            "marcadas": 16,
            "porcentajeDeMarcas": 0.9,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 70",
              "RRHH-10": "2 de 66",
              "FIN-01": "0 de 34",
              "OPE-17": "0 de 224",
              "OPE-18": "0 de 83",
              "CLI-21": "0 de 85",
              "CLI-13": "7 de 391",
              "CLI-12": "1 de 267"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "mutua": {
            "parejas": 779,
            "leidas": 779,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 37",
              "RRHH-10": "1 de 21",
              "FIN-01": "0 de 12",
              "OPE-17": "0 de 99",
              "OPE-18": "0 de 34",
              "CLI-21": "0 de 33",
              "CLI-13": "6 de 156",
              "CLI-12": "0 de 130"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 435,
            "leidas": 435,
            "sinLeer": 0,
            "marcadas": 12,
            "porcentajeDeMarcas": 2.8,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 28",
              "RRHH-10": "1 de 13",
              "FIN-01": "0 de 5",
              "OPE-17": "0 de 85",
              "OPE-18": "0 de 18",
              "CLI-21": "0 de 25",
              "CLI-13": "5 de 120",
              "CLI-12": "0 de 53"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "10": {
            "parejas": 870,
            "leidas": 870,
            "sinLeer": 0,
            "marcadas": 15,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 46",
              "RRHH-10": "3 de 30",
              "FIN-01": "0 de 15",
              "OPE-17": "0 de 141",
              "OPE-18": "0 de 40",
              "CLI-21": "0 de 52",
              "CLI-13": "6 de 225",
              "CLI-12": "0 de 113"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "20": {
            "parejas": 1740,
            "leidas": 1740,
            "sinLeer": 0,
            "marcadas": 17,
            "porcentajeDeMarcas": 1,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 69",
              "RRHH-10": "3 de 65",
              "FIN-01": "0 de 34",
              "OPE-17": "0 de 229",
              "OPE-18": "0 de 80",
              "CLI-21": "0 de 84",
              "CLI-13": "7 de 412",
              "CLI-12": "1 de 263"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          },
          "mutua": {
            "parejas": 779,
            "leidas": 779,
            "sinLeer": 0,
            "marcadas": 13,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "RRHH-09": "cumple",
              "RRHH-10": "cumple",
              "FIN-01": "no_recuperada",
              "NOR-11 §10.5 ↔ CLI-12 §6.2": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "RRHH-09": "6 de 35",
              "RRHH-10": "1 de 19",
              "FIN-01": "0 de 12",
              "OPE-17": "0 de 101",
              "OPE-18": "0 de 32",
              "CLI-21": "0 de 35",
              "CLI-13": "6 de 165",
              "CLI-12": "0 de 130"
            },
            "documentosQueChocanMarcados": [
              "RRHH-09",
              "RRHH-10"
            ]
          }
        }
      },
      "respuestasIlegibles": []
    },
    {
      "pasada": 3,
      "analizado": "NOR-10",
      "estadoHttp": 200,
      "duracionMs": 193979,
      "dolares": 0.5827,
      "pasos": {
        "extraer": {
          "ms": 60998,
          "partes": 34,
          "partesFallidas": {},
          "fallidasPorDocumento": {},
          "partesVacias": {
            "alPrimerIntento": 0,
            "reintento": {},
            "alFinal": 0
          },
          "trozosSinAfirmaciones": {
            "cuantos": 4,
            "porDocumento": {
              "NOR-10": [
                0
              ],
              "CLI-12": [
                0
              ],
              "CLI-13": [
                0
              ],
              "NOR-11": [
                0
              ]
            }
          },
          "afirmaciones": 1103,
          "sinAsunto": 0,
          "invalidas": {},
          "tokens": {
            "entrada": 90254,
            "salida": 159420
          },
          "dolares": 0.0887,
          "peticiones": 34,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 34
          }
        },
        "embeber": {
          "ms": 10624,
          "textos": 2206,
          "caracteres": 166737,
          "tokens": "no los devuelve generateEmbeddings"
        },
        "buscar": {
          "ms": 3211,
          "parejasDeLaUnion": 13227,
          "porNivel": [
            {
              "nivel": 1,
              "regla": "5",
              "parejas": 3321
            },
            {
              "nivel": 2,
              "regla": "mutua",
              "parejas": 1124
            },
            {
              "nivel": 3,
              "regla": "10",
              "parejas": 2793
            },
            {
              "nivel": 4,
              "regla": "20",
              "parejas": 5989
            }
          ]
        },
        "leer": {
          "ms": 119108,
          "lotes": 662,
          "lotesFallidos": {},
          "lotesSinLanzarPorTiempo": 0,
          "lotesQueFallaron": 0,
          "parejasSinRespuesta": 0,
          "porNivel": [
            {
              "nivel": 1,
              "parejas": 3321,
              "leidas": 3321,
              "marcadas": 43
            },
            {
              "nivel": 2,
              "parejas": 1124,
              "leidas": 1124,
              "marcadas": 5
            },
            {
              "nivel": 3,
              "parejas": 2793,
              "leidas": 2793,
              "marcadas": 5
            },
            {
              "nivel": 4,
              "parejas": 5989,
              "leidas": 5989,
              "marcadas": 10
            }
          ],
          "invalidas": {},
          "tokens": {
            "entrada": 2266418,
            "salida": 534657
          },
          "dolares": 0.494,
          "peticiones": 662,
          "reintentos": 0,
          "noOk": 0,
          "motivosDeParada": {
            "end_turn": 200
          }
        }
      },
      "afirmaciones": {
        "delAnalizado": 365,
        "delRestoDelCorpus": 738
      },
      "porManera": {
        "frase": {
          "5": {
            "parejas": 1825,
            "leidas": 1825,
            "sinLeer": 0,
            "marcadas": 38,
            "porcentajeDeMarcas": 2.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 39",
              "WEB-01": "2 de 25",
              "OPE-17": "1 de 31",
              "OPE-18": "0 de 138",
              "CLI-21": "0 de 76",
              "CLI-12": "18 de 616",
              "CLI-01": "14 de 345",
              "OPE-01": "1 de 113"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3650,
            "leidas": 3650,
            "sinLeer": 0,
            "marcadas": 46,
            "porcentajeDeMarcas": 1.3,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 82",
              "WEB-01": "2 de 43",
              "OPE-17": "1 de 80",
              "OPE-18": "0 de 283",
              "CLI-21": "0 de 175",
              "CLI-12": "23 de 1254",
              "CLI-01": "16 de 572",
              "OPE-01": "2 de 225"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7300,
            "leidas": 7300,
            "sinLeer": 0,
            "marcadas": 57,
            "porcentajeDeMarcas": 0.8,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "cumple"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 180",
              "WEB-01": "2 de 106",
              "OPE-17": "1 de 182",
              "OPE-18": "0 de 548",
              "CLI-21": "0 de 318",
              "CLI-12": "31 de 2481",
              "CLI-01": "16 de 1004",
              "OPE-01": "3 de 448"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2476,
            "leidas": 2476,
            "sinLeer": 0,
            "marcadas": 42,
            "porcentajeDeMarcas": 1.7,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "1 de 60",
              "WEB-01": "2 de 47",
              "OPE-17": "1 de 35",
              "OPE-18": "0 de 160",
              "CLI-21": "0 de 84",
              "CLI-12": "22 de 1025",
              "CLI-01": "14 de 382",
              "OPE-01": "1 de 125"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "asunto": {
          "5": {
            "parejas": 1825,
            "leidas": 1825,
            "sinLeer": 0,
            "marcadas": 26,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 52",
              "WEB-01": "2 de 17",
              "OPE-17": "0 de 51",
              "OPE-18": "0 de 122",
              "CLI-21": "0 de 92",
              "CLI-12": "12 de 721",
              "CLI-01": "10 de 328",
              "OPE-01": "0 de 36"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3650,
            "leidas": 3650,
            "sinLeer": 0,
            "marcadas": 39,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 111",
              "WEB-01": "2 de 34",
              "OPE-17": "1 de 87",
              "OPE-18": "0 de 248",
              "CLI-21": "0 de 181",
              "CLI-12": "18 de 1464",
              "CLI-01": "14 de 578",
              "OPE-01": "1 de 89"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7300,
            "leidas": 7300,
            "sinLeer": 0,
            "marcadas": 45,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 228",
              "WEB-01": "2 de 65",
              "OPE-17": "1 de 171",
              "OPE-18": "0 de 459",
              "CLI-21": "0 de 318",
              "CLI-12": "20 de 2959",
              "CLI-01": "16 de 951",
              "OPE-01": "2 de 211"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2466,
            "leidas": 2466,
            "sinLeer": 0,
            "marcadas": 29,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 73",
              "WEB-01": "2 de 38",
              "OPE-17": "0 de 56",
              "OPE-18": "0 de 164",
              "CLI-21": "0 de 102",
              "CLI-12": "13 de 1075",
              "CLI-01": "11 de 354",
              "OPE-01": "1 de 57"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        },
        "mejor": {
          "5": {
            "parejas": 1825,
            "leidas": 1825,
            "sinLeer": 0,
            "marcadas": 26,
            "porcentajeDeMarcas": 1.4,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 53",
              "WEB-01": "2 de 16",
              "OPE-17": "0 de 51",
              "OPE-18": "0 de 123",
              "CLI-21": "0 de 90",
              "CLI-12": "12 de 723",
              "CLI-01": "10 de 331",
              "OPE-01": "0 de 36"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "10": {
            "parejas": 3650,
            "leidas": 3650,
            "sinLeer": 0,
            "marcadas": 40,
            "porcentajeDeMarcas": 1.1,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 111",
              "WEB-01": "2 de 34",
              "OPE-17": "1 de 87",
              "OPE-18": "0 de 248",
              "CLI-21": "0 de 181",
              "CLI-12": "19 de 1464",
              "CLI-01": "14 de 584",
              "OPE-01": "1 de 88"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "20": {
            "parejas": 7300,
            "leidas": 7300,
            "sinLeer": 0,
            "marcadas": 46,
            "porcentajeDeMarcas": 0.6,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 227",
              "WEB-01": "2 de 65",
              "OPE-17": "1 de 168",
              "OPE-18": "0 de 459",
              "CLI-21": "0 de 314",
              "CLI-12": "21 de 2959",
              "CLI-01": "16 de 958",
              "OPE-01": "2 de 210"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          },
          "mutua": {
            "parejas": 2457,
            "leidas": 2457,
            "sinLeer": 0,
            "marcadas": 29,
            "porcentajeDeMarcas": 1.2,
            "casos": {
              "OPE-16": "cumple",
              "WEB-01": "cumple",
              "TIC-01": "no_recuperada"
            },
            "marcadasPorDocumento": {
              "OPE-16": "2 de 74",
              "WEB-01": "2 de 37",
              "OPE-17": "0 de 55",
              "OPE-18": "0 de 165",
              "CLI-21": "0 de 100",
              "CLI-12": "13 de 1074",
              "CLI-01": "11 de 356",
              "OPE-01": "1 de 58"
            },
            "documentosQueChocanMarcados": [
              "OPE-16",
              "WEB-01"
            ]
          }
        }
      },
      "respuestasIlegibles": []
    }
  ]
}
````
