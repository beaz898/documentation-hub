import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { upsertVectors, deleteVectorsByIds, listVectorIdsByPrefix, buildVectorId, parseVectorId } from '@/lib/pinecone/vectors';
import { decidirSincronizacion } from '@/lib/drive/sync-guard';
import { decidirVersion } from '@/lib/drive/version-nueva';
import { huellaDeLaVersion, leerHuellas } from '@/lib/drive/huellas-de-las-versiones';
import { retirarVersionEnEspera } from '@/lib/drive/retirar-version-en-espera';
import { registrarIncidenciaDeSync } from '@/lib/usage-logger';
import { deleteDocument, getTombstonedIdentities, tombstoneKey } from '@/lib/delete-document';
import { checkUploadLock } from '@/lib/upload-lock';
import { generateEmbeddings } from '@/lib/embeddings';
import { chunkSegments, joinSegments, stripSegmentationMarkers, EXTRACTOR_VERSION } from '@/lib/chunking';
import { saveDocumentChunks, deleteDocumentChunksForGeneration } from '@/lib/persist-chunks';
import { randomUUID } from 'crypto';
import { decrypt, encrypt } from '@/lib/crypto';
import { generateContentHash } from '@/lib/analysis/hash-check';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { getOrgFeatures } from '@/lib/plan-features';
import { getProvider } from '@/lib/drive/registry';

export const maxDuration = 300;

