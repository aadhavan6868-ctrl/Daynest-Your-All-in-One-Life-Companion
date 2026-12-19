import { useRef, useState } from 'react';
import { Activity, Flame, Footprints, Plus, Upload } from 'lucide-react';
import { parseGoogleFitCsv, type ActivityMetric } from '../../services/activityImport';
import { formatShortDate, getLocalDateKey } from '../gym/utils/stats';

interface ActivitySyncPanelProps {
  metrics: ActivityMetric[];
  onImportMetrics: (incoming: ActivityMetric[]) => void;
}

export function ActivitySyncPanel({
  metrics,
  onImportMetrics,
}: ActivitySyncPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showManual, setShowManual] = useState(false);

  const [manualDate, setManualDate] = useState(() => getLocalDateKey());
  const [manualSteps, setManualSteps] = useState('');
  const [manualCal, setManualCal] = useState('');
  const [manualActiveMin, setManualActiveMin] = useState('');

  const recent = [...metrics]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGoogleFitCsv(text);
      onImportMetrics(parsed);
      setNotice({
        type: 'ok',
        text: `Imported ${parsed.length} day${parsed.length === 1 ? '' : 's'} of Google Fit activity data.`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to read CSV file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const steps = Math.max(0, Math.round(Number(manualSteps) || 0));
    const calories = Math.max(0, Math.round(Number(manualCal) || 0));
    const activeMinutes = Math.max(0, Math.round(Number(manualActiveMin) || 0));
    if (steps === 0 && calories === 0 && activeMinutes === 0) {
      setNotice({ type: 'err', text: 'Enter at least one activity value.' });
      return;
    }

    onImportMetrics([
      {
        date: manualDate,
        steps,
        calories,
        activeMinutes,
        distanceMeters: Math.round(steps * 0.76),
        source: 'manual',
      },
    ]);
    setManualSteps('');
    setManualCal('');
    setManualActiveMin('');
    setShowManual(false);
    setNotice({ type: 'ok', text: `Saved activity stats for ${formatShortDate(manualDate)}.` });
  };

  return (
    <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#44352E]">
            Google Fit Activity Import
          </h2>
          <p className="mt-1 text-sm text-[#766359]">
            Google closed new developer access to the Google Fit REST API (sunsetting end of 2026). Import your{' '}
            <span className="font-medium text-[#5C4B42]">Daily activity metrics.csv</span> from Google Takeout or log steps manually—synced to both phone and laptop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[40px] px-4 rounded-xl bg-[#5C4B42] text-[#FFFDF9] text-xs font-semibold hover:bg-[#44352E] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Fit CSV</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] text-xs font-medium hover:bg-[#F3ECE2] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Steps</span>
          </button>
        </div>
      </div>

      {showManual && (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] p-4 space-y-3"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="act-date" className="block text-[11px] font-medium text-[#5C4B42] mb-1">
                Date
              </label>
              <input
                id="act-date"
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-xs text-[#44352E]"
              />
            </div>
            <div>
              <label htmlFor="act-steps" className="block text-[11px] font-medium text-[#5C4B42] mb-1">
                Steps
              </label>
              <input
                id="act-steps"
                type="number"
                min="0"
                placeholder="8500"
                value={manualSteps}
                onChange={(e) => setManualSteps(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-xs tabular-nums text-[#44352E]"
              />
            </div>
            <div>
              <label htmlFor="act-cal" className="block text-[11px] font-medium text-[#5C4B42] mb-1">
                Calories (kcal)
              </label>
              <input
                id="act-cal"
                type="number"
                min="0"
                placeholder="420"
                value={manualCal}
                onChange={(e) => setManualCal(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-xs tabular-nums text-[#44352E]"
              />
            </div>
            <div>
              <label htmlFor="act-min" className="block text-[11px] font-medium text-[#5C4B42] mb-1">
                Active min
              </label>
              <input
                id="act-min"
                type="number"
                min="0"
                placeholder="45"
                value={manualActiveMin}
                onChange={(e) => setManualActiveMin(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-xs tabular-nums text-[#44352E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManual(false)}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#766359] hover:bg-[#EFE6DA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[36px] px-4 rounded-lg text-xs font-semibold bg-[#7E9A84] text-[#FFFDF9] hover:bg-[#6B8771] cursor-pointer"
            >
              Save Activity
            </button>
          </div>
        </form>
      )}

      {notice && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs ${
            notice.type === 'ok'
              ? 'bg-[#EDF3EE] text-[#3F5945] border border-[#C9DBC9]'
              : 'bg-[#F8EDEC] text-[#7A4642] border border-[#EED7D4]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {recent.length > 0 && (
        <div className="divide-y divide-[#EADBCE]/80 rounded-2xl border border-[#EADBCE] bg-[#FAF5EE]/50 overflow-hidden">
          {recent.map((row) => (
            <div
              key={row.date}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
            >
              <span className="font-medium text-[#44352E] min-w-[70px]">
                {formatShortDate(row.date)}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[#5C4B42] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Footprints className="w-3.5 h-3.5 text-[#7E9A84]" />
                  {row.steps.toLocaleString()} steps
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#C17F79]" />
                  {row.calories.toLocaleString()} kcal
                </span>
                <span className="inline-flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-[#8D78AA]" />
                  {row.activeMinutes} min
                </span>
              </div>
              <span className="text-[10px] text-[#8D7C72]">
                {row.source === 'google-fit-csv' ? 'Fit CSV' : 'Manual'}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
