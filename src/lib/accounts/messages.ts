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
  | 'profile_daily_limit'
  | 'invalid_node'
  | 'storage_failed'
  | 'registered_not_saved'
  | 'account_changed'
  | 'key_mismatch'
  | 'account_busy'
  | 'logout_offline';
/** Whether these seconds make a date. A service can send any number, and formatting one that is too high throws. */
export const isTimestamp = (seconds: unknown): seconds is number => typeof seconds === 'number' && seconds > 0 && !Number.isNaN(new Date(seconds * 1000).getTime());
/** `retryAt` comes with some refusals: when to try again, in Unix seconds. */
export type Reply = { account?: Account; backup?: string; service?: AccountService; error?: Failure; retryAt?: number };
export type Job = { request: Request; expected?: string };
