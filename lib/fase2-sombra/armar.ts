import type { ConsultaParaLeer } from './lotes';
import type { DocumentoDeLaColaGuardada, EstadoDeUnaPareja } from './cuenta';
import { EXIGENCIAS, FRASES, casaConElCodigo, codigoDelNombre, normalizar, type CodigoDelAnalizado } from './exigencias';

/**
 * ARMAR LA LECTURA DE UN RÁPIDO YA GUARDADO, SIN BASE (la lee la ruta y le pasa los datos). De la cola de la criba v2
 * salen las parejas; de los trozos de la generación activa, sus textos. Lo que no se puede armar no se lee, y se cuenta
 * con su motivo. Nada aquí llama a un modelo.
 */

export interface DocumentoDelCorpus {
  id: string;
  name: string;
  createdAt: string;
  contentHash: string | null;
}

export interface RapidoGuardado {
  createdAt: string;
  huella: string | null;
  criba: unknown;
}

export type MotivoNoLeible = 'candidato_ya_no_esta' | 'candidato_subido_despues' | 'trozo_sin_fila';

export interface ControlDeUnaFrase {
  codigo: string;
  consulta: number;
  trozo: number;
  /** El trozo guardado del candidato lleva la frase sembrada. null: no se pudo mirar. */
  candidatoConSuFrase: boolean | null;
  /** El trozo del analizado lleva la frase con la que choca; null en las de «al menos una» (WEB-01 no se encuentra desde su choque). */
  analizadoConLaQueChoca: boolean | null;
}

export type LecturaArmada =
  | {
      ok: true;
      rapidoCreado: string;
      consultas: ConsultaParaLeer[];
      cola: DocumentoDeLaColaGuardada[];
      noLeibles: (EstadoDeUnaPareja & { motivo: MotivoNoLeible })[];
      controlDeLasFrases: ControlDeUnaFrase[];
    }
  | { ok: false; error: string };

interface EntradaCruda { documentId?: unknown; puesto?: unknown; mejorScore?: unknown; afin?: unknown; alJuez?: unknown; pasajes?: unknown }

const esNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function elAnalizado(docs: readonly DocumentoDelCorpus[], codigo: CodigoDelAnalizado): { ok: true; doc: DocumentoDelCorpus } | { ok: false; error: string } {
  const casan = docs.filter(d => casaConElCodigo(d.name, codigo));
  if (casan.length !== 1) return { ok: false, error: `${codigo} resuelve a ${casan.length} documentos: tiene que ser uno` };
  return { ok: true, doc: casan[0] };
}

