import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { generateContentHash } from '@/lib/analysis/hash-check';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { textoDelDocumento } from '@/lib/documents/lectura-dual';
import { decidirVersion, type HuellasDelDocumento } from './version-nueva';

/** Arquitecto, 29/12/2026, 16:14: «versión nueva» la decide el texto. */
const NUEVA = { especie: 'nueva' };
const ESPERA = { especie: 'la_que_espera' };
const ACTIVA = { especie: 'sin_cambios', igualA: 'activa', retira: false };
const DESCARTADA = { especie: 'sin_cambios', igualA: 'descartada', retira: false };
const ACTIVA_Y_RETIRA = { ...ACTIVA, retira: true };
const DESCARTADA_Y_RETIRA = { ...DESCARTADA, retira: true };

describe('decidirVersion: todas las combinaciones (Drive trae «d»)', () => {
  it.each<[string | null, string | null, string | null, object]>([
    // activa, descartada, en espera
    ['a', null, null, NUEVA], ['a', 'x', null, NUEVA], ['a', 'd', null, DESCARTADA],
    ['d', null, null, ACTIVA], ['d', 'x', null, ACTIVA], ['d', 'd', null, ACTIVA],
    [null, null, null, NUEVA], [null, 'x', null, NUEVA], [null, 'd', null, DESCARTADA],
    ['a', null, 'd', ESPERA], ['a', 'x', 'd', ESPERA], ['a', 'd', 'd', ESPERA],
    ['d', null, 'd', ESPERA], ['d', 'x', 'd', ESPERA], ['d', 'd', 'd', ESPERA],
    [null, null, 'd', ESPERA], [null, 'x', 'd', ESPERA], [null, 'd', 'd', ESPERA],
    ['a', null, 'e', NUEVA], ['a', 'x', 'e', NUEVA], ['a', 'd', 'e', DESCARTADA_Y_RETIRA],
    ['d', null, 'e', ACTIVA_Y_RETIRA], ['d', 'x', 'e', ACTIVA_Y_RETIRA], ['d', 'd', 'e', ACTIVA_Y_RETIRA],
    [null, null, 'e', NUEVA], [null, 'x', 'e', NUEVA], [null, 'd', 'e', DESCARTADA_Y_RETIRA],
    // Un reindexado a medias: en espera, el mismo texto que la activa. No se retira.
    ['a', null, 'a', NUEVA], ['a', 'd', 'a', DESCARTADA],
  ])('activa %s · descartada %s · en espera %s', (activa, descartada, enEspera, esperado) => {
    expect(decidirVersion('d', { activa, descartada, enEspera })).toEqual(esperado);
  });
  it('una huella que falta no se parece a ninguna, tampoco a otra vacía', () => {
    for (const v of [null, undefined]) expect(decidirVersion('d', { activa: v, descartada: v, enEspera: v })).toEqual(NUEVA);
  });
});

const huella = (texto: string) => generateContentHash(stripSegmentationMarkers(texto));

describe('los geranios del 29/12: la historia entera', () => {
  const NEGRA = 'La bolsa de los geranios es negra. '.repeat(3);
  const SEIS = `${NEGRA}Se riegan con seis litros.`;
  it('se descarta «seis litros» con la fecha vieja, y Drive la vuelve a dar con la buena: no renace', () => {
    const tras: HuellasDelDocumento = { activa: huella(NEGRA), descartada: huella(SEIS), enEspera: null };
    expect(decidirVersion(huella(SEIS), tras)).toEqual(DESCARTADA);
    expect(decidirVersion(huella(NEGRA), tras)).toEqual(ACTIVA);
    expect(decidirVersion(huella(SEIS.replace('seis', 'siete')), tras)).toEqual(NUEVA);
  });
  it('al activar otra versión se olvida lo descartado: aquel texto vuelve a entrar', () => {
    const otra = SEIS.replace('seis', 'siete');
    expect(decidirVersion(huella(SEIS), { activa: huella(otra), descartada: null, enEspera: null })).toEqual(NUEVA);
  });
});

/**
 * LA DIRECCIÓN PELIGROSA, con ficheros de verdad y por el camino de la sincronización: el documento guardado tiene la
 * huella de su texto, y a lo que trae Drive se le cambia UN carácter.
 */
