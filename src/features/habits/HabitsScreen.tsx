import { useState } from 'react';
import { BookOpen, Check, Dumbbell, Plus } from 'lucide-react';
import type { DailyHabit } from './types';
import { getLocalDateKey } from '../gym/utils/stats';

interface HabitsScreenProps {
  habits: DailyHabit[];
  onToggleHabitToday: (habitId: string) => void;
  onAddHabit: (name: string, target: string) => void;
  onOpenGym: () => void;
  onOpenBooks: () => void;
}

export function HabitsScreen({
  habits,
  onToggleHabitToday,
  onAddHabit,
  onOpenGym,
  onOpenBooks,
}: HabitsScreenProps) {
  const todayKey = getLocalDateKey();
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const completedToday = habits.filter((h) => h.completedDates.includes(todayKey)).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, newTarget.trim() || 'Daily check-in');
    setNewName('');
    setNewTarget('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#44352E]">
            Daily Habits
          </h1>
          <p className="mt-1 text-sm text-[#766359] tabular-nums">
            {completedToday} of {habits.length} completed today ·{' '}
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="min-h-[42px] px-4 rounded-full bg-[#5C4B42] text-[#FFFDF9] text-sm font-medium hover:bg-[#44352E] transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Habit name (e.g., Walk 8k steps)"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
            />
            <input
              type="text"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              placeholder="Short target (optional)"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-[#7E9A84] text-[#FFFDF9] hover:bg-[#6B8771] cursor-pointer"
            >
              Add Habit
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {habits.map((habit) => {
          const isDone = habit.completedDates.includes(todayKey);
          const isWorkoutLinked = habit.linkedSource === 'gym-workout';
          const isReadingLinked = habit.linkedSource === 'reading';

          return (
            <div
              key={habit.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-colors flex items-center justify-between gap-3 ${
                isDone
                  ? 'bg-[#F5F9F5] border-[#C9DBC9]'
                  : 'bg-[#FFFDF9] border-[#EADBCE]'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleHabitToday(habit.id)}
                className="flex items-center gap-3.5 text-left min-w-0 flex-1 cursor-pointer"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                    isDone
                      ? 'bg-[#7E9A84] border-[#7E9A84] text-[#FFFDF9]'
                      : 'bg-[#FAF5EE] border-[#CBB9AA]'
                  }`}
                >
                  {isDone && <Check className="w-4 h-4 stroke-[2.5]" />}
                </span>
                <div className="min-w-0">
                  <div
                    className={`text-[15px] font-semibold truncate ${
                      isDone ? 'text-[#3F5945]' : 'text-[#44352E]'
                    }`}
                  >
                    {habit.name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#766359] tabular-nums">
                    {habit.category} · {habit.target} · {habit.completedDates.length} total days
                  </div>
                </div>
              </button>

              {isWorkoutLinked && (
                <button
                  type="button"
                  onClick={onOpenGym}
                  className="min-h-[38px] px-3 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-xs font-medium text-[#5C4B42] hover:bg-[#F3ECE2] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Dumbbell className="w-3.5 h-3.5 text-[#7E9A84]" />
                  <span>Open Gym</span>
                </button>
              )}

              {isReadingLinked && (
                <button
                  type="button"
                  onClick={onOpenBooks}
                  className="min-h-[38px] px-3 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-xs font-medium text-[#5C4B42] hover:bg-[#F3ECE2] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#8D78AA]" />
                  <span>Open Books</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
