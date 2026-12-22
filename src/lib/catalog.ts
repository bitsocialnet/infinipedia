import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { groups, type Group, type GroupId } from '../data/groups';
import { useIssues } from './issue-store';
import type { Version } from './article';

export function useCatalog() {
  const { entries } = useIssues();
  const { t } = useTranslation();
  return useMemo(() => {
    const all: Record<GroupId, Group> = { ...groups };
    for (const group of Object.values(groups)) {
      all[group.id] = {
        ...group,
        name: group.id === 'baseline' ? t('wikipedia_baseline') : group.name,
        description: t(`description_${group.id}`, { defaultValue: group.description }),
      };
    }
    for (const { issue } of entries) {
      all[issue.id] = {
        id: issue.id,
        name: issue.index.name,
        description: issue.index.principles,
        writer: 'publisher',
        pigment: publisherPigment,
      };
    }
    return all;
  }, [entries, t]);
}

const publisherPigment = '#88462e';
export function pigment(id: GroupId) {
  return groups[id]?.pigment ?? publisherPigment;
}

export function namesOf(names: string[]) {
  return names.length < 2 ? names[0] : new Intl.ListFormat(document.documentElement.lang).format(names);
}

export function versionLabel(version: Version, names: (group: GroupId) => string) {
  return namesOf(version.groups.map(names));
}
