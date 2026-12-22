import { signFork, type ForkEdit } from './fork.ts';
import { addEdit, type Change, type Passage } from './passage.ts';
import { signIssue, type IssueDraft } from './issue.ts';

export type SigningJob =
  | { kind: 'proposal'; edit: ForkEdit }
  | { kind: 'passage'; passage: Passage; change: Change }
  | { kind: 'issue'; draft: IssueDraft; prior?: string };

export function signJob(job: SigningJob, key: CryptoKeyPair) {
  if (job.kind === 'issue') return signIssue(job.draft, job.prior, key);
  return job.kind === 'proposal' ? signFork(job.edit, key) : addEdit(job.passage, job.change, key);
}
