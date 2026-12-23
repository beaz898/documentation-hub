import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

/**
 * ALCANCE DE VITEST EN ESTE PROYECTO — decidido antes de instalarlo, para que
 * la herramienta no defina su propio uso.
 *
 * Vitest existe aquí para EJECUTAR BATERÍAS DETERMINISTAS: código puro,
 * entrada conocida, salida conocida. Es la casa que le faltaba a la mitad
 * determinista de la regla de F-59/F-61 —lo que un MODELO lee se mide con
 * tandas; lo determinista, con su batería— y a la regla de F-75, que manda que
 * las baterías vivan en el repositorio.
 *
 * NO se testean aquí: componentes de React, rutas de API, hooks, ni nada que
 * necesite Supabase, Pinecone o Anthropic DE VERDAD.
 *
 * ⚠️ LA SIMULACIÓN, CORREGIDA EL 13/10/2026 (arquitecto). Decía «ni mocks de
 * ninguno de los tres», y estaba mal escrita, no mal practicada:
 *   · SE PERMITE simular `lib/analysis/llm-client` —`vi.mock('./llm-client')`—.
 *     Es la función intermedia propia del límite con el modelo, la que manda la
 *     arquitectura (toda integración externa pasa por una función intermedia), y
 *     simularla prueba el CABLEADO: qué se le envía al modelo y qué se hace con
 *     su respuesta, incluido que falle. Lo que el modelo DECIDE no se mide aquí:
 *     se mide en una tanda.
 *   · NO SE PERMITE simular el SDK de Anthropic directamente, ni llamar al modelo
 *     de verdad desde una prueba (la guarda de red de vitest.setup.ts lo rompe).
 *   · Supabase y Pinecone siguen fuera, simulados o no.
 * Hoy lo hacen cuatro pruebas, y no infringen ninguna regla: reparto-del-rerank.test.ts, style-check.test.ts, style-check-fallo.test.ts y recompuesta-en-la-cascada.test.ts.
 * Para lo que necesita estado real hay endpoints de diagnóstico
 * (app/api/admin/diagnose-vectors es el precedente). Para lo que lee un
 * modelo hay tandas (claude/Protocolo_Harness_Tasas.md).
 *
 * Si un día alguien quiere testear otra cosa, que sea una decisión discutida y
 * escrita, no una consecuencia de que la herramienta ya esté ahí.
 *
 * ⚠️ LA EXCEPCIÓN DEL 19/10/2026 (arquitecto): LOS ARNESES DEL MEDIDOR SQL. Los SQL de
 * medición de la raíz (hoy `SQL_F128_01` y `SQL_F128_02`) se prueban en la suite contra
 * una base Postgres EN PROCESO, PGlite (`@electric-sql/pglite`, dependencia de DESARROLLO),
 * con filas sintéticas y el texto real del corpus. Sigue siendo una batería determinista:
 * ni red, ni Supabase, ni modelo; la base vive en memoria y muere con el caso. Dos
 * diferencias con el resto, decididas y no heredadas:
 *   · VIVEN EN `claude/arneses/`, no al lado de su módulo: su módulo es un .sql de la raíz,
 *     que no es código del producto;
 *   · PGlite no la importa NINGÚN fichero de producto, y lo vigila un censo:
 *     `claude/arneses/pglite-fuera-del-producto.test.ts`.
 * Los fixtures siguen siendo `corpus-pruebas/`: el texto se extrae en cada pasada, no se
 * copia. Por qué se admite la dependencia, en `claude/Estado_Y_Pendientes_14-10-2026.md`.
 *
 * Este mismo alcance está escrito en el protocolo del repositorio, §1-bis de
 * claude/Protocolo_Harness_Tasas.md. Si cambia uno, cambian los dos.
 *
 * DÓNDE VIVEN LOS TESTS: al lado de su módulo (`lib/analysis/x.test.ts` junto a
 * `lib/analysis/x.ts`), no en una carpeta propia. Agrupar por dominio, no por
 * tipo de fichero — y así el módulo y su batería se borran juntos el día que
 * se retiren.
 *
 * LOS FIXTURES son los documentos de `corpus-pruebas/`, que ya están
 * versionados con sus registros de siembra. No se duplican datos de prueba.
 *
 * TIPOS: los tests importan `describe`/`it`/`expect` explícitamente desde
 * 'vitest'. No se declaran globals ni se toca `tsconfig.json`: así los tests
 * entran en `npm run typecheck` como cualquier otro .ts, que es donde deben
 * estar, y el type-check de `next build` no se rompe por símbolos sin declarar.
 */