describe('un solo carácter que la huella distingue es una versión nueva', () => {
  const FICHEROS = ['OPE-10_tarifario-tratamientos-2026.xlsx', 'NOR-10_protocolo-esterilizacion-instrumental.docx'];
  const textos = new Map<string, string>();
  const segmentos = new Map<string, Awaited<ReturnType<typeof extractSegments>>>();
  beforeAll(async () => {
    for (const f of FICHEROS) {
      const s = await extractSegments(readFileSync(`corpus-pruebas/${f}`), f);
      segmentos.set(f, s);
      textos.set(f, joinSegments(s));
    }
  }, 60_000);

  const cambiaUno = (t: string, busca: RegExp, por: (c: string) => string, ultimo = false) => {
    const sitios = [...t.matchAll(new RegExp(busca, 'g'))];
    expect(sitios.length).toBeGreaterThan(0);
    const i = (ultimo ? sitios[sitios.length - 1] : sitios[Math.floor(sitios.length / 2)]).index;
    return t.slice(0, i) + por(t[i]) + t.slice(i + 1);
  };
  const otraCifra = (c: string) => String((Number(c) + 1) % 10);

  it.each(FICHEROS)('%s', f => {
    const t = textos.get(f)!;
    for (const papel of ['activa', 'descartada'] as const) {
      const h: HuellasDelDocumento = { activa: 'otra', descartada: 'otra', enEspera: null, [papel]: huella(t) };
      const igual = { especie: 'sin_cambios', igualA: papel, retira: false };
      expect(decidirVersion(huella(t), h)).toEqual(igual);
      const cambian = [
        cambiaUno(t, /\d/, otraCifra), cambiaUno(t, /\d/, otraCifra, true),
        cambiaUno(t, /[,.]/, c => (c === ',' ? '.' : ',')), cambiaUno(t, /[áéíóú]/, c => c.normalize('NFD')[0]),
        cambiaUno(t, /a/, () => 'o'), cambiaUno(t, /(?<=\S) (?=\S)/, () => ''), `${t}.`, t.trimEnd().slice(0, -1),
      ];
      for (const otro of cambian) expect(decidirVersion(huella(otro), h)).toEqual(NUEVA);
      // EL LÍMITE CONOCIDO: esto no cuenta como cambio.
      for (const forma of [t.toUpperCase().toLowerCase(), cambiaUno(t, /a/, () => 'A'), cambiaUno(t, / /, () => '   '), `${t}\n\n`]) {
        expect(decidirVersion(huella(forma), h)).toEqual(igual);
      }
    }
  });

  it.each(FICHEROS)('reindexado y sin fecha sellada, Drive trae el mismo texto y no es nueva: %s', f => {
    // `reparar.ts` calcula la huella de `textoDelDocumento`, con segmentos guardados o, en los antiguos, sólo con el texto.
    const deDrive = huella(textos.get(f)!);
    const full_text = stripSegmentationMarkers(textos.get(f)!);
    for (const segments of [segmentos.get(f)!, null]) {
      const activa = generateContentHash(stripSegmentationMarkers(textoDelDocumento({ full_text, segments })));
      expect(decidirVersion(deDrive, { activa, descartada: null, enEspera: null })).toEqual(ACTIVA);
    }
  });
});

const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
/** La posición de un texto que tiene que estar una sola vez. */
const en = (codigo: string) => (t: string) => { expect(codigo.split(t).length - 1, t).toBe(1); return codigo.indexOf(t); };

describe('el cableado de la sincronización (se lee el código)', () => {
  const ruta = leer('app/api/drive/sync/route.ts');
  const una = en(ruta);
  it('lee las huellas y decide antes de trocear y de pagar nada', () => {
    una("chunk_count, analysis_status, active_generation, content_hash, discarded_content_hash')");
    const huellaDeDrive = una('const contentHash = generateContentHash(stripSegmentationMarkers(text));');
    const decide = una(`const version = isVersioning && existing
          ? decidirVersion(contentHash, {
              activa: existing.content_hash, descartada: existing.discarded_content_hash, enEspera: stagedRow?.content_hash,
            })
          : null;`);
    const sin = una("if (version?.especie === 'sin_cambios') {");
    expect(decide).toBeGreaterThan(huellaDeDrive);
    expect(sin).toBeGreaterThan(decide);
    expect(sin).toBeLessThan(una('const chunks = chunkSegments('));
    una("if (stagedRow && version?.especie === 'la_que_espera') {");
  });
  it('sin cambios: sólo escribe la fecha, cuenta como sin cambios y pasa al siguiente; la línea sólo lleva ids', () => {
    const desde = una("if (version?.especie === 'sin_cambios') {");
    const rama = ruta.slice(desde, una('const chunks = chunkSegments('));
    expect(rama).toContain(".from('documents')\n            .update({ source_modified_at: file.modifiedTime })\n            .eq('id', documentId)\n            .eq('org_id', orgId);");
    expect(rama).toContain('skippedCount++;');
    expect(rama).toContain('codigo=TEXTO_SIN_CAMBIOS | org=${orgId} | doc=${documentId} | igual_a=${version.igualA}`');
    expect(rama).not.toContain('file.name');
    expect(rama.trimEnd().endsWith('continue;\n        }')).toBe(true);
  });
  it('OneDrive pasa por la misma regla: un solo bucle, con el proveedor que toque', () => {
    una('const provider = getProvider(connection.provider || \'google_drive\');\n\n    // Refresh token if needed');
    una('for (const file of allFiles) {');
    una('decidirVersion(contentHash');
  });
});
