import { addEdit, type Change, type Passage } from './passage.ts';
import { signIssue, type IssueDraft } from './issue.ts';

export type SigningJob = { kind: 'passage'; passage: Passage; change: Change } | { kind: 'issue'; draft: IssueDraft; prior?: string };

export function signJob(job: SigningJob, key: CryptoKeyPair) {
  return job.kind === 'issue' ? signIssue(job.draft, job.prior, key) : addEdit(job.passage, job.change, key);
}