export default defineConfig({
  test: {
    // La guarda de red: hace cumplir el alcance declarado arriba en vez de
    // dejarlo escrito y sin vigilar. Ver vitest.setup.ts.
    setupFiles: ["./vitest.setup.ts"],
    /**
     * ⚠️ EL TOPE DE TIEMPO POR CASO — subido de los 5.000 ms por defecto el
     * 23/09/2026, y la razón es el ALCANCE declarado arriba.
     *
     * Lo que vitest mide con `testTimeout` es **RELOJ DE PARED**, no trabajo. En
     * una suite cuyos casos cuestan 1-2 ms, con los workers compitiendo por CPU,
     * un caso puede quedarse sin turno y cruzar el tope sin haber hecho nada
     * raro: pasó el 23/09 con el primer caso de
     * `lib/documents/nombre-corregido.test.ts` —45 ms de trabajo, 5.173 ms de
     * pared— y puso en ROJO una pasada entera de 1.288 casos. **Un tope de pared
     * sobre código determinista mide la máquina, no el código.**
     *
     * ⚠️ POR QUÉ ESTO NO TAPA UN CUELGUE DE VERDAD, que es el riesgo normal de
     * subir un timeout: **aquí no hay nada que pueda colgarse.** El alcance
     * declarado son funciones puras deterministas —ni React, ni rutas, ni
     * Supabase, Pinecone o Anthropic de verdad, con `llm-client` como único
     * punto legítimo de simulación (ver la cabecera)— y la guarda de red de
     * `vitest.setup.ts` lo hace cumplir cerrando el paso a `fetch`. Sin E/S y sin
     * esperas, un caso que tardara 15 s tendría que estar en un bucle infinito de
     * CPU, y eso no lo esconde ningún tope: lo canta la duración total.
     *
     * ⚠️ CORREGIDO EL 02/10/2026 (B.286): «SIN E/S» ERA FALSO, y lo es para una
     * clase entera, no para un caso. Sin RED sí —la guarda lo hace cumplir—, pero
     * hay casos que LEEN DISCO LOCAL, y su reloj de pared depende de la caché:
     *   · los que leen fixtures (`corpus-pruebas/`, `examen/`) y ficheros del
     *     repositorio, con `readFileSync`;
     *   · y los CENSOS que RECORREN EL ÁRBOL con `readdirSync`, que son los caros.
     * El censo que define la clase, para repetirlo:
     *   grep -rlE "readFileSync|readdirSync|readFile\(|statSync" \
     *     --include=*.test.ts --include=*.test.mjs lib app scripts
     * El 02/10 daba 29 ficheros, 9 de ellos con `readdirSync`. Leer disco local no
     * se cuelga, pero se queda sin tiempo: el 29/09 y el 02/10 cayó en rojo
     * `lib/examen/autenticacion.test.ts`, a 16.954 ms y 19.795 ms, y a 0,5 s al
     * repetirlo. Ése ya lee el árbol una sola vez y lleva su propio tope,
     * declarado como guarda contra cuelgues. **Los otros ocho que recorren el
     * árbol siguen bajo este tope global**, y son los candidatos al siguiente rojo
     * del disco frío.
     *
     * ⚠️ Y NO SUSTITUYE AL CALENTAMIENTO de `Intl` de `vitest.setup.ts`: aquél
     * quita el coste fijo del camino de los tests, esto da margen al resto. Se
     * pusieron en el MISMO commit a propósito — uno solo de los dos deja la mitad
     * del problema, y la mitad que deja es la que no se ve.
     */
    testTimeout: 15_000,
    /**
     * ⚠️ DOS PROYECTOS, Y SE LANZAN UNO DETRÁS DEL OTRO (arquitecto, 21/10/2026).
     * Los arneses de PGlite (`claude/arneses/`) montan bases Postgres en proceso, y
     * corriendo a la vez que el resto competían por la CPU con las pruebas que leen
     * disco: con ellos, la suite pasó de ~50 s a 80-100 s, y en una vuelta cayó
     * `lib/pinecone/corpus-del-examen.test.ts` por tiempo (21,9 s contra su tope de
     * 15). Un rojo que depende de la CPU enseña a repetir la suite en vez de a
     * investigarla. Así que:
     *   · `suite`: todo lo demás, en paralelo como siempre;
     *   · `arneses`: sólo `claude/arneses/`, DESPUÉS de la suite. Lo que los separa es el ORDEN, no
     *     un límite de hilos: medido el 21/10, de uno en uno tardaban 79-127 s, con tres a la vez
     *     55-76 s y sin límite 31-33 s; y como corren cuando la suite ya ha terminado, no compiten con
     *     ninguna prueba que lea disco. Llevan topes propios de 60-240 s por base.
     * `npm test` lanza los dos SEGUIDOS (package.json) y falla si falla cualquiera:
     * los arneses no son un paso opcional. Un `vitest run` a secas también corre los
     * dos, pero a la vez, que es justo lo que esto evita.
     *
     * ⚠️ Y UN TERCERO, `censos`, ENTRE LOS DOS Y SOLO (arquitecto, 03/11/2026). Un censo que
     * RECORRE EL ÁRBOL Y LEE CADA FICHERO hace poco trabajo y mucha E/S: el de PGlite lee
     * 598 ficheros (4,6 MB) en 0,1 s en caliente y en 5,6 s en frío, medido a solas. Dentro de
     * `arneses`, compitiendo con las bases PGlite de los otros procesos, tardaba 46,3 s EN VERDE
     * sobre su tope de 60 —el 77 %— y cayó por tiempo 4 veces en 37 ejecuciones, todas en las
     * 18 últimas. No se le sube el tope: se le quita la competencia. Medido con `censos` en su
     * paso, tres `npm test` seguidos el 03/11: 1,44 s, 1,29 s y 5,15 s de prueba, LAS TRES EN
     * CALIENTE (la suite, justo antes, ya ha leído buena parte del árbol). EL MARGEN SE CUENTA SOBRE
     * EL PEOR CASO VISTO, no sobre éstas: 16,8 s a solas con la máquina cargada desde fuera (y 5,6
     * s en frío a solas), contra 60 s, son 3,6 veces. Dentro de `arneses` eran 1,3. Y el paso no
     * llega en frío en la práctica: la suite acaba de leer el árbol, así que su peor caso realista
     * es CALIENTE CON LA MÁQUINA CARGADA, que es lo que fueron los 16,8 s (justo tras dos suites).
     * **EL PRÓXIMO CENSO QUE RECORRA EL ÁRBOL VA A ESTE PROYECTO**: se añade su fichero al
     * `include` de `censos` y, si vive en `claude/arneses/`, también al `exclude` de `arneses`.
     * Si se queda donde caiga, heredará el mismo rojo intermitente.
     *
     * ⚠️ LA REGLA DE LAS PRUEBAS QUE LEEN DISCO (arquitecto, 03/11/2026). Una prueba que lee un fichero
     * y compara texto hereda las propiedades del SISTEMA DE FICHEROS, no sólo las del código. Tres
     * casos del 02-03/11: `pglite-fuera-del-producto` por la carga de la máquina, `corpus-del-examen`
     * por la caché fría, y «la negativa dura es dura» (`medida-f130.test.ts`) por los finales de
     * línea (con `core.autocrlf`, el disco tiene CRLF y el repositorio LF). Así que TODA prueba que
     * lea un fichero y compare texto: (1) normaliza los finales de línea al leer
     * (`.replace(/\r\n/g, '\n')`); (2) declara su codificación (`readFileSync(f, 'utf8')`); (3) si
     * recorre el árbol, va a `censos`. Y cuando una de éstas se pone en rojo, LA PRIMERA HIPÓTESIS
     * ES QUE EL DEFECTO ES DE LA PRUEBA, no del código. (El cuarto rojo del día, el typecheck del
     * worker, NO es de esta clase: es `allowJs` en una configuración de `tsc` y no en la otra.)
     */
    projects: [
      { extends: true, test: { name: 'suite', exclude: [...configDefaults.exclude, 'claude/arneses/**'] } },
      {
        extends: true,
        test: { name: 'censos', include: ['claude/arneses/pglite-fuera-del-producto.test.ts', 'claude/arneses/sql-rls-y-to.test.ts'] },
      },
      {
        extends: true,
        test: {
          name: 'arneses',
          // El tope de un caso SIN tope propio (23/12/2026): sin esta línea heredaba los 15 s de la suite, y una base
          // PGlite con la máquina cargada puede pasarlos. Hoy le hacía falta a `seg/supabase-seguridad-anon.test.ts`.
          // Los que llevan el suyo (60-240 s) mandan sobre éste.
          testTimeout: 60_000,
          include: ['claude/arneses/**/*.test.ts'],
          exclude: [...configDefaults.exclude, 'claude/arneses/pglite-fuera-del-producto.test.ts', 'claude/arneses/sql-rls-y-to.test.ts'],
        },
      },
    ],
  },
  resolve: {
    alias: [
      // tsconfig.json tiene `"paths": { "@/*": ["./*"] }` y Vitest no lee
      // `paths`. Tres líneas aquí en vez de una dependencia más
      // (vite-tsconfig-paths) que haría lo mismo.
      { find: /^@\//, replacement: fileURLToPath(new URL('./', import.meta.url)) },
    ],
  },
});
