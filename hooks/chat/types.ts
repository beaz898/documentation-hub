export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'loading' | 'error' | 'aviso';
  content: string;
  sources?: Array<{ documentName: string; score: number }>;
  question?: string;
  noContext?: boolean;
  relevantDocsFound?: number;
  documentsUsed?: number;
}

export interface Document {
  id: string;
  name: string;
  size_bytes: number;
  chunk_count: number;
  created_at: string;
  status: string;
  source?: string;
  /** ⚠️ B.202 — LA MARCA DE QUE HAY ALGO AGUAS ARRIBA QUE PUEDE PISARLO. No se
   *  interpreta aquí ni en ningún componente: la pregunta la contesta
   *  `tieneOriginalEnLaNube`, la misma función que usa el veto del servidor. */
  provider_file_id?: string | null;
  /** El vocabulario vive en `lib/documents/estado.ts` — NO se reenumera aquí.
   *  Hasta el 02/09 este comentario listaba los valores y ya estaba
   *  desactualizado: le faltaba `en_revision`. Tres copias y ninguna
   *  autoritativa era el problema, no la falta de una cuarta. */
  analysis_status?: string;
  /** Tiene una versión nueva en espera. Falta si el servidor no pudo leerlo. */
  version_en_espera?: boolean;
}

export interface DriveStatus {
  connected: boolean;
  email?: string;
  folderName?: string;
  lastSynced?: string;
  folders?: Array<{ id: string; name: string; fileCount: number }>;
  provider?: string;
}

export interface PendingAnalysis {
  fileName: string;
  /** Dónde está el fichero. Sirve para BORRARLO desde el cliente; para que el
   *  servidor lo LEA va `ref`. */
  storagePath: string;
  /**
   * B.204 — la referencia firmada que emitió el servidor al autorizar la subida.
   * ⚠️ OPCIONAL SOLO DURANTE LA VENTANA DE LECTURA DUAL: una pestaña abierta
   * antes del despliegue sigue sin tenerla. Deja de ser opcional en el commit 4.
   */
  ref?: string;
  fileSize: number;
  analysis: Record<string, unknown>;
  documentSources?: Record<string, string[]>;
  /** Regla 6 (02/09): `false` si la fila de `analysis_results` no se pudo
   *  escribir. AUSENTE = se asume guardado — ver `avisosDelAnalisis`. */
  guardado?: boolean;
}

export interface ImprovementTarget {
  fileName: string;
  storagePath?: string;
  /** B.204 — ver `PendingAnalysis.ref`. Ausente desde la bandeja: allí no hay
   *  fichero temporal que autorizar. */
  ref?: string;
  initialText: string;
  analysis: Record<string, unknown>;
  documentSources?: Record<string, string[]>;
  existingDocWithSameName: { id: string; name: string } | null;
}

export interface CreditsInfo {
  remaining: number;
  extra: number;
  plan: string;
  subscriptionStatus: string;
  gracePeriodEndsAt: string | null;
}

export interface SessionInfo {
  access_token: string;
  user: { email?: string; id: string };
}
