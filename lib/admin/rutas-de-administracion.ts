/**
 * LAS RUTAS DE `app/api/admin`, EN TRES LISTAS EXPLÍCITAS (arquitecto, 17/12/2026, 08:50).
 *
 * Cada carpeta de ruta está en una y sólo una. El test de arquitectura (`rutas-de-administracion.test.ts`) recorre
 * `app/api/admin` y falla si una ruta no está en ninguna lista, si está en dos, si una lista nombra una que no existe, o si
 * una de la casa no pasa por `entrarComoCasa`. Una ruta nueva no se puede olvidar: el test la encuentra.
 *
 * Las rutas se nombran por su carpeta relativa a `app/api/admin`.
 */

/** Herramientas nuestras: medidas, examen, configuración, limpieza. Sólo un admin de una organización de la casa. */
export const DE_LA_CASA = [
  'cleanup-orphans',          // vectores huérfanos y backfill; Pinecone a nuestra costa
  'config',                   // enseña el estado de la variable de firma
  'diagnose-vectors',
  'duplicates',               // la usa sólo la página de limpieza, que es nuestra
  'examen',                   // el examen de scripts/examen.mjs; `analizar` cobra 5 créditos
  'tombstones',               // la usa sólo la página de limpieza, que es nuestra
  'vecindario',               // con ?canario=1, embebe a nuestra costa
  'vectores-de-un-documento', // enseña el total del índice entero, de todas las organizaciones
  'medida-f130/arbitro',      // llama a Haiku 5.5 sin cobrar y sin necesitar ningún documento
  'medida-f130/claridad',
  'medida-f130/d',
  'medida-f130/d2',
  'medida-f130/d3',
  'medida-f130/d4',
  'medida-f130/d4b',
  'medida-f130/d4c',
  'medida-f130/limpia',
  'medida-f130/m1',
  'medida-f130/pregunta',
  'medida-f130/quinto',
  'medida-f130/vecindad',
  'fase2-sombra/lectura',     // lee OTRA organización, de la lista cerrada; llama a Haiku 5.5 sin cobrar
  'fase2-sombra/profundidad', // lee OTRA organización, de la lista cerrada; sólo Pinecone, sin embeber
  'fase2-sombra/afirmaciones', // lee OTRA organización, de la lista cerrada; llama a Haiku 5.5 y embebe sin cobrar ni escribir
] as const;

/**
 * Las rutas de la casa que leen OTRA organización que la de su sesión: las que importan la lista cerrada de
 * `lib/fase2-sombra/organizaciones.ts` (director, 20/12/2026, 20:10; arquitecto, 20:40). Ninguna más: el test lo vigila.
 */
export const LEEN_OTRA_ORGANIZACION = [
  'fase2-sombra/lectura',
  'fase2-sombra/profundidad',
  'fase2-sombra/afirmaciones',
] as const;

/**
 * Las llama una pantalla de producto (la de «Corpus», `app/(authenticated)/settings/corpus`), que el admin de un cliente
 * necesita para reparar su corpus. Siguen como hoy: sesión, `resolverOrg` y rol admin.
 * ⚠️ `reindexar` y `reindexar-lote` embeben con Pinecone sin cobrar créditos (informado el 17/12; no se cambia aquí).
 */
export const DE_PRODUCTO = [
  'estado-del-corpus',
  'reindexar',
  'reindexar-lote',
] as const;

/** Fuera de la puerta, cada una con su motivo. */
export const EXCEPCIONES: Readonly<Record<string, string>> = {
  'purge-expired': 'la llama el worker o un cron, sin sesión, con ADMIN_SECRET en la cabecera Authorization',
};

/**
 * Los envoltorios por los que una ruta de la casa puede pasar sin nombrar la puerta: cada uno llama a `entrarComoCasa`, y
 * el test lo comprueba en su fichero. Nombre de la función → fichero, relativo a la raíz del repositorio.
 */
export const ENVOLTORIOS_DE_LA_PUERTA: Readonly<Record<string, string>> = {
  'autorizar': 'app/api/admin/medida-f130/leer-de-la-base.ts',
  'medirConElProducto': 'app/api/admin/medida-f130/producto-ruta.ts',
};
