import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CalendarEvent, CalendarEventType } from '../types';
import { CALENDAR_EVENT_META } from '../types';
import type { WorkoutSessionLog } from '../../gym/types';
import type { ReadingSessionLog } from '../../books/types';
import type { DailyHabit } from '../../habits/types';
import {
  formatDurationCompact,
  formatLongDate,
  getLocalDateKey,
} from '../../gym/utils/stats';

interface CalendarScreenProps {
  events: CalendarEvent[];
  workoutHistory: WorkoutSessionLog[];
  readingSessions: ReadingSessionLog[];
  habits: DailyHabit[];
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'completed'>) => void;
  onToggleEvent: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onOpenGym: () => void;
  onOpenBooks: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarScreen({
  events,
  workoutHistory,
  readingSessions,
  habits,
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
  onOpenGym,
  onOpenBooks,
}: CalendarScreenProps) {
  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState(todayKey);

  // Add event inline form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<CalendarEventType>('workout');
  const [newTime, setNewTime] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Index logs by YYYY-MM-DD for fast calendar rendering
  const dayData = useMemo(() => {
    const workouts = new Map<string, WorkoutSessionLog[]>();
    for (const w of workoutHistory) {
      const list = workouts.get(w.date) ?? [];
      list.push(w);
      workouts.set(w.date, list);
    }

    const reading = new Map<string, ReadingSessionLog[]>();
    for (const r of readingSessions) {
      const list = reading.get(r.date) ?? [];
      list.push(r);
      reading.set(r.date, list);
    }

    const planned = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      const list = planned.get(e.date) ?? [];
      list.push(e);
      planned.set(e.date, list);
    }

    const habitCounts = new Map<string, DailyHabit[]>();
    for (const h of habits) {
      for (const d of h.completedDates) {
        const list = habitCounts.get(d) ?? [];
        list.push(h);
        habitCounts.set(d, list);
      }
    }

    return { workouts, reading, planned, habitCounts };
  }, [workoutHistory, readingSessions, events, habits]);

  // Build Monday-aligned calendar grid cells for viewYear / viewMonth
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const dow = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const monOffset = dow === 0 ? 6 : dow - 1;
    const gridStart = new Date(viewYear, viewMonth, 1 - monOffset);

    const cells: Array<{ key: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      cells.push({
        key: getLocalDateKey(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(getLocalDateKey(now));
  };

  const selectedWorkouts = dayData.workouts.get(selectedDate) ?? [];
  const selectedReading = dayData.reading.get(selectedDate) ?? [];
  const selectedPlanned = [...(dayData.planned.get(selectedDate) ?? [])].sort((a, b) =>
    (a.time ?? '99:99').localeCompare(b.time ?? '99:99')
  );
  const selectedHabits = dayData.habitCounts.get(selectedDate) ?? [];

  const handleSubmitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddEvent({
      date: selectedDate,
      title: trimmed,
      type: newType,
      time: newTime.trim() || undefined,
      notes: newNotes.trim() || undefined,
    });
    setNewTitle('');
    setNewTime('');
    setNewNotes('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#44352E]">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-[#766359]">
            See your workouts, reading logs, habits, and planned sessions together.
          </p>
        </div>

        <button
          type="button"
          onClick={jumpToToday}
          className="min-h-[40px] px-4 rounded-full bg-[#FFFDF9] border border-[#EADBCE] text-xs font-medium text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors self-start sm:self-auto cursor-pointer"
        >
          Jump to Today
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
        {/* Monthly Calendar Grid */}
        <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-semibold text-[#44352E]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 gap-1 mb-1.5">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-medium text-[#766359] py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarCells.map((cell) => {
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === todayKey;
              const hasWorkout = (dayData.workouts.get(cell.key)?.length ?? 0) > 0;
              const hasReading = (dayData.reading.get(cell.key)?.length ?? 0) > 0;
              const hasEvent = (dayData.planned.get(cell.key)?.length ?? 0) > 0;
              const hasHabit = (dayData.habitCounts.get(cell.key)?.length ?? 0) > 0;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
                  aria-pressed={isSelected}
                  className={`min-h-[48px] sm:min-h-[58px] rounded-2xl p-1.5 flex flex-col items-center justify-between transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#5C4B42] text-[#FFFDF9] border-[#5C4B42]'
                      : isToday
                        ? 'bg-[#EDF3EE] text-[#3F5945] border-[#7E9A84]'
                        : cell.inMonth
                          ? 'bg-[#FAF5EE]/60 text-[#44352E] border-transparent hover:border-[#EADBCE] hover:bg-[#FAF5EE]'
                          : 'bg-transparent text-[#A8988E] border-transparent hover:bg-[#FAF5EE]/40'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium tabular-nums leading-none mt-0.5">
                    {cell.dayNum}
                  </span>

                  <div className="flex items-center justify-center gap-1 min-h-[7px]">
                    {hasWorkout && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[#A6C4AB]' : 'bg-[#7E9A84]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {hasReading && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[#D3C6E2]' : 'bg-[#B3A2C7]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {hasEvent && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[#E9CFAE]' : 'bg-[#D9B694]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {hasHabit && !hasWorkout && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[#EBC5C1]' : 'bg-[#D8A5A1]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quiet legend */}
          <div className="mt-4 pt-3.5 border-t border-[#EADBCE]/80 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#766359]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#7E9A84]" />
              Workout logged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#B3A2C7]" />
              Reading logged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D9B694]" />
              Planned note
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D8A5A1]" />
              Habits
            </span>
          </div>
        </section>

        {/* Selected Day Detail Panel */}
        <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#766359]">
                {selectedDate === todayKey ? 'Today' : 'Selected date'}
              </p>
              <h2 className="text-xl font-semibold text-[#44352E] mt-0.5">
                {formatLongDate(selectedDate)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#5C4B42] text-[#FFFDF9] text-xs font-semibold hover:bg-[#44352E] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Event</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleSubmitEvent}
              className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] p-4 space-y-3"
            >
              <input
                type="text"
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Day 2: Chest & Arms"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {(['workout', 'reading', 'recovery', 'personal'] as CalendarEventType[]).map((t) => {
                  const meta = CALENDAR_EVENT_META[t];
                  const active = newType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewType(t)}
                      className={`min-h-[32px] px-2.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? `${meta.bg} ${meta.text} border-current`
                          : 'bg-[#FFFDF9] text-[#766359] border-[#EADBCE]'
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  aria-label="Event time"
                  className="ml-auto min-h-[32px] px-2.5 rounded-lg bg-[#FFFDF9] border border-[#EADBCE] text-xs text-[#44352E] focus:border-[#7E9A84] focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Short note (optional)"
                className="w-full min-h-[38px] px-3 rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-xs text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#766359] hover:bg-[#EFE6DA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-4 rounded-lg text-xs font-semibold bg-[#7E9A84] text-[#FFFDF9] hover:bg-[#6B8771] cursor-pointer"
                >
                  Save Event
                </button>
              </div>
            </form>
          )}

          {/* Planned Events */}
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[#5C4B42]">Planned</h3>
            {selectedPlanned.length === 0 ? (
              <p className="text-xs text-[#8D7C72] py-1">No events scheduled for this day.</p>
            ) : (
              <div className="space-y-2">
                {selectedPlanned.map((ev) => {
                  const meta = CALENDAR_EVENT_META[ev.type];
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-2xl border p-3 flex items-start justify-between gap-2.5 ${
                        ev.completed
                          ? 'bg-[#FAF5EE]/60 border-[#EADBCE]/70'
                          : 'bg-[#FAF5EE] border-[#EADBCE]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleEvent(ev.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            ev.completed
                              ? 'bg-[#7E9A84] border-[#7E9A84] text-[#FFFDF9]'
                              : 'bg-[#FFFDF9] border-[#CBB9AA]'
                          }`}
                        >
                          {ev.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium ${
                              ev.completed ? 'line-through text-[#8D7C72]' : 'text-[#44352E]'
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#766359]">
                            <span className={`px-2 py-0.5 rounded-full font-medium ${meta.bg} ${meta.text}`}>
                              {meta.label}
                            </span>
                            {ev.time && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" />
                                {ev.time}
                              </span>
                            )}
                          </div>
                          {ev.notes && (
                            <p className="mt-1 text-xs text-[#766359]">{ev.notes}</p>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        aria-label={`Delete ${ev.title}`}
                        className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[#948278] hover:text-[#8E4B46] hover:bg-[#F8EDEC] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Logged Workouts */}
          {selectedWorkouts.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#EADBCE]/80">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#5C4B42] inline-flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#7E9A84]" />
                  <span>Workouts Logged</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenGym}
                  className="text-xs font-medium text-[#3F5945] hover:underline cursor-pointer"
                >
                  Open Gym
                </button>
              </div>
              {selectedWorkouts.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl bg-[#EDF3EE]/70 border border-[#C9DBC9] p-3 text-sm"
                >
                  <div className="font-medium text-[#3F5945]">{w.workoutDayName}</div>
                  <div className="mt-0.5 text-xs text-[#4C6652] tabular-nums">
                    {formatDurationCompact(w.durationSec)} ·{' '}
                    {w.exercises.filter((e) => e.completed).length}/{w.exercises.length} exercises ·{' '}
                    {Math.round(w.totalVolumeKg).toLocaleString()} kg volume
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Reading Activity */}
          {selectedReading.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#EADBCE]/80">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#5C4B42] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#8D78AA]" />
                  <span>Reading Logged</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenBooks}
                  className="text-xs font-medium text-[#554569] hover:underline cursor-pointer"
                >
                  Open Books
                </button>
              </div>
              <div className="space-y-1.5">
                {selectedReading.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-[#F1EDF6]/80 border border-[#DDD3E9] px-3 py-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-[#554569] truncate">{r.bookTitle}</span>
                    <span className="tabular-nums font-semibold text-[#554569] shrink-0">
                      +{r.pagesRead} pages
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed Habits */}
          {selectedHabits.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#EADBCE]/80">
              <h3 className="text-xs font-medium text-[#5C4B42]">Habits Completed</h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedHabits.map((h) => (
                  <span
                    key={h.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8EDEC] text-[#7A4642] text-xs font-medium"
                  >
                    <Check className="w-3 h-3" />
                    {h.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
