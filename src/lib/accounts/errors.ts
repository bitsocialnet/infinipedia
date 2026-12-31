import i18next from 'i18next';
import type { Failure } from './messages';

const messages: Partial<Record<Failure, () => string>> = {
  invalid_email: () => i18next.t('account_invalid_email'),
  invalid_password: () => i18next.t('account_invalid_password'),
  invalid_login: () => i18next.t('account_invalid_login'),
  invalid_key: () => i18next.t('account_invalid_key'),
  invalid_code: () => i18next.t('account_invalid_code'),
  mfa_required: () => i18next.t('account_mfa_required'),
  invalid_mfa: () => i18next.t('account_invalid_mfa'),
  antispam_failed: () => i18next.t('account_antispam_failed'),
  email_unverified: () => i18next.t('account_email_unverified'),
  account_disabled: () => i18next.t('account_account_disabled'),
  no_account: () => i18next.t('account_no_account'),
  email_taken: () => i18next.t('account_email_taken'),
  key_taken: () => i18next.t('account_key_taken'),
  rate_limited: () => i18next.t('account_rate_limited'),
  connection_restricted: () => i18next.t('account_connection_restricted'),
  connection_check_unavailable: () => i18next.t('account_connection_check_unavailable'),
  address_limit: () => i18next.t('account_address_limit'),
  invalid_service: () => i18next.t('account_invalid_service'),
  unsupported_antispam: () => i18next.t('account_unsupported_antispam'),
  unlock_failed: () => i18next.t('account_unlock_failed'),
  invalid_node: () => i18next.t('account_invalid_node'),
  profile_unavailable: () => i18next.t('account_profile_unavailable'),
  registered_not_saved: () => i18next.t('account_registered_not_saved'),
  storage_failed: () => i18next.t('account_storage_failed'),
  account_changed: () => i18next.t('account_account_changed'),
  account_busy: () => i18next.t('account_account_busy'),
  key_mismatch: () => i18next.t('account_key_mismatch'),
  logout_offline: () => i18next.t('account_logout_offline'),
};

const format = (seconds: number, style: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(i18next.language, style).format(seconds * 1000);
const dated: Partial<Record<Failure, (retryAt: number) => string>> = {
  // A midnight in UTC, so the local day after the word "after" is never too early.
  address_limit: (retryAt) => i18next.t('account_address_limit_until', { date: format(retryAt, { dateStyle: 'medium' }) }),
  profile_daily_limit: (retryAt) => i18next.t('account_profile_daily_limit', { date: format(retryAt, { dateStyle: 'medium', timeStyle: 'short' }) }),
};

/** `retryAt` is when to try again, in Unix seconds, if the service said so. */
export const accountError = (code: Failure, retryAt?: number) => (retryAt ? dated[code]?.(retryAt) : undefined) ?? messages[code]?.() ?? i18next.t('account_network');
