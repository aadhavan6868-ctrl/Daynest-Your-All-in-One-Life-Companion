import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExerciseTimerSnapshot, TimerMode } from '../types';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft warm triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.7);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1300);
  } catch {
    // Ignore autoplay restriction errors
  }
}

function triggerHaptic() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([120, 60, 180]);
    }
  } catch {
    // Ignore unsupported platforms
  }
}

function showBrowserNotification(exerciseName: string) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Timer complete', {
        body: `${exerciseName} rest interval is finished.`,
        tag: `mellowlift-timer-${exerciseName}`,
      });
    }
  } catch {
    // Ignore notification restrictions
  }
}

export function getSnapshotElapsedSec(snap: ExerciseTimerSnapshot | undefined, nowMs: number): number {
  if (!snap) return 0;
  const runningDelta = snap.isRunning && snap.startedAtMs !== null
    ? Math.max(0, (nowMs - snap.startedAtMs) / 1000)
    : 0;
  return snap.accumulatedSec + runningDelta;
}

interface UseExerciseTimerOptions {
  timers: Record<string, ExerciseTimerSnapshot>;
  onChangeTimers: (next: Record<string, ExerciseTimerSnapshot>) => void;
  autoPauseOthers: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  exerciseNamesById: Record<string, string>;
}

/**
 * Timestamp-delta timer engine supporting independent or single-active
 * countdown and stopwatch timers without drift across background tabs.
 */
export function useExerciseTimers({
  timers,
  onChangeTimers,
  autoPauseOthers,
  soundEnabled,
  hapticsEnabled,
  notificationsEnabled,
  exerciseNamesById,
}: UseExerciseTimerOptions) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timersRef = useRef(timers);
  const namesRef = useRef(exerciseNamesById);
  const prefsRef = useRef({ soundEnabled, hapticsEnabled, notificationsEnabled });

  timersRef.current = timers;
  namesRef.current = exerciseNamesById;
  prefsRef.current = { soundEnabled, hapticsEnabled, notificationsEnabled };

  const hasRunningTimer = useMemo(
    () => Object.values(timers).some((t) => t.isRunning),
    [timers]
  );

  // Tick smoothly whenever at least one timer is running
  useEffect(() => {
    if (!hasRunningTimer) return;
    const tick = () => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const currentTimers = timersRef.current;
      let changed = false;
      const next: Record<string, ExerciseTimerSnapshot> = { ...currentTimers };

      for (const [id, snap] of Object.entries(currentTimers)) {
        if (!snap.isRunning || snap.mode !== 'countdown' || snap.startedAtMs === null) continue;
        const elapsed = snap.accumulatedSec + (currentNow - snap.startedAtMs) / 1000;
        if (elapsed >= snap.durationSec) {
          next[id] = {
            ...snap,
            isRunning: false,
            startedAtMs: null,
            accumulatedSec: snap.durationSec,
            completedAtMs: currentNow,
          };
          changed = true;

          const { soundEnabled: playSound, hapticsEnabled: doHaptics, notificationsEnabled: doNotif } = prefsRef.current;
          if (playSound) playGentleChime();
          if (doHaptics) triggerHaptic();
          if (doNotif) showBrowserNotification(namesRef.current[id] || 'Exercise');
        }
      }

      if (changed) {
        onChangeTimers(next);
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 200);
    const handleVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hasRunningTimer, onChangeTimers]);

  const startTimer = useCallback(
    (exerciseId: string, mode: TimerMode, durationSec: number) => {
      const now = Date.now();
      setNowMs(now);
      const current = timersRef.current;
      const next: Record<string, ExerciseTimerSnapshot> = { ...current };

      if (autoPauseOthers) {
        for (const [otherId, snap] of Object.entries(next)) {
          if (otherId !== exerciseId && snap.isRunning && snap.startedAtMs !== null) {
            next[otherId] = {
              ...snap,
              isRunning: false,
              startedAtMs: null,
              accumulatedSec: snap.accumulatedSec + Math.max(0, (now - snap.startedAtMs) / 1000),
            };
          }
        }
      }

      const existing = next[exerciseId];
      const alreadyDone =
        mode === 'countdown' &&
        existing &&
        (existing.completedAtMs !== null || existing.accumulatedSec >= durationSec);

      next[exerciseId] = {
        exerciseId,
        mode,
        durationSec,
        isRunning: true,
        startedAtMs: now,
        accumulatedSec: alreadyDone ? 0 : existing?.mode === mode ? existing.accumulatedSec : 0,
        completedAtMs: null,
      };

      onChangeTimers(next);
    },
    [autoPauseOthers, onChangeTimers]
  );

  const pauseTimer = useCallback(
    (exerciseId: string) => {
      const now = Date.now();
      setNowMs(now);
      const current = timersRef.current;
      const existing = current[exerciseId];
      if (!existing || !existing.isRunning) return;

      const delta = existing.startedAtMs !== null ? Math.max(0, (now - existing.startedAtMs) / 1000) : 0;
      onChangeTimers({
        ...current,
        [exerciseId]: {
          ...existing,
          isRunning: false,
          startedAtMs: null,
          accumulatedSec: existing.accumulatedSec + delta,
        },
      });
    },
    [onChangeTimers]
  );

  const resetTimer = useCallback(
    (exerciseId: string, mode: TimerMode, durationSec: number) => {
      const current = timersRef.current;
      const next = { ...current };
      next[exerciseId] = {
        exerciseId,
        mode,
        durationSec,
        isRunning: false,
        startedAtMs: null,
        accumulatedSec: 0,
        completedAtMs: null,
      };
      onChangeTimers(next);
    },
    [onChangeTimers]
  );

  const getTimerReadout = useCallback(
    (exerciseId: string, mode: TimerMode, durationSec: number) => {
      const snap = timers[exerciseId];
      const effectiveMode = snap?.mode ?? mode;
      const effectiveDuration = snap?.durationSec ?? durationSec;
      const elapsedSec = getSnapshotElapsedSec(snap, nowMs);
      const isRunning = Boolean(snap?.isRunning);
      const isFinished =
        effectiveMode === 'countdown' &&
        (Boolean(snap?.completedAtMs) || (effectiveDuration > 0 && elapsedSec >= effectiveDuration && !isRunning));

      const displaySec =
        effectiveMode === 'countdown'
          ? Math.max(0, Math.ceil(effectiveDuration - elapsedSec))
          : Math.floor(elapsedSec);

      const progress =
        effectiveMode === 'countdown' && effectiveDuration > 0
          ? Math.min(1, Math.max(0, elapsedSec / effectiveDuration))
          : Math.min(1, (elapsedSec % 60) / 60);

      const hasStarted = elapsedSec > 0.05 || isRunning || isFinished;

      return {
        displaySec,
        elapsedSec,
        progress,
        isRunning,
        isFinished,
        hasStarted,
      };
    },
    [timers, nowMs]
  );

  return {
    startTimer,
    pauseTimer,
    resetTimer,
    getTimerReadout,
    hasRunningTimer,
    runningCount: Object.values(timers).filter((t) => t.isRunning).length,
  };
}
