import { signFork, type ForkEdit } from './fork.ts';
import { addEdit, type Change, type Passage } from './passage.ts';

export type SigningJob = { kind: 'proposal'; edit: ForkEdit } | { kind: 'passage'; passage: Passage; change: Change };

export function signJob(job: SigningJob, key: CryptoKeyPair) {
  return job.kind === 'proposal' ? signFork(job.edit, key) : addEdit(job.passage, job.change, key);
}
