import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { getDocumentChunks } from '@/lib/read-chunks';
import { estaCaducada, CADUCA_EL, TROZOS, trozoConSuFrase, type ClaveDeTrozo } from './medida-f130';

/**
 * Lo común a las tres rutas temporales de F-130: la caducidad, el administrador y la lectura de los trozos de la base.
 * Temporal como toda la carpeta (cabecera de `medida-f130.ts`).
 */

type Supabase = ReturnType<typeof createServiceClient>;

/**
 * Primero la puerta de la casa (`entrarComoCasa`: a quien no es de la casa, 404); después la caducidad (410). Va en este
 * orden para que el 410 no le diga a nadie de fuera que la ruta existe.
 */
export async function autorizar(req: NextRequest): Promise<{ ok: true; supabase: Supabase; orgId: string } | { ok: false; respuesta: NextResponse }> {
  const entrada = await entrarComoCasa(req);
  if (!entrada.ok) return { ok: false, respuesta: entrada.respuesta };
  if (estaCaducada(new Date())) {
    return { ok: false, respuesta: NextResponse.json({ error: `Herramienta temporal de F-130, caducada el ${CADUCA_EL}: hay que borrarla.` }, { status: 410 }) };
  }
  return { ok: true, supabase: entrada.supabase, orgId: entrada.org.orgId };
}

export interface TrozoLeido {
  clave: ClaveDeTrozo;
  documentId: string;
  nombre: string;
  generacion: number;
  chunkIndex: number;
  texto: string;
}

/**
 * Un documento por su CÓDIGO (el nombre empieza por él), y tiene que ser UNO. Con cero o con dos no se mide nada: se
 * dice. ⚠️ Es el criterio de `resolverDocumento` de `app/api/admin/examen/route.ts`, copiado a propósito y no
 * importado: un fichero de ruta de Next no puede exportar funciones sueltas, y moverlo tocaría el examen por una
 * herramienta que se borra en dos semanas. Muere con esta carpeta.
 */
async function documentoPorCodigo(supabase: Supabase, orgId: string, codigo: string):
  Promise<{ ok: true; id: string; nombre: string; generacion: number } | { ok: false; error: string }> {
  const { data, error } = await supabase.from('documents').select('id, name, active_generation').eq('org_id', orgId).like('name', `${codigo}%`);
  if (error) return { ok: false, error: `consulta fallida para ${codigo}: ${error.message}` };
  const filas = (data ?? []) as Array<{ id: string; name: string; active_generation: number | null }>;
  if (filas.length !== 1) return { ok: false, error: `${codigo} resuelve a ${filas.length} documentos (${filas.map(f => f.name).join(', ') || 'ninguno'}): tiene que ser uno` };
  return { ok: true, id: filas[0].id, nombre: filas[0].name, generacion: filas[0].active_generation ?? 1 };
}

/**
 * Los trozos pedidos, de la generación activa. Cada uno tiene que existir Y contener su frase: si no, el número de
 * trozo no es el que creemos (la advertencia del troceador) y se devuelve el error en vez de medir otra cosa. Una
 * lectura vacía es un error, no «no hay trozos»: `getDocumentChunks` devuelve [] también cuando la consulta falla.
 */
export async function leerTrozos(supabase: Supabase, orgId: string, claves: ClaveDeTrozo[]):
  Promise<{ ok: true; trozos: Record<string, TrozoLeido> } | { ok: false; error: string }> {
  const trozos: Record<string, TrozoLeido> = {};
  for (const clave of claves) {
    const pedido = TROZOS[clave];
    const doc = await documentoPorCodigo(supabase, orgId, pedido.codigo);
    if (!doc.ok) return { ok: false, error: doc.error };
    const todos = await getDocumentChunks(supabase, { orgId, documentId: doc.id, generation: doc.generacion });
    const elegido = trozoConSuFrase(todos, pedido);
    if (!elegido.ok) return { ok: false, error: elegido.error };
    const t = elegido.trozo;
    trozos[clave] = { clave, documentId: doc.id, nombre: doc.nombre, generacion: doc.generacion, chunkIndex: t.chunkIndex, texto: t.text };
  }
  return { ok: true, trozos };
}
