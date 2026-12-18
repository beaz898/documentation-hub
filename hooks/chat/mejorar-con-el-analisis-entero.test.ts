import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { problemsFromAnalysis, type RawAnalysis } from '@/components/improvement/problems';

/**
 * «MEJORAR CON IA» CON EL ANÁLISIS ENTERO (arquitecto, 18/12/2026, 10:15, punto 5). Desde la subida del chat, el modal
 * recibía el rápido sin contradicciones (`discrepancies: []`, desde el 04/05/2026), mientras que la bandeja y el
 * «Reanalizar» rápido del propio modal sí las enseñan. Ahora va entero. Se lee el código (el hook no se monta aquí) y se
 * comprueba que el modal convierte en problemas las contradicciones de un rápido.
 */
describe('mejorar con IA desde la subida', () => {
  const src = readFileSync('hooks/chat/useDocuments.ts', 'utf8').replace(/\r\n/g, '\n');

  it('el modal recibe el análisis tal cual, sin quitar las contradicciones del rápido', () => {
    expect(src).not.toContain('discrepancies: []');
    expect(src).not.toContain('analysisForImprovement');
    expect(src).toContain('        fileName, storagePath, ref, initialText: data.text,\n        analysis, documentSources,');
  });

  it('el modal convierte las contradicciones de un rápido en problemas (y deja fuera las «posibles», como siempre)', () => {
    const rapido = {
      analysisMode: 'quick',
      overlaps: [],
      discrepancies: [
        { topic: 'Plazo', newDocSays: 'diez días', existingDocSays: 'quince días', existingDocument: 'B.docx', existingDocumentId: 'b', confidence: 'alta' },
        { topic: 'Otro', newDocSays: 'x', existingDocSays: 'y', existingDocument: 'C.docx', existingDocumentId: 'c', confidence: 'posible' },
      ],
    } as unknown as RawAnalysis;
    const p = problemsFromAnalysis(rapido, 'El plazo es de diez días.');
    expect(p.filter(x => x.type === 'contradiccion').map(x => x.relatedDoc)).toEqual(['B.docx']);
  });
});
