import { useTranslation } from 'react-i18next';
import type { AiUse } from '../lib/passage';

// The writer signs this statement about their own work. It is a promise, not a measurement, and the text says whose it is.
export function AiNote({ ai }: { ai?: AiUse }) {
  const { t } = useTranslation();
  if (!ai) return null;
  return <p className={'ai-note ai-' + ai}>{ai === 'none' ? t('ai_none') : ai === 'checked' ? t('ai_checked') : t('ai_unchecked')}</p>;
}