export function armarLaLectura(args: {
  analizado: CodigoDelAnalizado;
  doc: DocumentoDelCorpus;
  rapido: RapidoGuardado;
  docs: readonly DocumentoDelCorpus[];
  trozosDelAnalizado: readonly { chunkIndex: number; text: string }[];
  trozosDe: ReadonlyMap<string, readonly { chunkIndex: number; text: string }[]>;
}): LecturaArmada {
  const { analizado, doc, rapido, docs, trozosDelAnalizado, trozosDe } = args;
  if (!rapido.huella || rapido.huella !== doc.contentHash) {
    return { ok: false, error: `${analizado}: la huella del rápido no es el content_hash del documento (se analizó otro texto)` };
  }
  const criba = rapido.criba as { version?: unknown; consultas?: unknown; cola?: unknown } | null;
  if (!criba || criba.version !== 2 || !esNumero(criba.consultas) || !Array.isArray(criba.cola)) {
    return { ok: false, error: `${analizado}: el rápido no tiene criba de la versión 2` };
  }
  if (trozosDelAnalizado.length !== criba.consultas) {
    return { ok: false, error: `${analizado}: ${criba.consultas} consultas y ${trozosDelAnalizado.length} trozos guardados: la consulta i no es el trozo i` };
  }
  const textoDelAnalizado = new Map(trozosDelAnalizado.map(t => [t.chunkIndex, t.text]));
  const porId = new Map(docs.map(d => [d.id, d]));
  const creado = Date.parse(rapido.createdAt);

  const cola: DocumentoDeLaColaGuardada[] = [];
  const noLeibles: (EstadoDeUnaPareja & { motivo: MotivoNoLeible })[] = [];
  const porConsulta = new Map<number, ConsultaParaLeer['pasajes']>();
  const textoDelPasaje = new Map<string, string>();

  for (const e of criba.cola as EntradaCruda[]) {
    if (typeof e.documentId !== 'string' || !esNumero(e.puesto) || !esNumero(e.mejorScore)) {
      return { ok: false, error: `${analizado}: una entrada de la cola no tiene la forma de la criba v2` };
    }
    const documentId = e.documentId;
    const candidato = porId.get(documentId);
    const pasajes = Array.isArray(e.pasajes)
      ? (e.pasajes as { consulta?: unknown; trozo?: unknown; score?: unknown }[])
        .filter(p => esNumero(p.consulta) && esNumero(p.trozo) && esNumero(p.score))
        .map(p => ({ consulta: p.consulta as number, trozo: p.trozo as number, score: p.score as number }))
      : null;
    cola.push({
      documentId, codigo: candidato ? codigoDelNombre(candidato.name) : null, puesto: e.puesto, mejorScore: e.mejorScore,
      afin: e.afin === true, alJuez: e.alJuez === true, pasajes,
    });
    const motivoDelDocumento: MotivoNoLeible | null = !candidato ? 'candidato_ya_no_esta'
      : Date.parse(candidato.createdAt) > creado ? 'candidato_subido_despues' : null;
    const textos = new Map((trozosDe.get(documentId) ?? []).map(t => [t.chunkIndex, t.text]));
    for (const p of pasajes ?? []) {
      const texto = textos.get(p.trozo);
      const motivo = motivoDelDocumento ?? (texto === undefined || !textoDelAnalizado.has(p.consulta) ? 'trozo_sin_fila' : null);
      if (motivo) { noLeibles.push({ documentId, consulta: p.consulta, trozo: p.trozo, estado: 'no_leible', motivo }); continue; }
      textoDelPasaje.set(`${documentId}#${p.trozo}`, texto as string);
      const lista = porConsulta.get(p.consulta) ?? [];
      lista.push({ documentId, trozo: p.trozo, score: p.score, texto: texto as string });
      porConsulta.set(p.consulta, lista);
    }
  }

  const consultas: ConsultaParaLeer[] = [...porConsulta.keys()].sort((a, b) => a - b)
    .map(c => ({ consulta: c, texto: textoDelAnalizado.get(c) as string, pasajes: porConsulta.get(c) ?? [] }));

  const exig = EXIGENCIAS[analizado];
  const idDe = (codigo: string) => cola.find(d => d.codigo === codigo)?.documentId;
  const controlDeLasFrases: ControlDeUnaFrase[] = [...exig.choque.map(p => ({ p, choca: true })), ...exig.alMenosUna.map(p => ({ p, choca: false }))]
    .map(({ p, choca }) => {
      const id = idDe(p.codigo);
      const deCandidato = id ? textoDelPasaje.get(`${id}#${p.trozo}`) : undefined;
      const delAnalizado = textoDelAnalizado.get(p.consulta);
      const f = FRASES[p.codigo];
      const choque = f?.choque[analizado];
      return {
        codigo: p.codigo, consulta: p.consulta, trozo: p.trozo,
        candidatoConSuFrase: deCandidato === undefined || !f ? null : normalizar(deCandidato).includes(f.marca),
        analizadoConLaQueChoca: !choca || delAnalizado === undefined || !choque ? null : normalizar(delAnalizado).includes(choque),
      };
    });

  return { ok: true, rapidoCreado: rapido.createdAt, consultas, cola, noLeibles, controlDeLasFrases };
}
