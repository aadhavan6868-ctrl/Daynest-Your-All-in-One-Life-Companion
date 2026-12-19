import { useEffect, useState } from 'react';
import {
  Check,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Timer,
} from 'lucide-react';
import type { ExerciseEntry } from '../types';
import { getMuscleTagStyle } from '../types';
import { formatClockMMSS } from '../utils/stats';

interface TimerReadout {
  displaySec: number;
  elapsedSec: number;
  progress: number;
  isRunning: boolean;
  isFinished: boolean;
  hasStarted: boolean;
}

interface ExerciseCardProps {
  exercise: ExerciseEntry;
  weightStepKg: number;
  weightStepLbs: number;
  timer: TimerReadout;
  onToggleComplete: (id: string) => void;
  onUpdateWeight: (id: string, nextWeight: number) => void;
  onEdit: (exercise: ExerciseEntry) => void;
  onStartTimer: () => void;
  onPauseTimer: () => void;
  onResetTimer: () => void;
}

export function ExerciseCard({
  exercise,
  weightStepKg,
  weightStepLbs,
  timer,
  onToggleComplete,
  onUpdateWeight,
  onEdit,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
}: ExerciseCardProps) {
  const [isEditingWeight, setIsEditingWeight] = useState(false);
  const [draftWeight, setDraftWeight] = useState(String(exercise.weight));

  useEffect(() => {
    if (!isEditingWeight) {
      setDraftWeight(String(exercise.weight));
    }
  }, [exercise.weight, isEditingWeight]);

  const step = exercise.unit === 'lbs' ? weightStepLbs : weightStepKg;
  const tagStyle = getMuscleTagStyle(exercise.muscleGroup);

  const commitWeight = () => {
    setIsEditingWeight(false);
    const parsed = parseFloat(draftWeight);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const rounded = Math.round(parsed * 100) / 100;
      onUpdateWeight(exercise.id, rounded);
    } else {
      setDraftWeight(String(exercise.weight));
    }
  };

  const adjustWeight = (direction: -1 | 1) => {
    const next = Math.max(0, Math.round((exercise.weight + direction * step) * 100) / 100);
    onUpdateWeight(exercise.id, next);
  };

  const displayWeight = Number.isInteger(exercise.weight)
    ? exercise.weight.toString()
    : exercise.weight.toFixed(1).replace(/\.0$/, '');

  // SVG circular ring metrics for the play/pause button
  const ringSize = 44;
  const strokeWidth = 2.5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - timer.progress);

  const isCardActive = timer.isRunning;
  const isTimerDone = timer.isFinished && !timer.isRunning;

  return (
    <article
      className={`rounded-2xl border p-4 sm:p-5 transition-colors duration-200 ${
        isCardActive
          ? 'bg-[#F5F9F5] border-[#7E9A84]'
          : isTimerDone
            ? 'bg-[#FDF6F4] border-[#D8A5A1]'
            : exercise.completed
              ? 'bg-[#FFFDF9]/80 border-[#EADBCE]'
              : 'bg-[#FFFDF9] border-[#EADBCE] hover:border-[#DAC6B4]'
      }`}
    >
      {/* Top row: check circle + title/muscle + edit button */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleComplete(exercise.id)}
          aria-pressed={exercise.completed}
          aria-label={
            exercise.completed
              ? `Mark ${exercise.name} incomplete`
              : `Mark ${exercise.name} complete`
          }
          className="mt-0.5 min-h-[44px] min-w-[44px] -m-2 flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7E9A84] rounded-full"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-150 ${
              exercise.completed
                ? 'bg-[#7E9A84] border-[#7E9A84] text-[#FFFDF9]'
                : 'bg-[#FAF5EE] border-[#CBB9AA] hover:border-[#7E9A84]'
            }`}
          >
            {exercise.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
          </span>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                className={`text-[15px] sm:text-base font-semibold leading-snug transition-colors ${
                  exercise.completed ? 'line-through text-[#8D7C72]' : 'text-[#44352E]'
                }`}
              >
                {exercise.name}
              </h3>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                {exercise.muscleGroup && (
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${tagStyle.bg} ${tagStyle.text}`}
                  >
                    {exercise.muscleGroup}
                  </span>
                )}
                {(exercise.sets || exercise.reps) && (
                  <span className="text-xs text-[#766359] tabular-nums">
                    {exercise.sets ? `${exercise.sets} sets` : ''}
                    {exercise.sets && exercise.reps ? ' × ' : ''}
                    {exercise.reps ? `${exercise.reps}` : ''}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEdit(exercise)}
              aria-label={`Edit ${exercise.name}`}
              className="min-h-[38px] min-w-[38px] -mr-1.5 -mt-1.5 rounded-xl flex items-center justify-center text-[#8D7C72] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors shrink-0 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>

          {exercise.notes && (
            <p className="mt-2 text-xs leading-relaxed text-[#766359]">
              {exercise.notes}
            </p>
          )}
        </div>
      </div>

      {/* Controls row: inline weight adjuster + built-in exercise timer */}
      <div className="mt-4 pt-3.5 border-t border-[#EADBCE]/80 flex flex-wrap items-center justify-between gap-3">
        {/* Inline Weight Control */}
        {exercise.unit === 'bodyweight' ? (
          <button
            type="button"
            onClick={() => onEdit(exercise)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm font-medium text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors cursor-pointer"
          >
            Bodyweight
          </button>
        ) : (
          <div className="inline-flex items-center rounded-xl bg-[#FAF5EE] border border-[#EADBCE] p-0.5">
            <button
              type="button"
              onClick={() => adjustWeight(-1)}
              aria-label={`Decrease weight by ${step} ${exercise.unit}`}
              className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#5C4B42] hover:bg-[#EAE0D3] active:scale-95 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            {isEditingWeight ? (
              <div className="flex items-center px-1.5">
                <input
                  type="number"
                  step="any"
                  min="0"
                  autoFocus
                  value={draftWeight}
                  onChange={(e) => setDraftWeight(e.target.value)}
                  onBlur={commitWeight}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitWeight();
                    if (e.key === 'Escape') {
                      setDraftWeight(String(exercise.weight));
                      setIsEditingWeight(false);
                    }
                  }}
                  aria-label="Exercise weight"
                  className="w-16 text-center text-sm font-semibold tabular-nums bg-[#FFFDF9] border border-[#7E9A84] rounded-lg py-1 text-[#44352E] focus:outline-none"
                />
                <span className="ml-1 text-xs font-medium text-[#766359]">
                  {exercise.unit}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingWeight(true)}
                title={`Tap to type exact weight (±${step} ${exercise.unit})`}
                className="min-h-[38px] px-3 flex items-baseline gap-1 hover:bg-[#EAE0D3]/60 rounded-lg transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold tabular-nums text-[#44352E]">
                  {displayWeight}
                </span>
                <span className="text-xs text-[#766359]">{exercise.unit}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => adjustWeight(1)}
              aria-label={`Increase weight by ${step} ${exercise.unit}`}
              className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#5C4B42] hover:bg-[#EAE0D3] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Built-in Timer Controls */}
        <div className="flex items-center gap-2">
          <div className="text-right pr-0.5">
            <div
              className={`text-sm font-semibold tabular-nums leading-none flex items-center justify-end gap-1 ${
                isCardActive
                  ? 'text-[#3F5945]'
                  : isTimerDone
                    ? 'text-[#7A4642]'
                    : 'text-[#44352E]'
              }`}
            >
              <Timer className="w-3.5 h-3.5 opacity-70" />
              <span>{formatClockMMSS(timer.displaySec)}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#766359] leading-none">
              {isTimerDone
                ? 'Done'
                : isCardActive
                  ? exercise.timerMode === 'countdown'
                    ? 'Counting down'
                    : 'Elapsed'
                  : exercise.timerMode === 'countdown'
                    ? 'Countdown'
                    : 'Stopwatch'}
            </div>
          </div>

          {/* Play / Pause button with circular pastel progress ring */}
          <button
            type="button"
            onClick={timer.isRunning ? onPauseTimer : onStartTimer}
            aria-label={timer.isRunning ? `Pause timer for ${exercise.name}` : `Start timer for ${exercise.name}`}
            className="relative w-11 h-11 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
          >
            <svg
              width={ringSize}
              height={ringSize}
              className="absolute inset-0 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={isTimerDone ? '#EED5D2' : '#EADBCE'}
                strokeWidth={strokeWidth}
              />
              {timer.hasStarted && (
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={isTimerDone ? '#D8A5A1' : '#7E9A84'}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-200 ease-linear"
                />
              )}
            </svg>
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isCardActive
                  ? 'bg-[#7E9A84] text-[#FFFDF9]'
                  : isTimerDone
                    ? 'bg-[#D8A5A1] text-[#FFFDF9]'
                    : 'bg-[#FAF5EE] text-[#5C4B42] hover:bg-[#EFE6DA]'
              }`}
            >
              {timer.isRunning ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 translate-x-[0.5px]" />
              )}
            </span>
          </button>

          {timer.hasStarted && (
            <button
              type="button"
              onClick={onResetTimer}
              aria-label={`Reset timer for ${exercise.name}`}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-[#766359] hover:text-[#44352E] hover:bg-[#EFE6DA] transition-colors flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Soft horizontal progress bar when timer is active or started */}
      {timer.hasStarted && (
        <div className="mt-3 h-1.5 w-full rounded-full bg-[#EFE6DA] overflow-hidden" aria-hidden="true">
          <div
            className={`h-full rounded-full transition-[width] duration-200 ease-linear ${
              isTimerDone ? 'bg-[#D8A5A1]' : 'bg-[#7E9A84]'
            }`}
            style={{ width: `${Math.round(timer.progress * 100)}%` }}
          />
        </div>
      )}
    </article>
  );
}
