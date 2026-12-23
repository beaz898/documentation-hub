import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mensajeDeRefRechazada } from '@/lib/subida/referencia';
import { huellaDelTexto } from './comparaciones-de-parejas';
import { FRASE_DEL_FICHERO_CADUCADO, FRASE_DEL_TEXTO_CAMBIADO } from './frase-de-la-cola';
import { elTextoHaCambiado, esSeguirComparando, filaDeTextoCambiado, mensajeDeLaSubida } from './seguir-comparando';

const TEXTO = 'Primer párrafo\n\nSegundo párrafo';

describe('esSeguirComparando: sólo la marca exacta, y nunca el exhaustivo', () => {
  it.each([
    [{ seguirComparando: true }, true],
    [{ seguirComparando: true, exhaustive: false }, true],
    [{ seguirComparando: true, exhaustive: true }, false],
    [{ seguirComparando: 'true' }, false],
    [{ seguirComparando: 1 }, false],
    [{}, false],
  ])('%j → %s', (p, esperado) => { expect(esSeguirComparando(p)).toBe(esperado); });
});

describe('elTextoHaCambiado: la huella de la petición contra la del texto que llega', () => {
  const con = (o: Partial<Parameters<typeof elTextoHaCambiado>[0]>) =>
    elTextoHaCambiado({ sigue: true, texto: TEXTO, huella: huellaDelTexto(TEXTO), ...o });
  it('el mismo texto: se sigue; también si sólo cambian las marcas de segmentación, que la huella no mira', () => {
    expect(con({})).toBe(false);
    expect(con({ texto: 'Primer párrafo␞Segundo párrafo' })).toBe(false);
  });
  it('un carácter distinto: no', () => { expect(con({ texto: `${TEXTO}.` })).toBe(true); });
  it('sin huella, o con algo que no es la huella: no (falla cerrado)', () => {
    for (const huella of [undefined, null, '', 7, [huellaDelTexto(TEXTO)]]) expect(con({ huella })).toBe(true);
  });
  it('sin texto en la petición (el fichero del chat) no se comprueba, con huella o sin ella', () => {
    for (const texto of [undefined, null, '']) for (const huella of [undefined, 'otra']) expect(con({ texto, huella })).toBe(false);
  });
  it('sin la marca de seguir, nada se rechaza', () => { expect(con({ sigue: false, huella: 'otra' })).toBe(false); });
});

describe('mensajeDeLaSubida', () => {
  const actual = mensajeDeRefRechazada('caducada');
  it('al seguir con la subida caducada, la frase nueva; sin la marca, la de siempre', () => {
    expect(mensajeDeLaSubida({ sigue: true, motivo: 'caducada', mensaje: actual }))
      .toBe('El fichero subido ha caducado. Vuelve a subirlo: lo ya comparado no se pierde.');
    expect(mensajeDeLaSubida({ sigue: false, motivo: 'caducada', mensaje: actual })).toBe(actual);
    expect(actual).not.toBe(FRASE_DEL_FICHERO_CADUCADO);
  });
  it('los demás motivos no cambian al seguir', () => {
    for (const motivo of ['ausente', 'malformada', 'firma', 'ajena'] as const) {
      expect(mensajeDeLaSubida({ sigue: true, motivo, mensaje: mensajeDeRefRechazada(motivo) })).toBe(mensajeDeRefRechazada(motivo));
    }
  });
});

it('la frase del texto cambiado', () => {
  expect(FRASE_DEL_TEXTO_CAMBIADO).toBe('El texto ha cambiado desde el último análisis: al reanalizar, la comparación empieza de nuevo.');
});

it('la fila del rechazo: sin cobro, sin gastar cuota, con el nombre del contrato y sin nombre de fichero', () => {
  expect(filaDeTextoCambiado({ userId: 'u', orgId: 'o', latencyMs: 12 })).toEqual({
    userId: 'u', orgId: 'o', endpoint: '/api/analyze-v2', model: 'ninguno', inputTokens: 0, outputTokens: 0, latencyMs: 12,
    success: false, creditsConsumed: 0, errorMessage: 'cola.seguir_texto_cambiado',
  });
});

describe('la ruta (se lee el código): se decide antes de cobrar', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  const una = (t: string) => { expect(ruta.split(t).length - 1, t).toBe(1); return ruta.indexOf(t); };
  it('la caducidad y la huella van antes del límite diario y del cobro', () => {
    const marca = una('const sigue = esSeguirComparando(body);');
    const caducada = una("mensajeDeLaSubida({ sigue, motivo: origen.motivo, mensaje: origen.mensaje })");
    const huella = una('if (elTextoHaCambiado({ sigue, texto: directText, huella: body.huellaDelAnalizado })) {');
    const limite = una('await checkRateLimit(');
    const cobro = una('await consumeCredits(');
    expect(marca).toBeGreaterThan(-1);
    expect(caducada).toBeGreaterThan(marca);
    expect(huella).toBeGreaterThan(caducada);
    expect(limite).toBeGreaterThan(huella);
    expect(cobro).toBeGreaterThan(limite);
  });
  it('el rechazo cuenta, contesta 409 con la frase y sale', () => {
    const desde = una('if (elTextoHaCambiado(');
    const bloque = ruta.slice(desde, ruta.indexOf('\n    }\n', desde));
    expect(bloque).toContain('await logUsage(supabase, filaDeTextoCambiado({ userId, orgId, latencyMs: Date.now() - startedAt }));');
    expect(bloque).toContain("return NextResponse.json({ error: FRASE_DEL_TEXTO_CAMBIADO, errorType: 'texto_cambiado' }, { status: 409 });");
  });
  it('la huella vuelve en la respuesta, sólo con la cola', () => {
    una('huellaDelAnalizado: analysis.cola ? analysis.huellaDelAnalizado : undefined,');
  });
});
