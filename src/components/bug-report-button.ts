import '../lib/bug-report-log';
import i18next from 'i18next';
let loading = false;
export async function openBugReport() {
  if (loading) return;
  loading = true;
  try {
    const { openDialog } = await import('./bug-report-modal');
    openDialog();
  } catch {
    window.alert(i18next.t('report_bug_load_error'));
  } finally {
    loading = false;
  }
}
