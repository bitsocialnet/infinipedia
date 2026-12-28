import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { groups, isSavedId, sideIds, type Group, type GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { communityId, useCommunities } from './community/store';
import { useGuideLabels } from './guide-labels';
import { useIssues } from './issue-store';
import type { Version } from './article';

export function useCatalog() {
  const { entries } = useIssues();
  const { saved } = useCommunities();
  const { t } = useTranslation();
  return useMemo(() => {
    const all: Record<GroupId, Group> = { ...groups };
    for (const group of Object.values(groups)) {
      all[group.id] = {
        ...group,
        name: group.id === 'guides' ? t('both_sides') : group.name,
        description: t(`description_${group.id}`, { defaultValue: group.description }),
      };
    }
    for (const { issue } of entries) {
      all[issue.id] = {
        id: issue.id,
        name: issue.index.name,
        description: issue.index.principles,
        writer: 'publisher',
      };
    }
    for (const { group } of saved) {
      const id = communityId(group.address);
      all[id] = { id, name: group.title, description: group.description, writer: 'community' };
    }
    return all;
  }, [entries, saved, t]);
}

export function namesOf(names: string[]) {
  return names.length < 2 ? names[0] : new Intl.ListFormat(document.documentElement.lang).format(names);
}

// What a point of view is called on one article, and who wrote it. The two sides of a question are named after their answers.
export function useViewNames(title: string) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const { sideLabel } = useGuideLabels();
  const guide = guideForTitle(title);
  const nameOf = (id: GroupId) => {
    const side = sideIds.indexOf(id as (typeof sideIds)[number]);
    if (side >= 0 && guide) return sideLabel(guide, side);
    return id === 'planetary' ? t('a_planet') : (catalog[id]?.name ?? '');
  };
  // A saved copy of something a community already publishes needs no second name.
  const shared = ({ groups: ids }: Version) => ids.filter((id) => !isSavedId(id));
  const lastEdit = ({ selections }: Version) => selections![0].passage.edits.at(-1)!;
  const sharedGroup = (version: Version) => catalog[shared(version)[0]];
  return {
    writer: (version: Version) => (sharedGroup(version)?.writer === 'guide' ? 'Infinipedia' : (sharedGroup(version)?.name ?? lastEdit(version).author)),
    viewName: (version: Version) => (shared(version).length ? namesOf(shared(version).map(nameOf)) : lastEdit(version).author),
    writtenBy: (version: Version) => {
      const group = sharedGroup(version);
      if (!group) return lastEdit(version).reason;
      if (group.writer === 'import') return t('written_by_wikipedia');
      if (group.writer === 'guide') return t('written_by_infinipedia');
      if (group.writer === 'edition') return t('written_by_edition', { name: group.name });
      return group.writer === 'community' ? t('written_by_community') : t('written_by_publisher');
    },
  };
}
