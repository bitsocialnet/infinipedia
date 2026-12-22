import { useMemo } from 'react';
import { groups, type Group, type GroupId } from '../data/groups';
import { useIssues } from './issue-store';

export function useCatalog() {
  const { entries } = useIssues();
  return useMemo(() => {
    const all: Record<GroupId, Group> = { ...groups };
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
  }, [entries]);
}

const publisherPigment = '#88462e';
export function pigment(id: GroupId) {
  return groups[id]?.pigment ?? publisherPigment;
}
