import { useMemo, useState } from 'react';
import { Calendar, ChevronRight, Clock, Dumbbell } from 'lucide-react';
import type { WorkoutDay, WorkoutSessionLog } from '../types';
import { StreakBanner } from '../components/StreakBanner';
import { ProgressCharts } from '../components/ProgressCharts';
import { SessionDetailModal } from '../components/SessionDetailModal';
import { formatDurationCompact, formatLongDate } from '../utils/stats';

interface HistoryScreenProps {
  history: WorkoutSessionLog[];
  workoutDays: WorkoutDay[];
  onDeleteSession: (sessionId: string) => void;
  onGoToGym: () => void;
}

export function HistoryScreen({
  history,
  workoutDays,
  onDeleteSession,
  onGoToGym,
}: HistoryScreenProps) {
  const [filterDayId, setFilterDayId] = useState<string>('all');
  const [selectedSession, setSelectedSession] = useState<WorkoutSessionLog | null>(null);

  const filterOptions = useMemo(() => {
    const namesById = new Map<string, string>();
    for (const d of workoutDays) {
      namesById.set(d.id, d.name);
    }
    for (const s of history) {
      if (!namesById.has(s.workoutDayId)) {
        namesById.set(s.workoutDayId, s.workoutDayName);
      }
    }
    return Array.from(namesById.entries()).map(([id, name]) => ({ id, name }));
  }, [workoutDays, history]);

  const sortedHistory = useMemo(() => {
    return [...history]
      .filter((s) => filterDayId === 'all' || s.workoutDayId === filterDayId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt));
  }, [history, filterDayId]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#44352E]">
            History &amp; Progress
          </h1>
          <p className="mt-1 text-sm text-[#766359]">
            Review past sessions, follow your weight progression, and track consistency.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToGym}
          className="min-h-[42px] px-4 rounded-full bg-[#FFFDF9] border border-[#EADBCE] text-sm font-medium text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Dumbbell className="w-4 h-4 text-[#7E9A84]" />
          <span>Start Workout</span>
        </button>
      </div>

      {/* Consistency Streaks + 10-Week Activity Grid */}
      <StreakBanner history={history} />

      {/* Weight Progression Line Chart */}
      <ProgressCharts history={history} />

      {/* Past Workout Sessions List */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#44352E]">
              Past Sessions
            </h2>
            <p className="mt-0.5 text-sm text-[#766359] tabular-nums">
              {sortedHistory.length} {sortedHistory.length === 1 ? 'session' : 'sessions'} logged
            </p>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setFilterDayId('all')}
              className={`min-h-[36px] px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                filterDayId === 'all'
                  ? 'bg-[#5C4B42] text-[#FFFDF9] border-[#5C4B42]'
                  : 'bg-[#FAF5EE] text-[#5C4B42] border-[#EADBCE] hover:bg-[#F3ECE2]'
              }`}
            >
              All Splits
            </button>
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterDayId(opt.id)}
                className={`min-h-[36px] px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  filterDayId === opt.id
                    ? 'bg-[#5C4B42] text-[#FFFDF9] border-[#5C4B42]'
                    : 'bg-[#FAF5EE] text-[#5C4B42] border-[#EADBCE] hover:bg-[#F3ECE2]'
                }`}
              >
                {opt.name}
              </button>
            ))}
          </div>
        </div>

        {sortedHistory.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF5EE] border border-dashed border-[#DAC6B4] p-8 text-center">
            <Calendar className="w-6 h-6 text-[#948278] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#44352E]">No sessions match this filter</p>
            <p className="mt-1 text-xs text-[#766359]">
              Complete exercises in the Gym tab and tap Log Session to record your workout.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EADBCE]/80">
            {sortedHistory.map((session) => {
              const completed = session.exercises.filter((e) => e.completed).length;
              const topLift = [...session.exercises]
                .filter((e) => e.completed && e.unit !== 'bodyweight')
                .sort((a, b) => b.weight - a.weight)[0];

              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => setSelectedSession(session)}
                  className="w-full py-4 px-2 -mx-2 rounded-2xl hover:bg-[#FAF5EE] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="text-sm sm:text-[15px] font-semibold text-[#44352E]">
                        {session.workoutDayName}
                      </span>
                      <span className="text-xs text-[#766359]">
                        {formatLongDate(session.date)}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#766359] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#7E9A84]" />
                        {formatDurationCompact(session.durationSec)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {completed}/{session.exercises.length} exercises
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{Math.round(session.totalVolumeKg).toLocaleString()} kg volume</span>
                      {topLift && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5C4B42]">
                            Top: {topLift.name} ({topLift.weight} {topLift.unit})
                          </span>
                        </>
                      )}
                    </div>

                    {session.notes && (
                      <p className="mt-1.5 text-xs text-[#766359] line-clamp-1 italic">
                        “{session.notes}”
                      </p>
                    )}
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#948278] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      <SessionDetailModal
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
        onDelete={onDeleteSession}
      />
    </div>
  );
}
