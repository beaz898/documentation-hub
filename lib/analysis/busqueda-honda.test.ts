import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  INTERRUPTOR_DE_LA_BUSQUEDA_HONDA, decidirLaBusqueda, filtroDeLaConsulta, laBusquedaDeLaConsulta,
} from './busqueda-honda';

const CORPUS = { analysisStatus: { $eq: 'analizado' } };

describe('decidirLaBusqueda: el interruptor es su valor', () => {
  it('«50» y «100» encienden con ese número', () => {
    expect(decidirLaBusqueda({ exhaustivo: false, valor: '50', apagada: 25 })).toEqual({ honda: true, topK: 50 });
    expect(decidirLaBusqueda({ exhaustivo: false, valor: '100', apagada: 25 })).toEqual({ honda: true, topK: 100 });
  });
  it('sin variable, o con cualquier otro valor, apagada y el topK de siempre', () => {
    for (const valor of [undefined, '', '1', '25', '75', '200', ' 50', '50 ', '050', 'cincuenta', 'true']) {
      expect(decidirLaBusqueda({ exhaustivo: false, valor, apagada: 25 })).toEqual({ honda: false, topK: 25 });
    }
  });
  it('el topK apagado se recibe, no se copia', () => {
    expect(decidirLaBusqueda({ exhaustivo: false, valor: undefined, apagada: 7 })).toEqual({ honda: false, topK: 7 });
  });
  it('el exhaustivo no la lee nunca', () => {
    expect(decidirLaBusqueda({ exhaustivo: true, valor: '50', apagada: 25 })).toEqual({ honda: false, topK: 25 });
    expect(decidirLaBusqueda({ exhaustivo: true, valor: '100', apagada: 25 })).toEqual({ honda: false, topK: 25 });
  });
});

describe('laBusquedaDeLaConsulta: lee la variable', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  it('con «100» en la variable, honda con 100 y sin aviso', () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_BUSQUEDA_HONDA, '100');
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(laBusquedaDeLaConsulta(false, 25)).toEqual({ honda: true, topK: 100 });
    expect(aviso).not.toHaveBeenCalled();
  });
  it('con un valor que no enciende, apagada y avisa', () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_BUSQUEDA_HONDA, '1');
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(laBusquedaDeLaConsulta(false, 25)).toEqual({ honda: false, topK: 25 });
    expect(aviso).toHaveBeenCalledTimes(1);
  });
  it('en el exhaustivo no avisa aunque la variable esté', () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_BUSQUEDA_HONDA, '50');
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(laBusquedaDeLaConsulta(true, 25)).toEqual({ honda: false, topK: 25 });
    expect(aviso).not.toHaveBeenCalled();
  });
});

describe('filtroDeLaConsulta: el propio fuera, en la consulta', () => {
  const honda = { honda: true, topK: 50 } as const;
  it('honda y con excluido: el corpus Y no es el propio', () => {
    expect(filtroDeLaConsulta({ busqueda: honda, filtroDeCorpus: CORPUS, excluido: 'doc-1' }))
      .toEqual({ $and: [CORPUS, { documentId: { $ne: 'doc-1' } }] });
  });
  it('apagada: el filtro de corpus tal cual, el mismo objeto', () => {
    const f = filtroDeLaConsulta({ busqueda: { honda: false, topK: 25 }, filtroDeCorpus: CORPUS, excluido: 'doc-1' });
    expect(f).toBe(CORPUS);
  });
  it('honda sin excluido (la subida del chat): el filtro tal cual', () => {
    expect(filtroDeLaConsulta({ busqueda: honda, filtroDeCorpus: CORPUS, excluido: undefined })).toBe(CORPUS);
    expect(filtroDeLaConsulta({ busqueda: honda, filtroDeCorpus: CORPUS, excluido: '' })).toBe(CORPUS);
  });
  it('con el filtro ampliado de la tanda, lo envuelve entero', () => {
    const tanda = { $or: [CORPUS, { documentId: { $in: ['p-1'] } }] };
    expect(filtroDeLaConsulta({ busqueda: honda, filtroDeCorpus: tanda, excluido: 'doc-1' }))
      .toEqual({ $and: [tanda, { documentId: { $ne: 'doc-1' } }] });
  });
});
