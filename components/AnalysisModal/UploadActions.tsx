'use client';

import { useTranslations } from 'next-intl';
import { sufijoDeCoste } from '@/lib/coste-visible';
import BotonDeSeguir from '../BotonDeSeguir';

interface UploadActionsProps {
  isExhaustive: boolean;
  onCancel: () => void;
  onImprove: () => void;
  onConfirm: () => void;
  onExhaustive?: () => void;
  /** 4c-2: sólo llega si la tanda siguiente no estaría vacía. */
  onSeguir?: () => void;
  /** 4c-2: cuántos quedan sin comparar, junto a «Añadir al corpus», que sigue disponible. */
  textoPendiente?: string | null;
}

export default function UploadActions({
  isExhaustive,
  onCancel,
  onImprove,
  onConfirm,
  onExhaustive,
  onSeguir,
  textoPendiente,
}: UploadActionsProps) {
  const t = useTranslations('analysis');

  return (
    <>
      {onSeguir && <BotonDeSeguir onClick={onSeguir} />}

      {/* Exhaustive analysis button */}
      {!isExhaustive && onExhaustive && (
        <button
          onClick={onExhaustive}
          style={{
            width: '100%', padding: '8px 12px', borderRadius: 8,
            border: '0.5px dashed var(--border)', background: 'transparent',
            color: 'var(--text-secondary)', fontSize: 11, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            marginTop: 12, transition: 'border-color 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--brand)'; e.currentTarget.style.color = 'var(--brand)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          {/* ⚠️ B.180 — el precio en el BOTÓN y derivado. Antes vivía escrito
              a mano en `exhaustiveDesc`, el texto de al lado: la información
              estaba a un campo de distancia y el botón cobraba mudo. */}
          {`${t('exhaustiveButton')} · ${sufijoDeCoste('/api/analyze-v2:exhaustive')}`}
        </button>
      )}

      {/* Action buttons */}
      {textoPendiente && (
        <p style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'right', margin: '14px 0 0' }}>{textoPendiente}</p>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: textoPendiente ? 6 : 20 }}>
        <button
          onClick={onCancel}
          style={{
            flex: 1, padding: '10px 12px', borderRadius: 10,
            border: '0.5px solid var(--border)', background: 'var(--bg-secondary)',
            color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500,
            cursor: 'pointer', transition: 'background 0.15s',
          }}
        >
          {t('discard')}
        </button>
        <button
          onClick={onImprove}
          style={{
            flex: 1.3, padding: '10px 12px', borderRadius: 10,
            border: '0.5px solid var(--brand)', background: 'var(--brand-light)',
            color: 'var(--brand)', fontSize: 12, fontWeight: 600,
            cursor: 'pointer', transition: 'opacity 0.15s',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2l2.4 7.4H22l-6.2 4.5L18.2 22 12 17.3 5.8 22l2.4-8.1L2 9.4h7.6L12 2z" />
          </svg>
          {t('improveWithAI')}
        </button>
        <button
          onClick={onConfirm}
          style={{
            flex: 1, padding: '10px 12px', borderRadius: 10,
            border: 'none', background: 'var(--brand)', color: '#fff',
            fontSize: 12, fontWeight: 500, cursor: 'pointer',
            transition: 'opacity 0.15s',
          }}
        >
          {t('addToCorpus')}
        </button>
      </div>
    </>
  );
}
