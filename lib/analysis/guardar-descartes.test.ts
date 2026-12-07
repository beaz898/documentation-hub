import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { guardarUnoAUno, lineaDeLosDescartes, type EscribirFila } from './guardar-descartes';
import { descarteDeProsa, huellaDeDescarte, huellaSolicitada } from './descartes';

/**
 * PASO 5 DE LOS DESCARTES POR TRAMO (07/12/2026): la decisión de los dos escritores, con una escritura inyectada (no
 * Supabase: el alcance de vitest lo deja fuera). Lo mismo contra las reglas de verdad, en PGlite:
 * `claude/arneses/chg/guardar-descartes-en-la-base.test.ts`. Las rutas no se ejecutan aquí; su cableado se lee.
 */
const A = '00000001-0000-0000-0000-000000000000';
const B = 'f0000000-0000-0000-0000-000000000000';
const CITAS = { doc_a: A, cita_a: 'cita de a', doc_b: B, cita_b: 'cita de b' };
const h = (c: string) => c.repeat(64);

/** Una escritura que rechaza con `codigo` las filas cuya huella está en `rechazaConCitas` (sólo si llevan citas) o en
 *  `rechazaSiempre`, y apunta cada llamada. */
function escritura(rechazaConCitas: string[] = [], rechazaSiempre: string[] = [], codigo = '23514') {
  const llamadas: Array<{ huella: string; conCitas: boolean }> = [];
  const escribir: EscribirFila = async ({ huella, citas }) => {
    llamadas.push({ huella, conCitas: citas !== null });
    if (rechazaSiempre.includes(huella)) return { codigo };
    if (citas && rechazaConCitas.includes(huella)) return { codigo };
    return { codigo: null };
  };
  return { escribir, llamadas };
}

describe('guardarUnoAUno', () => {
  it('cada descarte con citas se escribe una vez, con ellas', async () => {
    const e = escritura();
    const r = await guardarUnoAUno([{ huella: h('1'), citas: CITAS }, { huella: h('2'), citas: CITAS }], e.escribir);
    expect(r).toEqual({ conCitas: 2, soloHuellaPorRechazo: 0, sinCitas: 0, fallidos: 0, rechazos: [] });
    expect(e.llamadas).toEqual([{ huella: h('1'), conCitas: true }, { huella: h('2'), conCitas: true }]);
  });

  it('el rechazado se reintenta sin citas y se cuenta, y los de antes y después siguen', async () => {
    const e = escritura([h('2')], [], '23503');
    const r = await guardarUnoAUno([1, 2, 3].map(i => ({ huella: h(String(i)), citas: CITAS })), e.escribir);
    expect(r).toEqual({ conCitas: 2, soloHuellaPorRechazo: 1, sinCitas: 0, fallidos: 0, rechazos: ['23503'] });
    expect(e.llamadas).toEqual([
      { huella: h('1'), conCitas: true },
      { huella: h('2'), conCitas: true }, { huella: h('2'), conCitas: false },
      { huella: h('3'), conCitas: true },
    ]);
  });

  it('si ni sin citas entra, es un fallido, y los demás siguen', async () => {
    const e = escritura([], [h('1')]);
    const r = await guardarUnoAUno([{ huella: h('1'), citas: CITAS }, { huella: h('2'), citas: CITAS }], e.escribir);
    expect(r).toEqual({ conCitas: 1, soloHuellaPorRechazo: 0, sinCitas: 0, fallidos: 1, rechazos: ['23514'] });
  });

  it('sin citas, una sola escritura, con la huella', async () => {
    const e = escritura();
    const r = await guardarUnoAUno([{ huella: h('1'), citas: null }], e.escribir);
    expect(r).toEqual({ conCitas: 0, soloHuellaPorRechazo: 0, sinCitas: 1, fallidos: 0, rechazos: [] });
    expect(e.llamadas).toEqual([{ huella: h('1'), conCitas: false }]);
  });

  it('la misma huella dos veces es un descarte: se escribe una', async () => {
    const e = escritura();
    await guardarUnoAUno([{ huella: h('1'), citas: CITAS }, { huella: h('1'), citas: null }], e.escribir);
    expect(e.llamadas).toEqual([{ huella: h('1'), conCitas: true }]);
  });
});

describe('lineaDeLosDescartes', () => {
  it('sólo cuentas y códigos', () => {
    expect(lineaDeLosDescartes({ conCitas: 1, soloHuellaPorRechazo: 2, sinCitas: 0, fallidos: 0, rechazos: ['23503', '23514'] }))
      .toBe('con_citas=1 | solo_huella_por_rechazo=2 | sin_citas=0 | fallidos=0 | rechazos=23503,23514');
    expect(lineaDeLosDescartes({ conCitas: 0, soloHuellaPorRechazo: 0, sinCitas: 0, fallidos: 0, rechazos: [] })).toMatch(/rechazos=-$/);
  });
});

