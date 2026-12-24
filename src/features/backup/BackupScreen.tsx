import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  LogOut,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { GymState } from '../gym/types';
import type { HabitsState } from '../habits/types';
import type { BooksState } from '../books/types';
import type { CalendarState } from '../calendar/types';
import { isEmbeddedWebView, PUBLISHED_WEB_APP_URL, type User } from '../../services/firebase';
import type { ActivityMetric } from '../../services/activityImport';
import { CloudBackupService, type CloudBackupPayload } from '../../services/cloudBackupService';
import { aiBridge } from '../../services/aiBridge';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { ActivitySyncPanel } from './ActivitySyncPanel';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface BackupScreenProps {
  gym: GymState;
  habits: HabitsState;
  books: BooksState;
  calendar: CalendarState;
  activityMetrics: ActivityMetric[];
  user: User | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onImportActivityMetrics: (incoming: ActivityMetric[]) => void;
  onImportBackup: (payload: CloudBackupPayload) => void;
  onResetSampleData: () => void;
}

export function BackupScreen({
  gym,
  habits,
  books,
  calendar,
  activityMetrics,
  user,
  syncStatus,
  lastSyncedAt,
  isSigningIn,
  authError,
  onSignIn,
  onSignOut,
  onSyncNow,
  onImportActivityMetrics,
  onImportBackup,
  onResetSampleData,
}: BackupScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    CloudBackupService.getLastBackupAt()
  );
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const bridgeJson = useMemo(
    () => aiBridge.serialize(gym, habits, books, calendar),
    [gym, habits, books, calendar]
  );

  const handleExport = () => {
    const ts = CloudBackupService.downloadBackup(gym, habits, books, calendar);
    setLastBackupAt(ts);
    setStatusMessage({ type: 'ok', text: 'Full backup JSON downloaded to your device.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = CloudBackupService.validateAndParse(text);
      onImportBackup(payload);
      setStatusMessage({
        type: 'ok',
        text: `Restored ${payload.gym.workoutDays.length} splits, ${payload.gym.history.length} sessions, and ${payload.books?.books.length ?? 0} books.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to restore backup file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyBridge = async () => {
    try {
      await navigator.clipboard.writeText(bridgeJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMessage({ type: 'err', text: 'Could not access clipboard.' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#44352E]">
          Sync &amp; Backups
        </h1>
        <p className="mt-1 text-sm text-[#766359]">
          Sign in with Google to sync your workouts, books, calendar, and habits across your phone and laptop.
        </p>
      </div>

      {/* Google Account & Cross-Device Cloud Sync */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {user ? (
            <div className="flex items-center gap-3.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Google account'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full border border-[#EADBCE] object-cover shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#EDF3EE] border border-[#C9DBC9] flex items-center justify-center text-sm font-semibold text-[#3F5945] shrink-0">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#44352E] truncate">
                  {user.displayName ?? 'Google Account'}
                </div>
                <div className="text-xs text-[#766359] truncate">{user.email}</div>
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs">
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      syncStatus === 'error'
                        ? 'text-[#B56E68]'
                        : syncStatus === 'syncing'
                          ? 'text-[#8D78AA]'
                          : 'text-[#7E9A84]'
                    }`}
                  />
                  <span className="text-[#5C4B42]">
                    {syncStatus === 'syncing'
                      ? 'Syncing across devices…'
                      : syncStatus === 'error'
                        ? 'Sync paused — check connection'
                        : lastSyncedAt
                          ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Connected for cross-device sync'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-lg">
              <h2 className="text-xl font-semibold text-[#44352E]">
                Sync Phone &amp; Laptop
              </h2>
              <p className="mt-1 text-sm text-[#766359]">
                Right now your data is saved locally on this device. Sign in with Google to keep everything synced across your phone and laptop.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={syncStatus === 'syncing'}
                  className="min-h-[40px] px-4 rounded-xl bg-[#EDF3EE] text-[#3F5945] border border-[#C9DBC9] text-xs font-semibold hover:bg-[#DDE9DF] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] text-xs font-medium hover:bg-[#F3ECE2] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
            )}
          </div>
        </div>

        {authError && (
          <div className="rounded-xl px-4 py-3 text-xs bg-[#F8EDEC] text-[#7A4642] border border-[#EED7D4] space-y-2">
            <p className="leading-relaxed">{authError}</p>
            {isEmbeddedWebView() && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <a
                  href={PUBLISHED_WEB_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] px-3 rounded-lg bg-[#FFFDF9] border border-[#EED7D4] text-[#5C4B42] font-medium inline-flex items-center gap-1.5 hover:bg-[#FAF5EE]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open web app in browser</span>
                </a>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Google Fit / Activity CSV Import */}
      <ActivitySyncPanel
        metrics={activityMetrics}
        onImportMetrics={onImportActivityMetrics}
      />

      {/* Offline Backup Summary & Actions */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
            <div className="text-xs text-[#766359]">Workout splits</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#44352E]">
              {gym.workoutDays.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
            <div className="text-xs text-[#766359]">Sessions logged</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#44352E]">
              {gym.history.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
            <div className="text-xs text-[#766359]">Books saved</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#44352E]">
              {books.books.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
            <div className="text-xs text-[#766359]">Calendar events</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#44352E]">
              {calendar.events.length}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] px-5 rounded-xl bg-[#5C4B42] text-[#FFFDF9] text-sm font-medium hover:bg-[#44352E] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] text-sm font-medium hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Restore from File</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onResetSampleData}
            className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-1.5 ml-auto cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restore Sample Data</span>
          </button>
        </div>

        {lastBackupAt && (
          <p className="text-xs text-[#766359]">
            Last downloaded: {new Date(lastBackupAt).toLocaleString()}
          </p>
        )}

        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-3 text-sm ${
              statusMessage.type === 'ok'
                ? 'bg-[#EDF3EE] text-[#3F5945] border border-[#C9DBC9]'
                : 'bg-[#F8EDEC] text-[#7A4642] border border-[#EED7D4]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>

      {/* Structured JSON Serializer Preview (aiBridge) */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#44352E]">
              Structured Export JSON
            </h2>
            <p className="mt-0.5 text-sm text-[#766359]">
              Clean portable summary covering workouts, progression snapshots, books, upcoming events, and habits.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyBridge}
            className="min-h-[40px] px-4 rounded-xl bg-[#EDF3EE] text-[#3F5945] border border-[#C9DBC9] text-xs font-semibold hover:bg-[#DDE9DF] transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>
        </div>

        <pre className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] p-4 text-xs text-[#5C4B42] overflow-x-auto max-h-[320px] leading-relaxed font-mono">
          {bridgeJson}
        </pre>
      </section>
    </div>
  );
}
