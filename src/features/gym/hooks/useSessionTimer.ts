import { useCallback, useEffect, useState } from 'react';
import type { SessionTimerSnapshot } from '../types';

interface UseSessionTimerOptions {
  snapshot: SessionTimerSnapshot;
  onChange: (next: SessionTimerSnapshot) => void;
}

export function useSessionTimer({ snapshot, onChange }: UseSessionTimerOptions) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!snapshot.isRunning) return;
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(intervalId);
  }, [snapshot.isRunning]);

  const elapsedSec =
    snapshot.accumulatedSec +
    (snapshot.isRunning && snapshot.startedAtMs !== null
      ? Math.max(0, (nowMs - snapshot.startedAtMs) / 1000)
      : 0);

  const progress = Math.min(1, elapsedSec / Math.max(1, snapshot.targetSec));

  const start = useCallback(() => {
    if (snapshot.isRunning) return;
    const now = Date.now();
    setNowMs(now);
    onChange({
      ...snapshot,
      isRunning: true,
      startedAtMs: now,
    });
  }, [snapshot, onChange]);

  const pause = useCallback(() => {
    if (!snapshot.isRunning) return;
    const now = Date.now();
    setNowMs(now);
    const delta = snapshot.startedAtMs !== null ? Math.max(0, (now - snapshot.startedAtMs) / 1000) : 0;
    onChange({
      ...snapshot,
      isRunning: false,
      startedAtMs: null,
      accumulatedSec: snapshot.accumulatedSec + delta,
    });
  }, [snapshot, onChange]);

  const reset = useCallback(() => {
    onChange({
      ...snapshot,
      isRunning: false,
      startedAtMs: null,
      accumulatedSec: 0,
    });
  }, [snapshot, onChange]);

  return {
    elapsedSec: Math.floor(elapsedSec),
    targetSec: snapshot.targetSec,
    progress,
    isRunning: snapshot.isRunning,
    start,
    pause,
    reset,
  };
}