describe('descarteDeProsa y huellaSolicitada', () => {
  const coord = (enRevision: string, corpus: string) => ({
    documentoEnRevision: enRevision,
    coordenadas: { existingDocumentId: corpus, newDocSays: `del ${enRevision.slice(0, 2)}`, existingDocSays: `del ${corpus.slice(0, 2)}` },
  });

  it('la huella es la de siempre, y las citas van en el orden canónico, se mire desde el lado que se mire', () => {
    for (const [enRevision, corpus] of [[A, B], [B, A]]) {
      const d = descarteDeProsa(coord(enRevision, corpus))!;
      expect(d.huella).toBe(huellaDeDescarte(coord(enRevision, corpus)));
      expect(d.citas).toEqual({ doc_a: A, cita_a: 'del 00', doc_b: B, cita_b: 'del f0' });
    }
  });

  it('null donde la huella es null', () => {
    expect(descarteDeProsa({ ...coord(A, B), documentoEnRevision: null })).toBeNull();
    expect(descarteDeProsa({ documentoEnRevision: A, coordenadas: { existingDocumentId: B, newDocSays: '', existingDocSays: 'x' } })).toBeNull();
  });

  it('huellaSolicitada de prosa trae las citas; la tabular no', () => {
    const p = huellaSolicitada({ tipo: 'prosa', huella: undefined, documentoEnRevision: B, existingDocumentId: A, newDocSays: 'n', existingDocSays: 'e' });
    expect(p.ok && p.especie === 'prosa' && p.citas).toEqual({ doc_a: A, cita_a: 'e', doc_b: B, cita_b: 'n' });
    const t = huellaSolicitada({ tipo: 'tabular', huella: h('c'), documentoEnRevision: B, existingDocumentId: undefined, newDocSays: undefined, existingDocSays: undefined });
    expect(t.ok && 'citas' in t).toBe(false);
  });
});

describe('el cableado de los dos escritores (se lee el código: las rutas no se ejecutan en vitest)', () => {
  const dismiss = readFileSync('app/api/findings/dismiss/route.ts', 'utf8');
  const indexText = readFileSync('app/api/index-text/route.ts', 'utf8');
  const logs = (src: string) => src.split('\n').filter(l => /console\.(log|warn|error)/.test(l) || /^\s*`/.test(l));

  it('los dos guardan la prosa por registrarDescartesDeProsa; index-text ya no usa el upsert de una vez', () => {
    expect(dismiss).toMatch(/if \(solicitada\.especie === 'prosa'\) \{\s+const guardados = await registrarDescartesDeProsa\(/);
    expect(dismiss).toContain('descartes: [{ huella, citas: solicitada.citas }]');
    expect(indexText).toContain('await registrarDescartesDeProsa(supabase, { orgId, userId: user.id, descartes })');
    expect(indexText).not.toMatch(/registrarDescartes\(/);
  });

  it('el 500 de la entrada directa queda sólo para cuando ni la huella entra', () => {
    expect(dismiss).toContain(`if (guardados.fallidos > 0) return NextResponse.json({ error: 'No se pudo registrar el descarte' }, { status: 500 });`);
  });

  it('ninguna línea de registro de los dos lleva una cita', () => {
    for (const l of [...logs(dismiss), ...logs(indexText)]) {
      expect(l, l).not.toMatch(/newDocSays|existingDocSays|cita_a|cita_b|citas|textoCitado/);
    }
  });

  it('las líneas de registro de los descartes interpolan sólo cuentas', () => {
    const interpolado = (src: string, marca: string) => {
      const i = src.indexOf(marca);
      const bloque = src.slice(src.lastIndexOf('console.log(', i), src.indexOf(');', i));
      return [...bloque.matchAll(/\$\{([^}]*)\}/g)].map(m => m[1]);
    };
    expect(interpolado(dismiss, '[findings/dismiss] descarte de prosa')).toEqual(['lineaDeLosDescartes(guardados)']);
    expect(interpolado(indexText, '[INDEX-TEXT] descartes')).toEqual(['dismissedFindings.length', 'descartes.length', 'lineaDeLosDescartes(guardados)']);
  });

  it('del error de la base se guarda el código, nunca el mensaje', () => {
    const src = readFileSync('lib/analysis/guardar-descartes.ts', 'utf8');
    expect(src).toContain(`return { codigo: error ? (error.code || 'sin_codigo') : null };`);
    expect(src).not.toMatch(/error\.(message|details|hint)/);
  });
});