// POST: Set folder and trigger initial sync
// GET: Get sync status and folder structure
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUserHybrid(req);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const supabase = createServiceClient();

    const orgR = await resolverOrg(supabase, user.id);
    if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
    const org = orgR.org;
    const orgId = org.orgId;

    // Candado (B.64): el sync es una mutación mayor del corpus (escribe, actualiza
    // y borra). Si otro usuario tiene el candado, se rechaza con 423 visible.
    // El portador no se bloquea a sí mismo.
    const lockCheck = await checkUploadLock(supabase, orgId, user.id);
    if (lockCheck.locked) {
      return NextResponse.json(
        { error: `El corpus está bloqueado por ${lockCheck.lockedByEmail || 'otro usuario'}. Espera a que termine.`, errorType: 'upload_locked' },
        { status: 423 }
      );
    }

    const features = await getOrgFeatures(supabase, orgId);
    if (!features.hasDrive) {
      return NextResponse.json(
        { error: 'Google Drive disponible a partir del plan Pro' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { folderId, folderName } = body;

    const { data: connection, error: connectionError } = await supabase.from('drive_connections')
      .select('*')
      .eq('org_id', orgId)
      .single();
    if (connectionError) {
      console.error(`[DRIVE SYNC] select-connection fallo | org=${orgId} | code=${connectionError.code ?? '?'} | ${connectionError.message}`);
      return NextResponse.json({ error: 'Error al leer la conexion de Drive' }, { status: 500 });
    }

    // ⚠️ B.187 — LA COMPARACIÓN VA ANTES DE ESCRIBIR, y ese orden ES el arreglo:
    // si se actualizara primero, `connection.folder_id` ya sería la carpeta nueva
    // y no habría forma de saber que cambió. Quien decide qué se borra
    // (`decidirSincronizacion`) necesita este dato, y éste es el único momento en
    // que todavía existe.
    const carpetaCambiada = Boolean(folderId) && folderId !== connection.folder_id;
    if (carpetaCambiada) {
      console.warn(`[DRIVE SYNC] carpeta cambiada | org=${orgId} | ${connection.folder_id} -> ${folderId} | no se borra nada en esta pasada`);
    }

    if (folderId && folderName) {
      const { error: folderError } = await supabase.from('drive_connections')
        .update({ folder_id: folderId, folder_name: folderName })
        .eq('org_id', orgId);
      if (folderError) {
        console.error(`[DRIVE SYNC] update-folder fallo | org=${orgId} | code=${folderError.code ?? '?'} | ${folderError.message}`);
      }
    }

    if (!connection) {
      return NextResponse.json({ error: 'No hay conexión de Drive' }, { status: 404 });
    }

    const provider = getProvider(connection.provider || 'google_drive');

    // Refresh token if needed
    let accessToken: string = decrypt(connection.access_token);
    if (new Date(connection.token_expires_at) < new Date()) {
      try {
        const newTokens = await provider.refreshAccessToken(decrypt(connection.refresh_token));
        accessToken = newTokens.accessToken;
        const { error: tokenUpdateError } = await supabase.from('drive_connections')
          .update({
            access_token: encrypt(newTokens.accessToken),
            // Persistir TAMBIEN el refresh_token: Microsoft puede rotarlo en cada
            // refresco (OneDrive devuelve data.refresh_token cuando lo hace). Si no se
            // guarda, la fila conserva el viejo y el SIGUIENTE refresco falla, dejando
            // la conexion muerta sin aviso: el usuario tiene que reconectar Drive a
            // mano. Se escribe siempre, sin condicion: el campo es obligatorio en
            // DriveTokens y ambos providers devuelven un string valido (Google reenvia
            // el mismo, OneDrive el nuevo o el mismo como fallback), asi que cuando no
            // ha cambiado esto lo reescribe identico, que es inocuo.
            refresh_token: encrypt(newTokens.refreshToken),
            token_expires_at: newTokens.expiresAt.toISOString(),
          })
          .eq('org_id', orgId);
        if (tokenUpdateError) {
          console.error(`[DRIVE SYNC] update-token fallo | org=${orgId} | code=${tokenUpdateError.code ?? '?'} | ${tokenUpdateError.message}`);
        }
      } catch {
        return NextResponse.json({ error: 'Error renovando token de acceso' }, { status: 401 });
      }
    }

    const targetFolderId = folderId || connection.folder_id;
    console.log(`[DRIVE SYNC] Starting sync for folder: ${targetFolderId}`);

    const listado = await provider.listFiles(accessToken, targetFolderId);

    const { data: existingDocs, error: existingError } = await supabase.from('documents')
      .select('id, name, provider_file_id, source_modified_at, chunk_count, analysis_status, active_generation')
      .eq('org_id', orgId)
      .eq('source', provider.name);
    if (existingError) {
      // Critico: sin la lista de documentos existentes, el sync trataria
      // todo el corpus como nuevo (reindexando y duplicando) y no detectaria
      // borrados. Abortar es la unica opcion segura.
      console.error(`[DRIVE SYNC] select-existing fallo | org=${orgId} | source=${provider.name} | code=${existingError.code ?? '?'} | ${existingError.message}`);
      return NextResponse.json({ error: 'Error al leer los documentos existentes; sync cancelado' }, { status: 500 });
    }

    // ⚠️ LA GUARDA DEL LISTADO (01/09/2026). Aquí, en cuanto se tienen las dos
    // listas, y por el MISMO criterio que el bloque de arriba aplica a la
    // lectura de Supabase: si una de las dos no se pudo leer, abortar es la
    // única opción segura. La de Supabase ya abortaba; la del proveedor
    // devolvía lista vacía, y una lista vacía significa aquí «el usuario borró
    // todo» — o sea BORRAR EL CORPUS ENTERO por un 500 de un segundo.
    // Quién se borra lo decide `decidirSincronizacion` y solo él: cruzar los
    // ids otra vez aquí sería la segunda implementación del mismo criterio.
    const decision = decidirSincronizacion(
      listado,
      existingDocs || [],
      carpetaCambiada ? 'carpeta_cambiada' : 'misma_carpeta',
    );
    if (decision.aborta) {
      console.error(`[DRIVE SYNC] listado no fiable | org=${orgId} | source=${provider.name} | ${decision.motivo}`);
      return NextResponse.json(
        { error: 'No se pudo leer la lista de archivos del proveedor; sync cancelado sin cambios.' },
        { status: 502 },
      );
    }
    const allFiles = decision.archivos;
    console.log(`[DRIVE SYNC] Found ${allFiles.length} files`);

    const existingMap = new Map(
      (existingDocs || []).map(d => [d.provider_file_id, d])
    );

    // C.4d (F-5 remache i): cargar los staged de la org en lote (patrón anti-N+1).
    // La fila document_staged es el marcador de "versión pendiente de validar" (F-3)
    // y trae el source_modified_at del último cambio no validado (F-5 remache ii).
    const { data: stagedRows, error: stagedError } = await supabase
      .from('document_staged')
      .select('document_id, generation, source_modified_at, chunk_count, content_hash')
      .eq('org_id', orgId);
    if (stagedError) {
      console.error(`[DRIVE SYNC] Error cargando document_staged | org=${orgId} | ${stagedError.message}`);
      return NextResponse.json({ error: 'Error al cargar versiones pendientes' }, { status: 500 });
    }
    const stagedMap = new Map((stagedRows || []).map(s => [s.document_id, s]));

    // Lápidas: identidades excluidas a propósito por el usuario. Se cargan una
    // sola vez (no una consulta por archivo) y se consultan antes de importar
    // para no reimportar lo que se quitó del corpus (C.2 paso 4).
    const tombstonedIdentities = await getTombstonedIdentities(supabase, orgId);

    let newCount = 0;
    let updatedCount = 0;
    let versionedCount = 0;
    let stagedReplacedCount = 0;
    let unreadableCount = 0;
    let skippedCount = 0;
    let skippedExcludedCount = 0;
    let failedCount = 0;

    for (const file of allFiles) {
      const existing = existingMap.get(file.id);
      // C.4d-2b (T2, F-16): el staged es el CERROJO cuando existe, asi que hay que
      // leerlo ANTES del chequeo de salto, no dentro del try.
      const stagedRow = existing ? stagedMap.get(existing.id) : undefined;

      // Lápida: excluido a propósito, no reimportar. Antes de descargar.
      if (tombstonedIdentities.has(tombstoneKey(provider.name, file.id))) {
        skippedExcludedCount++;
        console.log(`[DRIVE SYNC] Saltado por exclusión (lápida): ${file.name}`);
        continue;
      }

      // Cerrojo T2 (F-4, F-5(3)(ii); doctrina fijada en F-16). El descriptor de la
      // fila activa NO sirve como cerrojo cuando hay una version en vuelo: queda
      // congelado en la fecha de lo que se sirve, asi que el archivo no se saltaba
      // NUNCA y cada sync reconstruia el mismo staged (re-embeddings) y reseteaba
      // su analysis_result_id, destruyendo la decision pendiente del portero.
      const lockModifiedAt = stagedRow?.source_modified_at ?? existing?.source_modified_at ?? null;
      if (lockModifiedAt && file.modifiedTime &&
          new Date(file.modifiedTime) <= new Date(lockModifiedAt)) {
        skippedCount++;
        continue;
      }

      // Todo el procesamiento del archivo va en try/catch: un archivo que falla
      // se cuenta como failed y el sync SIGUE con los demás (aislamiento honesto).
      // La fila vieja NUNCA se borra en reemplazo: se actualiza en sitio (C.3).
      try {
        const segments = await provider.downloadFile(accessToken, file.id, file.mimeType);
        const text = joinSegments(segments);
        if (!text || text.trim().length < 50) {
          // Se cuenta: antes este continue no incrementaba NINGUN contador, asi que un
          // archivo ilegible (formato que el extractor no entiende, PDF escaneado sin
          // OCR, documento practicamente vacio) desaparecia del recuento y el usuario
          // creia que se habia indexado. El corpus quedaba incompleto en silencio.
          unreadableCount++;
          // ⚠️ Y CON NOMBRE (02/09). El recuento seguía sin decir CUÁL, y éste
          // es el caso más accionable de los tres: lo arregla el usuario
          // —convertir el PDF, arreglar el fichero— pero solo si sabe cuál es.
          // No es una avería: el fichero se descargó bien. Su motivo lo dice.
          await registrarIncidenciaDeSync(supabase, {
            especie: 'ilegible', documento: file.name,
            detalle: `${text?.trim().length ?? 0} caracteres`,
            orgId, userId: user.id, endpoint: '/api/drive/sync',
          });
          console.warn(`[DRIVE SYNC] Texto vacío o muy corto, se omite: ${file.name} | chars=${text?.trim().length ?? 0}`);
          continue;
        }

        const isReplacement = Boolean(existing);
        // En reemplazo se CONSERVA el documentId viejo (update en sitio).
        const documentId = existing ? existing.id : randomUUID();

        // C.4d-1: decidir la generación objetivo ANTES de construir los vectores (F-5 R1).
        // - Versionar (doc 'analizado': hay versión validada que el chat sirve → protegerla):
        //     targetGen = staged existente (reutiliza su generación, F-4(2)) o active_generation+1.
        // - Sobrescribir (doc 'pendiente': nada validado): targetGen = active_generation (F-5 R1: NO 1).
        // - Doc nuevo: targetGen = 1.
        let targetGen: number;
        let isVersioning = false;
        if (existing && existing.analysis_status === 'analizado') {
          targetGen = stagedRow ? stagedRow.generation : (existing.active_generation ?? 1) + 1;
          isVersioning = true;
        } else if (existing) {
          targetGen = existing.active_generation ?? 1;
        } else {
          targetGen = 1;
        }

        // El hash ANTES de chunkear/embeber: si el contenido no cambio, la guarda de
        // abajo corta sin pagar embeddings. Sobre el texto limpio: el marcador de
        // segmentacion (hojas de calculo) es una senal interna de chunkText, no
        // contenido -- si entrara en el hash, el mismo archivo sin cambios reales
        // parecería "tocado" en cada sync.
        const contentHash = generateContentHash(stripSegmentationMarkers(text));

        // 29/12/2026: si es una version nueva lo decide el TEXTO, no la fecha (`version-nueva.ts`).
        // Con su propia huella, que distingue las mayusculas (`contentHash` no). Si no se pueden leer las de las otras, no se
        // decide nada: sin guardar la fecha, el siguiente sync lo repite.
        const huellas = isVersioning ? await leerHuellas(supabase, { orgId, documentId }) : null;
        if (isVersioning && !huellas) {
          failedCount++;
          continue;
        }
        const version = huellas ? decidirVersion(huellaDeLaVersion(text), huellas) : null;

        // Toque-sin-cambio (F-16 Q2): el archivo se re-guardo en Drive (modifiedTime
        // avanzo) pero el texto es IDENTICO al del staged en vuelo. Reemplazar el
        // staged aqui destruiria la decision humana pendiente (analysis_result_id) sin
        // motivo alguno. Se avanza SOLO el cerrojo del staged (aprende la fecha nueva)
        // y se cuenta como sin-cambios. Vectores y puntero, intactos.
        if (stagedRow && version?.especie === 'la_que_espera') {
          const { error: touchError } = await supabase
            .from('document_staged')
            .update({ source_modified_at: file.modifiedTime })
            .eq('document_id', documentId)
            .eq('org_id', orgId);
          if (touchError) {
            console.error(`[DRIVE SYNC] staged-touch fallo | doc=${documentId} | name=${file.name} | code=${touchError.code ?? '?'} | ${touchError.message}`);
            failedCount++;
            continue;
          }
          skippedCount++;
          console.log(`[DRIVE SYNC] Toque sin cambio (staged g${stagedRow.generation} intacto): ${file.name}`);
          continue;
        }

        // El texto que ya se sirve, o el ultimo que el usuario descarto: no hay nada que revisar. Se guarda la fecha, para no
        // volver a descargarlo, y se cuenta como sin cambios. Si no se puede guardar, el siguiente sync lo repite.
        if (version?.especie === 'sin_cambios') {
          // Habia otra version en espera y Drive ha vuelto atras: ya no existe alli, se retira. ANTES de guardar la fecha: si
          // no se retira (fallo, o alguien la activo mientras tanto), sin la fecha el siguiente sync lo vuelve a mirar.
          if (version.retira && stagedRow) {
            const retirada = await retirarVersionEnEspera(supabase, { orgId, documentId, huella: stagedRow.content_hash });
            if (retirada !== 'retirada') {
              failedCount++;
              continue;
            }
          }
          const { error: selloError } = await supabase
            .from('documents')
            .update({ source_modified_at: file.modifiedTime })
            .eq('id', documentId)
            .eq('org_id', orgId);
          if (selloError) {
            console.error(`[DRIVE SYNC] sello-sin-cambios fallo | org=${orgId} | doc=${documentId} | code=${selloError.code ?? '?'}`);
            failedCount++;
            continue;
          }
          skippedCount++;
          console.log(`[DRIVE SYNC] codigo=TEXTO_SIN_CAMBIOS | org=${orgId} | doc=${documentId} | igual_a=${version.igualA}`);
          continue;
        }

        const chunks = chunkSegments(segments, documentId, file.name, orgId);
        const embeddings = await generateEmbeddings(chunks.map(c => c.text));

        const vectors = chunks.map((chunk, i) => ({
          id: buildVectorId(documentId, targetGen, i),
          values: embeddings[i],
          metadata: {
            text: chunk.text,
            documentId,
            documentName: file.name,
            chunkIndex: i,
            totalChunks: chunks.length,
            orgId,
            source: provider.name,
            folderPath: file.folderPath ?? '/',
            analysisStatus: 'pendiente',
            generation: targetGen,
          },
        }));

        // Construir antes de destruir: subir los vectores nuevos primero.
        await upsertVectors(orgId, vectors);

        if (isReplacement) {
          // Borrar "zombis": chunks de la versión vieja que sobran si la nueva
          // tiene menos. Fuente de verdad = lo que HAY en Pinecone, no chunk_count.
          const existingIds = await listVectorIdsByPrefix(orgId, documentId);
          const newChunkCount = chunks.length;
          const zombieIds: string[] = [];
          let anomalies = 0;
          for (const id of existingIds) {
            const parsed = parseVectorId(id);
            if (parsed === null) {
              anomalies++;
              console.warn(`[DRIVE SYNC] ID de vector anómalo (no parsea): ${id} | doc=${documentId}`);
              continue;
            }
            // Al versionar: recortar zombis SOLO dentro de la generación objetivo
            // (F-4(2)), sin tocar la activa. Al sobrescribir: como hoy (la generación
            // activa es la única, targetGen === active_generation).
            if (parsed.generation === targetGen && parsed.chunkIndex >= newChunkCount) {
              zombieIds.push(id);
            }
          }
          if (anomalies > 0) {
            console.warn(`[DRIVE SYNC] ${anomalies} IDs anómalos en doc=${documentId} (${file.name})`);
          }
          if (zombieIds.length > 0) {
            await deleteVectorsByIds(orgId, zombieIds);
            console.log(`[DRIVE SYNC] Zombis borrados: ${zombieIds.length} | doc=${documentId} | ${file.name}`);
          }

          if (isVersioning) {
            // C.4d-1 rama VERSIONAR: NO tocar la fila documents ni la generación
            // activa. Guardar la versión nueva en document_staged (marcador F-3).
            // Vectores ya subidos arriba (gN, pendiente); la fila staged va AL FINAL
            // (F-5 R3: la señal se escribe cuando lo demás ya existe). Reutiliza la
            // generación si ya había staged (F-4(2)); upsert por PK document_id.
            const { error: stagedUpsertError } = await supabase
              .from('document_staged')
              .upsert({
                document_id: documentId,
                org_id: orgId,
                generation: targetGen,
                full_text: stripSegmentationMarkers(text),
                // F-105 paso 0 — ESCRITURA DUAL: los segmentos, ademas del texto plano.
                // Sin ellos la reparacion es solo-prosa: de full_text no salen celdas.
                segments,
                content_hash: contentHash,
                chunk_count: chunks.length,
                size_bytes: Buffer.byteLength(text, 'utf8'),
                source_modified_at: file.modifiedTime,
                // d-2b (F-12): contenido nuevo -> el analisis que freno la version
                // anterior del staged ya no lo describe. Reset explicito del puntero
                // (un upsert conserva las columnas no mencionadas, asi que si no se
                // pone null aqui, el puntero viejo sobreviviria al reemplazo).
                analysis_result_id: null,
              });
            if (stagedUpsertError) {
              console.error(`[DRIVE SYNC] staged-upsert fallo | doc=${documentId} | name=${file.name} | code=${stagedUpsertError.code ?? '?'} | ${stagedUpsertError.message}`);
              failedCount++;
              continue;
            }
            // Chunks tipados (F-20 Paso 2). La fila de documents YA existe
            // (rama versionar: doc ya indexado antes), la FK está satisfecha.
            // Borra-y-reinserta: esta (documentId, targetGen) puede haberse
            // escrito ya en un sync anterior si hubo un staged previo con la
            // misma generación (F-4(2)) — sin el borrado quedarían chunks
            // zombis con chunk_index que ya no corresponde a nada, igual que
            // ya se resuelve para los vectores de Pinecone más arriba.
            await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation: targetGen });
            await saveDocumentChunks(supabase, { orgId, documentId, generation: targetGen, chunks });

            versionedCount++;
            if (stagedRow) {
              stagedReplacedCount++;
              console.log(`[DRIVE SYNC] Staged REEMPLAZADO (habia una version en vuelo; su analisis y su decision pendiente caducan): ${file.name} | doc=${documentId} | g${stagedRow.generation} (${stagedRow.source_modified_at}) -> g${targetGen} (${file.modifiedTime})`);
            }
            console.log(`[DRIVE SYNC] Versionado (staged g${targetGen}): ${file.name} (${chunks.length} chunks) — el chat sigue sirviendo la versión activa`);
          } else {
            // RAMA SOBRESCRIBIR (C.3): UPDATE atomico en sitio.
            // Aqui documents.source_modified_at avanza porque descriptor y cerrojo
            // COINCIDEN: lo procesado es exactamente lo que pasa a servirse. Cuando
            // no coinciden (rama versionar) el cerrojo vive en el staged (F-16 Q1).
            // El cerrojo avanza cuando una version remota FUE PROCESADA: por
            // sobrescritura (aqui), por swap (P2 hereda la fecha del staged) o por
            // decision humana (discard-staged la sella al descartar).
            const { error: updateError } = await supabase
              .from('documents')
              .update({
                name: file.name,
                size_bytes: Buffer.byteLength(text, 'utf8'),
                chunk_count: chunks.length,
                status: 'indexed',
                analysis_status: 'pendiente',
                source_modified_at: file.modifiedTime,
                folder_path: file.folderPath ?? '/',
                folder_id: file.parentId ?? null,
                full_text: stripSegmentationMarkers(text),
                // F-105 paso 0 — ESCRITURA DUAL: los segmentos, ademas del texto plano.
                // Sin ellos la reparacion es solo-prosa: de full_text no salen celdas.
                segments,
                content_hash: contentHash,
                extractor_version: EXTRACTOR_VERSION,
              })
              .eq('id', documentId)
              .eq('org_id', orgId);

            if (updateError) {
              // Update falló tras subir vectores: Pinecone adelantado, fila vieja
              // intacta (no se borró). Recuperable: source_modified_at no avanzó,
              // el próximo sync reintenta. Se cuenta como fallo.
              console.error(`[DRIVE SYNC] update-en-sitio fallo | org=${orgId} | doc=${documentId} | name=${file.name} | code=${updateError.code ?? '?'} | ${updateError.message}`);
              failedCount++;
              continue;
            }
            // Chunks tipados (F-20 Paso 2). La fila de documents ya existe
            // (se acaba de actualizar en sitio). Borra-y-reinserta: la
            // generación se reutiliza sync tras sync y el número de chunks
            // puede cambiar — mismo motivo que en la rama versionar.
            await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation: targetGen });
            await saveDocumentChunks(supabase, { orgId, documentId, generation: targetGen, chunks });

            updatedCount++;
            console.log(`[DRIVE SYNC] Actualizado en sitio: ${file.name} (${chunks.length} chunks)`);
          }
        } else {
          // Documento nuevo: insert normal.
          const { error: insertError } = await supabase.from('documents').insert({
            id: documentId,
            name: file.name,
            size_bytes: Buffer.byteLength(text, 'utf8'),
            chunk_count: chunks.length,
            org_id: orgId,
            user_id: user.id,
            status: 'indexed',
            source: provider.name,
            analysis_status: 'pendiente',
            provider_file_id: file.id,
            source_modified_at: file.modifiedTime,
            folder_path: file.folderPath ?? '/',
            folder_id: file.parentId ?? null,
            full_text: stripSegmentationMarkers(text),
            // F-105 paso 0 — ESCRITURA DUAL: los segmentos, ademas del texto plano.
            // Sin ellos la reparacion es solo-prosa: de full_text no salen celdas.
            segments,
            content_hash: contentHash,
            extractor_version: EXTRACTOR_VERSION,
          });

          if (insertError) {
            if (insertError.code === '23505') {
              console.error(`[DRIVE SYNC] IDENTIDAD DUPLICADA (23505) | org=${orgId} | file=${file.id} | name=${file.name} | provider=${provider.name} | ${insertError.message}`);
            } else {
              console.error(`[DRIVE SYNC] insert fallo | org=${orgId} | file=${file.id} | name=${file.name} | code=${insertError.code ?? '?'} | ${insertError.message}`);
            }
            failedCount++;
            continue;
          }
          // Chunks tipados (F-20 Paso 2). La fila de documents se acaba de
          // insertar (documentId nuevo): sin delete previo, no hay nada que
          // reutilizar todavía.
          await saveDocumentChunks(supabase, { orgId, documentId, generation: targetGen, chunks });

          newCount++;
          console.log(`[DRIVE SYNC] Indexed: ${file.name} (${chunks.length} chunks) [${file.folderPath ?? '/'}]`);
        }
      } catch (err) {
        console.error(`[DRIVE SYNC] Fallo procesando ${file.name} | doc-file=${file.id} |`, err);
        failedCount++;
        // El documento no entró al corpus, y hasta hoy eso solo se sabía
        // mirando este log EN EL MOMENTO. Pasó con OPE-13.
        await registrarIncidenciaDeSync(supabase, {
          especie: 'fallo_al_procesar', documento: file.name,
          detalle: err instanceof Error ? err.message : String(err),
          orgId, userId: user.id, endpoint: '/api/drive/sync',
        });
        continue;
      }
    }

    // Detect deletions: docs whose provider_file_id is no longer in Drive
    let deletedCount = 0;
    const docsToDelete = decision.borrar;

    let deleteFailedCount = 0;
    for (const doc of docsToDelete) {
      // Borrado remoto: el archivo desapareció del proveedor. reason='remote_deleted'
      // => sin lápida (no hay reimportación que bloquear, y una lápida impediría
      // restaurarlo si el usuario lo recupera en su Drive). Borrado vía la función
      // compartida de C.2 (vectores + fila, con .error verificado).
      const result = await deleteDocument(supabase, {
        orgId,
        documentId: doc.id,
        reason: 'remote_deleted',
        actorUserId: user.id,
      });
      if (result.ok) {
        deletedCount++;
        console.log(`[DRIVE SYNC] Deleted ${doc.name}`);
      } else {
        console.error(`[DRIVE SYNC] delete failed | doc=${doc.id} | name=${doc.name} | ${result.error ?? 'error desconocido'}`);
        deleteFailedCount++;
        // Divergencia que DURA: el documento ya no está en Drive y sigue en el
        // corpus. Se autocorrige en el siguiente sync, pero hasta entonces el
        // chat lo sirve como si existiera.
        await registrarIncidenciaDeSync(supabase, {
          especie: 'fallo_al_borrar', documento: doc.name,
          detalle: result.error ?? 'error desconocido',
          orgId, userId: user.id, endpoint: '/api/drive/sync',
        });
      }
    }

    const { error: syncedAtError } = await supabase.from('drive_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('org_id', orgId);
    if (syncedAtError) {
      console.error(`[DRIVE SYNC] update-last-synced fallo | org=${orgId} | code=${syncedAtError.code ?? '?'} | ${syncedAtError.message}`);
    }

    console.log(`[DRIVE SYNC] Complete: ${newCount} new, ${updatedCount} updated, ${deletedCount} deleted, ${skippedCount} unchanged, ${failedCount} failed, ${deleteFailedCount} delete-failed, ${skippedExcludedCount} excluded, ${versionedCount} versioned, ${stagedReplacedCount} staged-replaced, ${unreadableCount} unreadable`);

    return NextResponse.json({
      success: failedCount === 0,
      stats: {
        new: newCount,
        updated: updatedCount,
        versioned: versionedCount,
        stagedReplaced: stagedReplacedCount,
        deleted: deletedCount,
        skipped: skippedCount,
        skippedExcluded: skippedExcludedCount,
        failed: failedCount,
        unreadable: unreadableCount,
        deleteFailed: deleteFailedCount,
        total: allFiles.length,
      },
      // ⚠️ B.187 — LO ÚNICO QUE EL USUARIO PUEDE SABER HOY, y por eso se
      // devuelve: al cambiar de carpeta ya no se borra nada, así que los
      // documentos de la anterior SIGUEN EN EL CORPUS. Eso es deliberado —
      // borrarlos era el fallo— pero deja un estado que hay que poder contar:
      // están indexados y ya no se sincronizan con ninguna carpeta.
      // No se inventa aquí ningún texto de interfaz: se da el HECHO, y quien
      // pinte decide cómo decirlo.
      carpetaCambiada,
    });
  } catch (error: unknown) {
    console.error('Error in /api/drive/sync:', error);
    const message = error instanceof Error ? error.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUserHybrid(req);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const supabase = createServiceClient();

    const orgR = await resolverOrg(supabase, user.id);
    if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
    const org = orgR.org;
    const orgId = org.orgId;

    const featuresGet = await getOrgFeatures(supabase, orgId);
    if (!featuresGet.hasDrive) {
      return NextResponse.json(
        { error: 'Google Drive disponible a partir del plan Pro' },
        { status: 403 }
      );
    }

    const { data: connection } = await supabase.from('drive_connections')
      .select('*')
      .eq('org_id', orgId)
      .single();

    if (!connection) {
      return NextResponse.json({ connected: false });
    }

    const provider = getProvider(connection.provider || 'google_drive');

    let accessToken: string = decrypt(connection.access_token);
    if (new Date(connection.token_expires_at) < new Date()) {
      try {
        const newTokens = await provider.refreshAccessToken(decrypt(connection.refresh_token));
        accessToken = newTokens.accessToken;
        await supabase.from('drive_connections')
          .update({
            access_token: encrypt(newTokens.accessToken),
            // Mismo motivo que en el refresco del POST: si Microsoft rota el
            // refresh_token y no se persiste, el proximo refresco muere.
            refresh_token: encrypt(newTokens.refreshToken),
            token_expires_at: newTokens.expiresAt.toISOString(),
          })
          .eq('org_id', orgId);
      } catch {
        return NextResponse.json({ connected: false, error: 'Token expirado' });
      }
    }

    const folders = await provider.listFolders(accessToken, connection.folder_id);

    return NextResponse.json({
      connected: true,
      email: connection.email,
      folderId: connection.folder_id,
      folderName: connection.folder_name,
      lastSynced: connection.last_synced_at,
      folders,
      provider: provider.name,
    });
  } catch (error: unknown) {
    console.error('Error getting drive status:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
