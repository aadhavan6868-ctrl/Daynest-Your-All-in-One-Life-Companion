import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { ExerciseEntry, TimerMode, WeightUnit } from '../types';
import { MUSCLE_GROUPS, getMuscleTagStyle } from '../types';

interface ExerciseModalProps {
  isOpen: boolean;
  initialExercise?: ExerciseEntry | null;
  onClose: () => void;
  onSave: (data: Omit<ExerciseEntry, 'id' | 'completed' | 'lastUpdated'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

const COUNTDOWN_PRESETS = [45, 60, 90, 120, 180];

export function ExerciseModal({
  isOpen,
  initialExercise,
  onClose,
  onSave,
  onDelete,
}: ExerciseModalProps) {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<string>('');
  const [weight, setWeight] = useState('10');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10-12');
  const [timerMode, setTimerMode] = useState<TimerMode>('countdown');
  const [timerDurationSec, setTimerDurationSec] = useState('90');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialExercise) {
      setName(initialExercise.name);
      setMuscleGroup(initialExercise.muscleGroup ?? '');
      setWeight(String(initialExercise.weight));
      setUnit(initialExercise.unit);
      setSets(initialExercise.sets ? String(initialExercise.sets) : '');
      setReps(initialExercise.reps ?? '');
      setTimerMode(initialExercise.timerMode);
      setTimerDurationSec(String(initialExercise.timerDurationSec || 90));
      setNotes(initialExercise.notes ?? '');
    } else {
      setName('');
      setMuscleGroup('Chest');
      setWeight('10');
      setUnit('kg');
      setSets('3');
      setReps('10-12');
      setTimerMode('countdown');
      setTimerDurationSec('90');
      setNotes('');
    }
    setError('');
  }, [isOpen, initialExercise]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter an exercise name.');
      return;
    }

    const parsedWeight = unit === 'bodyweight' ? 0 : Math.max(0, parseFloat(weight) || 0);
    const parsedSets = sets.trim() ? Math.max(1, parseInt(sets, 10) || 1) : undefined;
    const parsedDuration =
      timerMode === 'countdown'
        ? Math.max(5, parseInt(timerDurationSec, 10) || 60)
        : 0;

    onSave(
      {
        name: trimmed,
        muscleGroup: muscleGroup.trim() || undefined,
        weight: Math.round(parsedWeight * 100) / 100,
        unit,
        sets: parsedSets,
        reps: reps.trim() || undefined,
        timerMode,
        timerDurationSec: parsedDuration,
        notes: notes.trim() || undefined,
      },
      initialExercise?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#44352E]/35 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-[#EADBCE] animate-sheet-up">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DAC6B4] mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-3 border-b border-[#EADBCE]/80">
          <h2
            id="exercise-modal-title"
            className="text-xl font-semibold text-[#44352E]"
          >
            {initialExercise ? 'Edit Exercise' : 'Add Exercise'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
          {/* Name */}
          <div>
            <label htmlFor="ex-name" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Exercise name <span className="text-[#B56E68]">*</span>
            </label>
            <input
              id="ex-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Incline Dumbbell Press"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-[#8E4B46]">{error}</p>}
          </div>

          {/* Muscle Group Tag */}
          <div>
            <span className="block text-xs font-medium text-[#5C4B42] mb-2">
              Target muscle group <span className="text-[#948278] font-normal">(optional)</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {MUSCLE_GROUPS.map((group) => {
                const selected = muscleGroup === group;
                const style = getMuscleTagStyle(group);
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setMuscleGroup(selected ? '' : group)}
                    className={`min-h-[36px] px-3 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                      selected
                        ? `${style.bg} ${style.text} border-current`
                        : 'bg-[#FAF5EE] text-[#766359] border-[#EADBCE] hover:bg-[#F3ECE2]'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weight & Unit */}
          <div>
            <span className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Weight &amp; unit
            </span>
            <div className="flex items-center gap-2">
              {unit !== 'bodyweight' && (
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  aria-label="Weight value"
                  className="w-28 min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm font-semibold tabular-nums text-[#44352E] focus:border-[#7E9A84] focus:outline-none"
                />
              )}
              <div className="flex-1 flex items-center p-1 rounded-xl bg-[#FAF5EE] border border-[#EADBCE]">
                {(['kg', 'lbs', 'bodyweight'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`flex-1 min-h-[34px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      unit === u
                        ? 'bg-[#FFFDF9] text-[#44352E] border border-[#EADBCE]'
                        : 'text-[#766359] hover:text-[#44352E]'
                    }`}
                  >
                    {u === 'bodyweight' ? 'Bodyweight' : u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sets & Reps */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ex-sets" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
                Sets <span className="text-[#948278] font-normal">(optional)</span>
              </label>
              <input
                id="ex-sets"
                type="number"
                min="1"
                max="20"
                value={sets}
                onChange={(e) => setSets(e.target.value)}
                placeholder="3"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm tabular-nums text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ex-reps" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
                Reps / hold <span className="text-[#948278] font-normal">(optional)</span>
              </label>
              <input
                id="ex-reps"
                type="text"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="10-12 or 45s"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
              />
            </div>
          </div>

          {/* Timer Mode & Duration */}
          <div>
            <span className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Exercise timer
            </span>
            <div className="flex items-center p-1 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] mb-3">
              {(['countdown', 'stopwatch'] as TimerMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTimerMode(mode)}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                    timerMode === mode
                      ? 'bg-[#FFFDF9] text-[#44352E] border border-[#EADBCE]'
                      : 'text-[#766359] hover:text-[#44352E]'
                  }`}
                >
                  {mode === 'countdown' ? 'Countdown (Rest / Hold)' : 'Stopwatch (Count Up)'}
                </button>
              ))}
            </div>

            {timerMode === 'countdown' && (
              <div className="flex flex-wrap items-center gap-2">
                {COUNTDOWN_PRESETS.map((sec) => {
                  const active = Number(timerDurationSec) === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTimerDurationSec(String(sec))}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#EDF3EE] text-[#3F5945] border-[#7E9A84]'
                          : 'bg-[#FAF5EE] text-[#5C4B42] border-[#EADBCE] hover:bg-[#F3ECE2]'
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
                <div className="flex items-center gap-1.5 ml-auto">
                  <input
                    type="number"
                    min="5"
                    max="1800"
                    value={timerDurationSec}
                    onChange={(e) => setTimerDurationSec(e.target.value)}
                    aria-label="Custom countdown seconds"
                    className="w-16 min-h-[36px] px-2.5 text-center rounded-lg bg-[#FAF5EE] border border-[#EADBCE] text-xs font-medium tabular-nums text-[#44352E] focus:border-[#7E9A84] focus:outline-none"
                  />
                  <span className="text-xs text-[#766359]">sec</span>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="ex-notes" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Notes / form cue <span className="text-[#948278] font-normal">(optional)</span>
            </label>
            <textarea
              id="ex-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Slow 2s lowering, squeeze at top"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none resize-none"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-2 pb-2 flex items-center justify-between gap-3">
            {initialExercise && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialExercise.id);
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-[#8E4B46] bg-[#F8EDEC] hover:bg-[#F2DFDD] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#5C4B42] bg-[#FAF5EE] border border-[#EADBCE] hover:bg-[#F3ECE2] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl text-sm font-medium text-[#FFFDF9] bg-[#5C4B42] hover:bg-[#44352E] transition-colors cursor-pointer"
              >
                {initialExercise ? 'Save Changes' : 'Add Exercise'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
