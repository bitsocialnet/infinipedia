import type { AccountService, ForgeAccountErrorCode } from '@bitsocial/account-client';
import type { Account } from './vault';
import type { Host, ProfileAction } from './profile';

type Password = { email: string; password: string; mfaCode?: string };
export type Request =
  | { type: 'discover'; host: string }
  | { type: 'create-local'; name: string }
  | { type: 'import'; key: string }
  | { type: 'export' }
  | { type: 'backup-saved' }
  | { type: 'logout' }
  | { type: 'profile'; action: ProfileAction; own?: Host | null }
  | { type: 'verify'; password: string; code: string }
  | (Password & { type: 'login' | 'signup' | 'credentials'; service: AccountService; name?: string; turnstileToken?: string });

export type Failure =
  | ForgeAccountErrorCode
  | 'profile_unavailable'
  | 'invalid_node'
  | 'storage_failed'
  | 'registered_not_saved'
  | 'account_changed'
  | 'key_mismatch'
  | 'account_busy'
  | 'logout_offline';
export type Reply = { account?: Account; backup?: string; service?: AccountService; error?: Failure };
export type Job = { request: Request; expected?: string };
