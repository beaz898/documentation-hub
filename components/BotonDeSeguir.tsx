'use client';

import { useTranslations } from 'next-intl';
import { sufijoDeCoste } from '@/lib/coste-visible';

/** «SEGUIR COMPARANDO» (4c-2, 23/12/2026): el mismo botón en las dos ventanas del chat. Quien lo pinta ya preguntó si se ofrece. */
export default function BotonDeSeguir({ onClick, disabled = false, enCurso = false }: {
  onClick: () => void;
  disabled?: boolean;
  enCurso?: boolean;
}) {
  const t = useTranslations('analysis');
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '100%', padding: '8px 12px', borderRadius: 8, marginTop: 8,
        border: '0.5px solid var(--brand)', background: 'var(--brand-light)', color: 'var(--brand)',
        fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)',
        cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1,
      }}
    >
      {enCurso ? t('keepComparingRunning') : `${t('keepComparing')} · ${sufijoDeCoste('/api/analyze-v2')}`}
    </button>
  );
}
