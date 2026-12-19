import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  X,
} from 'lucide-react';
import type {
  ExerciseEntry,
  ExerciseTimerSnapshot,
  GymPreferences,
  SessionTimerSnapshot,
  WorkoutDay,
} from '../types';
import { DaySelector } from '../components/DaySelector';
import { ExerciseCard } from '../components/ExerciseCard';
import { ExerciseModal } from '../components/ExerciseModal';
import { WorkoutDayModal } from '../components/WorkoutDayModal';
import { useExerciseTimers } from '../hooks/useExerciseTimer';
import { useSessionTimer } from '../hooks/useSessionTimer';
import { formatClockMMSS } from '../utils/stats';

interface GymScreenProps {
  workoutDays: WorkoutDay[];
  activeDayId: string;
  preferences: GymPreferences;
  exerciseTimers: Record<string, ExerciseTimerSnapshot>;
  sessionTimerSnapshot: SessionTimerSnapshot;
  workoutHabitDoneToday: boolean;
  onSelectDay: (id: string) => void;
  onAddDay: (name: string) => void;
  onRenameDay: (id: string, name: string) => void;
  onDeleteDay: (id: string) => void;
  onToggleExerciseComplete: (exerciseId: string) => void;
  onUpdateExerciseWeight: (exerciseId: string, weight: number) => void;
  onSaveExercise: (
    data: Omit<ExerciseEntry, 'id' | 'completed' | 'lastUpdated'>,
    existingId?: string
  ) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onUpdatePreferences: (next: Partial<GymPreferences>) => void;
  onChangeExerciseTimers: (next: Record<string, ExerciseTimerSnapshot>) => void;
  onChangeSessionTimer: (next: SessionTimerSnapshot) => void;
  onResetDayChecks: () => void;
  onLogSession: (notes: string, durationSec: number) => void;
}

