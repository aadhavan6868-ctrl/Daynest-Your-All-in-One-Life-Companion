import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { WorkoutSessionLog } from '../types';
import { getMuscleTagStyle } from '../types';
import {
  computeExerciseProgress,
  getUniqueExercisesFromHistory,
  type ProgressRange,
} from '../utils/stats';

interface ProgressChartsProps {
  history: WorkoutSessionLog[];
}

export function ProgressCharts({ history }: ProgressChartsProps) {
  const catalog = useMemo(() => {
    const all = getUniqueExercisesFromHistory(history);
    // Prioritize weighted exercises for line chart clarity
    return all.filter((e) => e.unit !== 'bodyweight');
  }, [history]);

  const [selectedName, setSelectedName] = useState<string>(
    () => catalog.find((c) => c.name === 'Machine Chest Press')?.name ?? catalog[0]?.name ?? ''
  );
  const [range, setRange] = useState<ProgressRange>('all');
  const [metric, setMetric] = useState<'weight' | 'volume'>('weight');

  useEffect(() => {
    if (catalog.length === 0) {
      setSelectedName('');
      return;
    }
    if (!catalog.some((c) => c.name === selectedName)) {
      setSelectedName(catalog[0].name);
    }
  }, [catalog, selectedName]);

  const selectedMeta = catalog.find((c) => c.name === selectedName);
  const series = useMemo(() => {
    if (!selectedName) return [];
    return computeExerciseProgress(history, selectedName, range);
  }, [history, selectedName, range]);

  const summary = useMemo(() => {
    if (series.length === 0) {
      return { start: 0, latest: 0, delta: 0, best: 0, unit: selectedMeta?.unit ?? 'kg' };
    }
    const vals = series.map((p) => (metric === 'weight' ? p.weight : p.volume));
    const start = vals[0];
    const latest = vals[vals.length - 1];
    const best = Math.max(...vals);
    const delta = Math.round((latest - start) * 100) / 100;
    return { start, latest, delta, best, unit: series[series.length - 1].unit };
  }, [series, metric, selectedMeta]);

  const unitSuffix = metric === 'volume' ? `${summary.unit}·rep` : summary.unit;
  const tagStyle = getMuscleTagStyle(selectedMeta?.muscleGroup);

  const fmtVal = (v: number) =>
    Number.isInteger(v) ? v.toLocaleString() : v.toFixed(1).replace(/\.0$/, '');

  return (
    <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#44352E]">
            Weight Progression
          </h2>
          <p className="mt-0.5 text-sm text-[#766359]">
            Select any exercise to see how your lifts progress over time.
          </p>
        </div>

        {/* Range & Metric toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#FAF5EE] border border-[#EADBCE]">
            {(['weight', 'volume'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  metric === m
                    ? 'bg-[#FFFDF9] text-[#44352E] border border-[#EADBCE]'
                    : 'text-[#766359] hover:text-[#44352E]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#FAF5EE] border border-[#EADBCE]">
            {([
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
              { id: 'all', label: 'All' },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  range === r.id
                    ? 'bg-[#FFFDF9] text-[#44352E] border border-[#EADBCE]'
                    : 'text-[#766359] hover:text-[#44352E]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {catalog.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-[#FAF5EE] border border-dashed border-[#DAC6B4] p-8 text-center">
          <TrendingUp className="w-6 h-6 text-[#948278] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#44352E]">No progression data yet</p>
          <p className="mt-1 text-xs text-[#766359]">
            Log a workout session with weighted exercises to start tracking your progress curves.
          </p>
        </div>
      ) : (
        <>
          {/* Exercise selector */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <label htmlFor="progress-exercise-select" className="text-xs font-medium text-[#5C4B42] shrink-0">
              Exercise
            </label>
            <select
              id="progress-exercise-select"
              value={selectedName}
              onChange={(e) => setSelectedName(e.target.value)}
              className="w-full sm:max-w-xs min-h-[42px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm font-medium text-[#44352E] focus:border-[#7E9A84] focus:outline-none cursor-pointer"
            >
              {catalog.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name} ({item.sessionCount} logs)
                </option>
              ))}
            </select>

            {selectedMeta?.muscleGroup && (
              <span
                className={`inline-flex items-center self-start sm:self-center px-2.5 py-1 rounded-full text-xs font-medium ${tagStyle.bg} ${tagStyle.text}`}
              >
                {selectedMeta.muscleGroup}
              </span>
            )}
          </div>

          {/* Summary figures */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 px-3.5 py-3">
              <div className="text-xs text-[#766359]">Latest</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[#44352E]">
                {fmtVal(summary.latest)}{' '}
                <span className="text-xs font-normal text-[#766359]">{summary.unit}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 px-3.5 py-3">
              <div className="text-xs text-[#766359]">Starting</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[#44352E]">
                {fmtVal(summary.start)}{' '}
                <span className="text-xs font-normal text-[#766359]">{summary.unit}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-[#EDF3EE]/70 border border-[#D4E2D6] px-3.5 py-3">
              <div className="text-xs text-[#3F5945]">Total change</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[#3F5945]">
                {summary.delta > 0 ? '+' : ''}
                {fmtVal(summary.delta)}{' '}
                <span className="text-xs font-normal">{summary.unit}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F8EDEC]/70 border border-[#EED7D4] px-3.5 py-3">
              <div className="text-xs text-[#7A4642]">Personal best</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[#7A4642]">
                {fmtVal(summary.best)}{' '}
                <span className="text-xs font-normal">{summary.unit}</span>
              </div>
            </div>
          </div>

          {/* Line Chart */}
          <div className="mt-5 h-[260px] sm:h-[290px] w-full">
            {series.length < 2 ? (
              <div className="h-full rounded-2xl bg-[#FAF5EE] border border-dashed border-[#DAC6B4] flex flex-col items-center justify-center p-6 text-center">
                <p className="text-sm font-medium text-[#44352E]">
                  {series.length === 1
                    ? `1 entry logged (${fmtVal(series[0].weight)} ${series[0].unit} on ${series[0].label})`
                    : 'No entries in this timeframe'}
                </p>
                <p className="mt-1 text-xs text-[#766359]">
                  Log another session or switch to All time to display the trend line.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 12, right: 16, left: -8, bottom: 4 }}>
                  <CartesianGrid stroke="#EADBCE" strokeDasharray="4 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#766359', fontSize: 12 }}
                    axisLine={{ stroke: '#EADBCE' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fill: '#766359', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                    width={46}
                    tickFormatter={(v: number) => fmtVal(v)}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload;
                      return (
                        <div className="rounded-xl bg-[#FFFDF9] border border-[#DAC6B4] px-3.5 py-2.5 text-xs shadow-sm">
                          <div className="font-semibold text-[#44352E]">{pt.label}</div>
                          <div className="mt-1 text-[#5C4B42] tabular-nums">
                            {metric === 'weight' ? (
                              <>
                                Weight: <span className="font-semibold">{fmtVal(pt.weight)} {pt.unit}</span>
                              </>
                            ) : (
                              <>
                                Volume: <span className="font-semibold">{fmtVal(pt.volume)} {unitSuffix}</span>
                              </>
                            )}
                          </div>
                          <div className="mt-0.5 text-[#766359] tabular-nums">
                            {pt.sets} × {pt.reps} · {pt.splitName}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={metric}
                    stroke="#7E9A84"
                    strokeWidth={2.75}
                    dot={{ r: 4.5, fill: '#FFFDF9', stroke: '#7E9A84', strokeWidth: 2.25 }}
                    activeDot={{ r: 6.5, fill: '#5C4B42', stroke: '#FFFDF9', strokeWidth: 2 }}
                    isAnimationActive={true}
                    animationDuration={350}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
    </section>
  );
}
