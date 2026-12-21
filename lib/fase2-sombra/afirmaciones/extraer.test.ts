import { describe, it, expect } from 'vitest';
import {
  CARACTERES_POR_PARTE, ENUNCIADO_DE_EXTRAER, HUELLA_DE_EXTRAER, LARGO_MAXIMO_DE_UNA_AFIRMACION, leerRespuestaDeExtraer,
  partesDelDocumento, promptDeExtraer, tituloDelNombre, trozosSinAfirmaciones,
} from './extraer';

const trozo = (chunkIndex: number, largo: number) => ({ chunkIndex, text: 'x'.repeat(largo) });

describe('las partes de un documento', () => {
  it('trozos consecutivos por orden de trozo, sin pasar del tope; cada trozo, una vez', () => {
    const partes = partesDelDocumento('d', 'D', [trozo(2, 3000), trozo(0, 3000), trozo(1, 3000), trozo(3, 2000)], 8000);
    expect(partes.map(p => p.trozos.map(t => t.chunkIndex))).toEqual([[0, 1], [2, 3]]);
    expect(partes.map(p => p.caracteres)).toEqual([6000, 5000]);
  });
  it('justo en el tope cabe; un carácter más, a la parte siguiente', () => {
    expect(partesDelDocumento('d', 'D', [trozo(0, 4000), trozo(1, 4000)], 8000)).toHaveLength(1);
    expect(partesDelDocumento('d', 'D', [trozo(0, 4000), trozo(1, 4001)], 8000)).toHaveLength(2);
  });
  it('un trozo más largo que el tope va solo en su parte', () => {
    const partes = partesDelDocumento('d', 'D', [trozo(0, 100), trozo(1, 9000), trozo(2, 100)], 8000);
    expect(partes.map(p => p.trozos.map(t => t.chunkIndex))).toEqual([[0], [1], [2]]);
  });
  it('el tope de siempre es 8.000', () => {
    expect(CARACTERES_POR_PARTE).toBe(8000);
    expect(partesDelDocumento('d', 'D', [trozo(0, 4000), trozo(1, 4001)])).toHaveLength(2);
  });
  it('el título es el nombre sin la extensión', () => {
    expect(tituloDelNombre('NOR-10_protocolo-esterilizacion-instrumental.docx')).toBe('NOR-10_protocolo-esterilizacion-instrumental');
    expect(tituloDelNombre('FIN-01_pago.md')).toBe('FIN-01_pago');
  });
});

describe('el prompt de extraer', () => {
  it('el enunciado, el título y cada trozo con su número', () => {
    const [p] = partesDelDocumento('d', 'FIN-01_pago', [{ chunkIndex: 4, text: 'UNO' }, { chunkIndex: 5, text: 'DOS' }]);
    expect(promptDeExtraer(p)).toBe(`${ENUNCIADO_DE_EXTRAER}\n\nDocumento: «FIN-01_pago»\n\n=== TROZO 4 ===\nUNO\n\n=== TROZO 5 ===\nDOS`);
  });
  it('la huella es la de este enunciado', () => {
    expect(HUELLA_DE_EXTRAER).toMatch(/^[0-9a-f]{16}$/);
    expect(HUELLA_DE_EXTRAER).toBe('f873f924d42f8cd4');
  });
});

describe('la respuesta de extraer', () => {
  const [parte] = partesDelDocumento('d', 'D', [{ chunkIndex: 3, text: 'a' }, { chunkIndex: 4, text: 'b' }]);
  it('cada afirmación con su trozo, los espacios juntados; lo que no vale se cuenta por su motivo', () => {
    const r = leerRespuestaDeExtraer('```json\n' + JSON.stringify({ afirmaciones: [
      { trozo: 3, texto: '  Los albaranes   se guardan\ndos años. ', asunto: ' conservación  de los albaranes ' },
      { trozo: 4, texto: 'El control es semanal.', asunto: '   ' },
      { trozo: 9, texto: 'De otro trozo.' },
      { trozo: '3', texto: 'Trozo en texto.' },
      { trozo: 4, texto: '   ' },
      { trozo: 4 },
      { trozo: 4, texto: 'y'.repeat(LARGO_MAXIMO_DE_UNA_AFIRMACION + 1) },
      { trozo: 4, texto: 'y'.repeat(LARGO_MAXIMO_DE_UNA_AFIRMACION), asunto: 7 },
      { trozo: 3, texto: 'el control es SEMANAL.', asunto: 'otro' },
    ] }) + '\n```', parte);
    expect(r).toEqual({
      ok: true,
      afirmaciones: [
        { documentId: 'd', trozo: 3, texto: 'Los albaranes se guardan dos años.', asunto: 'conservación de los albaranes' },
        { documentId: 'd', trozo: 4, texto: 'El control es semanal.', asunto: 'El control es semanal.' },
        { documentId: 'd', trozo: 4, texto: 'y'.repeat(LARGO_MAXIMO_DE_UNA_AFIRMACION), asunto: 'y'.repeat(LARGO_MAXIMO_DE_UNA_AFIRMACION) },
      ],
      invalidas: { trozo_fuera_de_la_parte: 2, sin_texto: 2, demasiado_larga: 1, repetida: 1 },
      // Sin asunto: el vacío y el que no es texto; las inválidas no cuentan.
      sinAsunto: 2,
    });
  });
  it('los trozos de las partes leídas que se quedan sin afirmaciones, por documento', () => {
    const partes = [
      ...partesDelDocumento('d', 'D', [{ chunkIndex: 0, text: 'a' }, { chunkIndex: 1, text: 'b' }, { chunkIndex: 2, text: 'c' }]),
      ...partesDelDocumento('e', 'E', [{ chunkIndex: 5, text: 'a' }]),
      ...partesDelDocumento('f', 'F', [{ chunkIndex: 0, text: 'a' }]),
    ];
    const a = (documentId: string, trozo: number) => ({ documentId, trozo, texto: 't', asunto: 't' });
    expect(trozosSinAfirmaciones(partes, [a('d', 1), a('f', 0), a('e', 0)])).toEqual({ d: [0, 2], e: [5] });
  });
  it('sin JSON, o sin la lista, no se lee', () => {
    expect(leerRespuestaDeExtraer('no sé', parte)).toEqual({ ok: false, motivo: 'no_es_json' });
    expect(leerRespuestaDeExtraer('{"otra":[]}', parte)).toEqual({ ok: false, motivo: 'sin_lista_de_afirmaciones' });
  });
});