export function GymScreen({
  workoutDays,
  activeDayId,
  preferences,
  exerciseTimers,
  sessionTimerSnapshot,
  workoutHabitDoneToday,
  onSelectDay,
  onAddDay,
  onRenameDay,
  onDeleteDay,
  onToggleExerciseComplete,
  onUpdateExerciseWeight,
  onSaveExercise,
  onDeleteExercise,
  onUpdatePreferences,
  onChangeExerciseTimers,
  onChangeSessionTimer,
  onResetDayChecks,
  onLogSession,
}: GymScreenProps) {
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseEntry | null>(null);
  const [dayModalState, setDayModalState] = useState<{ open: boolean; mode: 'add' | 'manage' }>({
    open: false,
    mode: 'manage',
  });
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');

  const activeDay = useMemo(
    () => workoutDays.find((d) => d.id === activeDayId) ?? workoutDays[0],
    [workoutDays, activeDayId]
  );

  const exerciseNamesById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of workoutDays) {
      for (const e of d.exercises) {
        map[e.id] = e.name;
      }
    }
    return map;
  }, [workoutDays]);

  const exerciseTimerCtrl = useExerciseTimers({
    timers: exerciseTimers,
    onChangeTimers: onChangeExerciseTimers,
    autoPauseOthers: preferences.autoPauseOtherTimers,
    soundEnabled: preferences.soundEnabled,
    hapticsEnabled: preferences.hapticsEnabled,
    notificationsEnabled: preferences.notificationsEnabled,
    exerciseNamesById,
  });

  const sessionTimer = useSessionTimer({
    snapshot: sessionTimerSnapshot,
    onChange: onChangeSessionTimer,
  });

  const completedCount = activeDay ? activeDay.exercises.filter((e) => e.completed).length : 0;
  const totalCount = activeDay ? activeDay.exercises.length : 0;
  const dayProgressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const targetReached = sessionTimer.elapsedSec >= sessionTimer.targetSec;

  const handleToggleNotifications = async () => {
    if (preferences.notificationsEnabled) {
      onUpdatePreferences({ notificationsEnabled: false });
      return;
    }
    if (typeof Notification === 'undefined') {
      onUpdatePreferences({ notificationsEnabled: false });
      return;
    }
    if (Notification.permission === 'granted') {
      onUpdatePreferences({ notificationsEnabled: true });
      return;
    }
    if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission();
      onUpdatePreferences({ notificationsEnabled: perm === 'granted' });
    }
  };

  const openAddExercise = () => {
    setEditingExercise(null);
    setExerciseModalOpen(true);
  };

  const openEditExercise = (ex: ExerciseEntry) => {
    setEditingExercise(ex);
    setExerciseModalOpen(true);
  };

  const handleSubmitLogSession = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackDuration = Math.max(sessionTimer.elapsedSec, completedCount * 8 * 60, 600);
    onLogSession(sessionNotes.trim(), fallbackDuration);
    setSessionNotes('');
    setLogModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Split Day Horizontal Selector */}
      <DaySelector
        days={workoutDays}
        activeDayId={activeDay?.id ?? ''}
        onSelectDay={onSelectDay}
        onManageDays={() => setDayModalState({ open: true, mode: 'manage' })}
        onAddDay={() => setDayModalState({ open: true, mode: 'add' })}
      />

      {/* Compact Day Summary + Session Elapsed Timer (1-hour target) */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          {/* Left: Day progress & habit status */}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#44352E] leading-tight">
              {activeDay?.name ?? 'Workout'}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#766359]">
              <span className="tabular-nums font-medium text-[#5C4B42]">
                {completedCount} of {totalCount} completed
              </span>
              <span aria-hidden="true">·</span>
              <span>{totalCount} exercises</span>
              {workoutHabitDoneToday && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#3F5945] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Workout habit synced
                  </span>
                </>
              )}
            </div>

            <div className="mt-3.5 h-2 max-w-md w-full rounded-full bg-[#EFE6DA] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7E9A84] transition-[width] duration-300"
                style={{ width: `${dayProgressPct}%` }}
              />
            </div>
          </div>

          {/* Right: Optional 1-hour Session Elapsed Timer */}
          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] px-4 py-3.5 sm:min-w-[280px] shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#766359]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Session timer</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">1h target</span>
                </div>
                <div
                  className={`mt-1 text-xl font-semibold tabular-nums leading-none ${
                    targetReached ? 'text-[#3F5945]' : 'text-[#44352E]'
                  }`}
                >
                  {formatClockMMSS(sessionTimer.elapsedSec)}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={sessionTimer.isRunning ? sessionTimer.pause : sessionTimer.start}
                  aria-label={sessionTimer.isRunning ? 'Pause session timer' : 'Start session timer'}
                  className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                    sessionTimer.isRunning
                      ? 'bg-[#7E9A84] text-[#FFFDF9] hover:bg-[#6D8872]'
                      : 'bg-[#5C4B42] text-[#FFFDF9] hover:bg-[#44352E]'
                  }`}
                >
                  {sessionTimer.isRunning ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 translate-x-[0.5px]" />
                  )}
                </button>
                {sessionTimer.elapsedSec > 0 && (
                  <button
                    type="button"
                    onClick={sessionTimer.reset}
                    aria-label="Reset session timer"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FFFDF9] border border-[#EADBCE] text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#EAE0D3] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  targetReached ? 'bg-[#7E9A84]' : 'bg-[#B3A2C7]'
                }`}
                style={{ width: `${Math.round(sessionTimer.progress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Calm control bar: timer mode, step size, chime, notifications, finish/log */}
        <div className="mt-4 pt-4 border-t border-[#EADBCE]/80 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Single vs Multi timer toggle */}
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences({ autoPauseOtherTimers: !preferences.autoPauseOtherTimers })
              }
              className={`min-h-[36px] px-3 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                preferences.autoPauseOtherTimers
                  ? 'bg-[#EDF3EE] border-[#C9DBC9] text-[#3F5945]'
                  : 'bg-[#F1EDF6] border-[#DDD3E9] text-[#554569]'
              }`}
              title="Toggle whether starting a new timer automatically pauses any other running timer"
            >
              {preferences.autoPauseOtherTimers ? 'One timer at a time' : 'Multiple timers allowed'}
            </button>

            {/* Quick weight step adjuster */}
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences({
                  weightStepKg: preferences.weightStepKg === 1 ? 2.5 : 1,
                  weightStepLbs: preferences.weightStepLbs === 2.5 ? 5 : 2.5,
                })
              }
              className="min-h-[36px] px-3 rounded-full text-xs font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors cursor-pointer tabular-nums whitespace-nowrap"
            >
              Step: ±{preferences.weightStepKg} kg / ±{preferences.weightStepLbs} lbs
            </button>

            {/* Gentle chime sound toggle */}
            <button
              type="button"
              onClick={() => onUpdatePreferences({ soundEnabled: !preferences.soundEnabled })}
              aria-label={preferences.soundEnabled ? 'Mute timer chime' : 'Enable timer chime'}
              className="min-h-[36px] px-2.5 rounded-full text-xs font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {preferences.soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#7E9A84]" />
                  <span>Chime on</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#948278]" />
                  <span>Muted</span>
                </>
              )}
            </button>

            {/* Browser alert toggle */}
            <button
              type="button"
              onClick={handleToggleNotifications}
              aria-label={
                preferences.notificationsEnabled
                  ? 'Disable background timer alert'
                  : 'Enable background timer alert'
              }
              className="min-h-[36px] px-2.5 rounded-full text-xs font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {preferences.notificationsEnabled ? (
                <>
                  <Bell className="w-3.5 h-3.5 text-[#7E9A84]" />
                  <span>Alerts on</span>
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5 text-[#948278]" />
                  <span>Alerts off</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onResetDayChecks}
                className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors cursor-pointer whitespace-nowrap"
              >
                Reset checks
              </button>
            )}
            <button
              type="button"
              onClick={() => setLogModalOpen(true)}
              disabled={completedCount === 0}
              className="min-h-[38px] px-4 rounded-xl text-xs font-semibold bg-[#5C4B42] text-[#FFFDF9] hover:bg-[#44352E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              Log Session
            </button>
          </div>
        </div>
      </section>

      {/* Exercise Cards Grid */}
      {!activeDay || activeDay.exercises.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFDF9] border border-dashed border-[#DAC6B4] p-10 text-center">
          <p className="text-base font-medium text-[#44352E]">
            No exercises in this day yet
          </p>
          <p className="mt-1 text-sm text-[#766359]">
            Add your first lift, hold, or movement to start tracking this routine.
          </p>
          <button
            type="button"
            onClick={openAddExercise}
            className="mt-4 min-h-[44px] px-5 rounded-full bg-[#5C4B42] text-[#FFFDF9] text-sm font-medium hover:bg-[#44352E] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Exercise</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {activeDay.exercises.map((exercise) => {
            const readout = exerciseTimerCtrl.getTimerReadout(
              exercise.id,
              exercise.timerMode,
              exercise.timerDurationSec
            );
            return (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                weightStepKg={preferences.weightStepKg}
                weightStepLbs={preferences.weightStepLbs}
                timer={readout}
                onToggleComplete={onToggleExerciseComplete}
                onUpdateWeight={onUpdateExerciseWeight}
                onEdit={openEditExercise}
                onStartTimer={() =>
                  exerciseTimerCtrl.startTimer(
                    exercise.id,
                    exercise.timerMode,
                    exercise.timerDurationSec
                  )
                }
                onPauseTimer={() => exerciseTimerCtrl.pauseTimer(exercise.id)}
                onResetTimer={() =>
                  exerciseTimerCtrl.resetTimer(
                    exercise.id,
                    exercise.timerMode,
                    exercise.timerDurationSec
                  )
                }
              />
            );
          })}
        </div>
      )}

      {/* Inline + Add Exercise Pill at bottom of list */}
      <div className="flex justify-center pt-1 pb-2">
        <button
          type="button"
          onClick={openAddExercise}
          className="min-h-[44px] px-5 rounded-full bg-[#FFFDF9] border border-[#DAC6B4] text-sm font-medium text-[#5C4B42] hover:bg-[#F3ECE2] hover:border-[#C7B09B] transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Exercise</span>
        </button>
      </div>

      {/* Floating + Action Button */}
      <button
        type="button"
        onClick={openAddExercise}
        aria-label="Add new exercise"
        className="fixed right-5 bottom-22 sm:right-8 sm:bottom-24 z-30 w-13 h-13 rounded-full bg-[#5C4B42] text-[#FFFDF9] shadow-[0_6px_20px_rgba(68,53,46,0.22)] hover:bg-[#44352E] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Add / Edit Exercise Modal */}
      <ExerciseModal
        isOpen={exerciseModalOpen}
        initialExercise={editingExercise}
        onClose={() => setExerciseModalOpen(false)}
        onSave={onSaveExercise}
        onDelete={onDeleteExercise}
      />

      {/* Add / Manage Workout Days Modal */}
      <WorkoutDayModal
        isOpen={dayModalState.open}
        mode={dayModalState.mode}
        days={workoutDays}
        onClose={() => setDayModalState((prev) => ({ ...prev, open: false }))}
        onAddDay={onAddDay}
        onRenameDay={onRenameDay}
        onDeleteDay={onDeleteDay}
      />

      {/* Log Session Modal */}
      {logModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#44352E]/35 backdrop-blur-[2px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-session-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLogModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-[#EADBCE] p-5 sm:p-6 animate-sheet-up">
            <div className="flex items-center justify-between mb-4">
              <h2 id="log-session-title" className="text-xl font-semibold text-[#44352E]">
                Finish &amp; Log Session
              </h2>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                aria-label="Close"
                className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#766359] hover:bg-[#F3ECE2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLogSession} className="space-y-4">
              <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] p-3.5 text-sm text-[#5C4B42]">
                <div className="font-semibold text-[#44352E]">{activeDay?.name}</div>
                <div className="mt-1 text-xs text-[#766359] tabular-nums">
                  {completedCount} of {totalCount} exercises completed ·{' '}
                  {sessionTimer.elapsedSec > 0
                    ? `${formatClockMMSS(sessionTimer.elapsedSec)} elapsed`
                    : `Est. ${Math.max(10, completedCount * 8)} min`}
                </div>
              </div>

              <div>
                <label htmlFor="session-note" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
                  Session notes <span className="text-[#948278] font-normal">(optional)</span>
                </label>
                <textarea
                  id="session-note"
                  rows={3}
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="How did the weights feel today? Any new PRs?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLogModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl text-sm font-medium bg-[#7E9A84] text-[#FFFDF9] hover:bg-[#6B8771] cursor-pointer"
                >
                  Save to History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
