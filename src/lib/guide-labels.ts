import { useTranslation } from 'react-i18next';
import type { Guide } from '../data/guides';

// Localize discovery while keeping the article and edition data unchanged.
// Topics in shared URLs and guide IDs stay the same in every language.
export function useGuideLabels() {
  const { t } = useTranslation();
  return {
    questionLabel: (guide: Guide) => t(`question_${guide.slug}`, { defaultValue: guide.question }),
    sideLabel: (guide: Guide, index: number) => t(`reading_${guide.slug}_${index}`, { defaultValue: guide.sides[index].label }),
    topicLabel: (topic: string) => t(`topic_${topic}`, { defaultValue: topic }),
  };
}
