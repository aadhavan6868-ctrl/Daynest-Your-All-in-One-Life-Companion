import { useMemo } from 'react';
import { Flame, CalendarDays, Trophy, Activity } from 'lucide-react';
import type { WorkoutSessionLog } from '../types';
import { buildActivityGrid, computeStreaks } from '../utils/stats';

interface StreakBannerProps {
  history: WorkoutSessionLog[];
}

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function StreakBanner({ history }: StreakBannerProps) {
  const streaks = useMemo(() => computeStreaks(history, 3), [history]);
  const gridCells = useMemo(() => buildActivityGrid(history, 10), [history]);

  // Organize 70 cells into 10 week-columns of 7 days (Mon..Sun)
  const columns = useMemo(() => {
    const cols: typeof gridCells[] = [];
    for (let w = 0; w < 10; w += 1) {
      cols.push(gridCells.slice(w * 7, w * 7 + 7));
    }
    return cols;
  }, [gridCells]);

  const weeklyProgressPct = Math.min(
    100,
    Math.round((streaks.sessionsThisWeek / streaks.weeklyGoal) * 100)
  );

  return (
    <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Key Streak Metrics */}
        <div className="flex-1 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[#44352E]">
                Consistency Streaks
              </h2>
              <p className="mt-0.5 text-sm text-[#766359]">
                Target: {streaks.weeklyGoal} workouts per week
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-[#766359]">This week</div>
              <div className="text-sm font-semibold tabular-nums text-[#3F5945]">
                {streaks.sessionsThisWeek} / {streaks.weeklyGoal} sessions
              </div>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-[#EFE6DA] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7E9A84] transition-[width] duration-300"
              style={{ width: `${weeklyProgressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#766359]">
                <Flame className="w-3.5 h-3.5 text-[#C17F79]" />
                <span>Weekly streak</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums text-[#44352E]">
                  {streaks.currentWeekStreak}
                </span>
                <span className="text-xs text-[#766359]">
                  {streaks.currentWeekStreak === 1 ? 'week' : 'weeks'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#766359]">
                <Trophy className="w-3.5 h-3.5 text-[#7E9A84]" />
                <span>Best streak</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums text-[#44352E]">
                  {streaks.longestWeekStreak}
                </span>
                <span className="text-xs text-[#766359]">
                  {streaks.longestWeekStreak === 1 ? 'week' : 'weeks'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#766359]">
                <CalendarDays className="w-3.5 h-3.5 text-[#8D78AA]" />
                <span>Sessions</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums text-[#44352E]">
                  {streaks.totalSessions}
                </span>
                <span className="text-xs text-[#766359]">logged</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#766359]">
                <Activity className="w-3.5 h-3.5 text-[#B58963]" />
                <span>Total time</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums text-[#44352E]">
                  {Math.round((streaks.totalMinutes / 60) * 10) / 10}
                </span>
                <span className="text-xs text-[#766359]">hrs</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 10-Week Cozy Activity Grid */}
        <div className="lg:border-l lg:border-[#EADBCE] lg:pl-6 shrink-0">
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <span className="text-xs font-medium text-[#5C4B42]">Last 10 weeks</span>
            <div className="flex items-center gap-1.5 text-[11px] text-[#766359]">
              <span>Rest</span>
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F3ECE2] border border-[#EADBCE]" />
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#B8CEBC]" />
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#7E9A84]" />
              <span>Done</span>
            </div>
          </div>

          <div className="flex items-start gap-1.5 overflow-x-auto no-scrollbar">
            {/* Weekday labels */}
            <div className="flex flex-col gap-1.5 pr-1 text-[10px] text-[#8D7C72] leading-none">
              {WEEKDAY_LABELS.map((lbl, idx) => (
                <div key={idx} className="h-[18px] sm:h-[20px] flex items-center">
                  {lbl}
                </div>
              ))}
            </div>

            {columns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1.5">
                {col.map((cell) => {
                  const bg = cell.isFuture
                    ? 'bg-transparent border border-dashed border-[#EADBCE]/70'
                    : cell.count === 0
                      ? 'bg-[#F3ECE2]'
                      : cell.count === 1
                        ? 'bg-[#A6C0AB]'
                        : 'bg-[#6F8E75]';
                  const title = cell.count > 0
                    ? `${cell.label}: ${cell.splitNames.join(', ')} (${Math.round(cell.volumeKg)} kg vol)`
                    : cell.isFuture
                      ? `${cell.label} (upcoming)`
                      : `${cell.label}: Rest day`;

                  return (
                    <div
                      key={cell.date}
                      title={title}
                      aria-label={title}
                      className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-[5px] transition-transform hover:scale-110 ${bg} ${
                        cell.isToday ? 'ring-2 ring-[#5C4B42] ring-offset-1 ring-offset-[#FFFDF9]' : ''
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#766359]">
            <span>{gridCells[0]?.label}</span>
            <span>Today</span>
          </div>
        </div>
      </div>
    </section>
  );
}
