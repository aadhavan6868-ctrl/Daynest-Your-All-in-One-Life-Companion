import { Plus, SlidersHorizontal } from 'lucide-react';
import type { WorkoutDay } from '../types';

interface DaySelectorProps {
  days: WorkoutDay[];
  activeDayId: string;
  onSelectDay: (id: string) => void;
  onManageDays: () => void;
  onAddDay: () => void;
}

export function DaySelector({
  days,
  activeDayId,
  onSelectDay,
  onManageDays,
  onAddDay,
}: DaySelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
        role="tablist"
        aria-label="Workout split days"
      >
        {days.map((day) => {
          const isActive = day.id === activeDayId;
          const completed = day.exercises.filter((e) => e.completed).length;
          const total = day.exercises.length;
          return (
            <button
              key={day.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectDay(day.id)}
              className={`min-h-[42px] px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7E9A84] ${
                isActive
                  ? 'bg-[#5C4B42] text-[#FFFDF9]'
                  : 'bg-[#FFFDF9] text-[#5C4B42] border border-[#EADBCE] hover:border-[#DAC6B4] hover:bg-[#F3ECE2]/60'
              }`}
            >
              <span>{day.name}</span>
              <span
                className={`text-xs tabular-nums ${
                  isActive ? 'text-[#EADBCE]' : 'text-[#766359]'
                }`}
              >
                {completed}/{total}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onAddDay}
          className="min-h-[42px] px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 border border-dashed border-[#DAC6B4] text-[#766359] hover:text-[#5C4B42] hover:bg-[#F3ECE2]/50 transition-colors flex items-center gap-1.5 cursor-pointer"
          aria-label="Add workout day"
        >
          <Plus className="w-4 h-4" />
          <span>New Day</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onManageDays}
        className="min-h-[42px] min-w-[42px] rounded-full bg-[#FFFDF9] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
        aria-label="Manage workout days"
        title="Rename or delete workout days"
      >
        <SlidersHorizontal className="w-4 h-4" />
      </button>
    </div>
  );
}
