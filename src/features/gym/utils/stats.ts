import type { SessionExerciseLog, WeightUnit, WorkoutSessionLog } from '../types';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatShortDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatLongDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDurationCompact(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatClockMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseFirstRepNumber(reps?: string): number {
  if (!reps) return 10;
  const match = reps.match(/\d+/);
  return match ? Math.max(1, parseInt(match[0], 10)) : 10;
}

export function convertWeightToKg(weight: number, unit: WeightUnit): number {
  if (unit === 'bodyweight') return 0;
  if (unit === 'lbs') return weight * 0.453592;
  return weight;
}

export function calculateExerciseVolumeKg(ex: SessionExerciseLog): number {
  if (!ex.completed || ex.unit === 'bodyweight') return 0;
  const sets = ex.sets && ex.sets > 0 ? ex.sets : 1;
  const reps = parseFirstRepNumber(ex.reps);
  return convertWeightToKg(ex.weight, ex.unit) * sets * reps;
}

export function calculateSessionVolumeKg(exercises: SessionExerciseLog[]): number {
  return Math.round(exercises.reduce((sum, ex) => sum + calculateExerciseVolumeKg(ex), 0));
}

export function formatWeightLabel(weight: number, unit: WeightUnit): string {
  if (unit === 'bodyweight') return 'Bodyweight';
  const clean = Number.isInteger(weight) ? weight.toString() : weight.toFixed(1).replace(/\.0$/, '');
  return `${clean} ${unit}`;
}

/** Returns ISO-like Monday start date key for a given Date. */
function getWeekStartKey(date: Date): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return getLocalDateKey(copy);
}

export interface StreakStats {
  currentDayStreak: number;
  longestDayStreak: number;
  currentWeekStreak: number;
  longestWeekStreak: number;
  sessionsThisWeek: number;
  weeklyGoal: number;
  totalSessions: number;
  totalMinutes: number;
  totalVolumeKg: number;
  workedOutToday: boolean;
}

export function computeStreaks(
  history: WorkoutSessionLog[],
  weeklyGoal = 3
): StreakStats {
  const todayKey = getLocalDateKey();
  const uniqueDates = Array.from(new Set(history.map((s) => s.date))).sort();
  const dateSet = new Set(uniqueDates);
  const workedOutToday = dateSet.has(todayKey);

  // Active day streak (consecutive days up to today or yesterday)
  let currentDayStreak = 0;
  const cursor = new Date();
  if (!dateSet.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(getLocalDateKey(cursor))) {
    currentDayStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest day streak
  let longestDayStreak = 0;
  let runningDay = 0;
  for (let i = 0; i < uniqueDates.length; i += 1) {
    if (i === 0) {
      runningDay = 1;
    } else {
      const prev = parseLocalDateKey(uniqueDates[i - 1]);
      const curr = parseLocalDateKey(uniqueDates[i]);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      runningDay = diffDays === 1 ? runningDay + 1 : 1;
    }
    if (runningDay > longestDayStreak) longestDayStreak = runningDay;
  }

  // Count sessions per week (Monday-Sunday)
  const sessionsByWeek = new Map<string, number>();
  for (const session of history) {
    const d = parseLocalDateKey(session.date);
    const wk = getWeekStartKey(d);
    sessionsByWeek.set(wk, (sessionsByWeek.get(wk) ?? 0) + 1);
  }

  const currentWeekKey = getWeekStartKey(new Date());
  const sessionsThisWeek = sessionsByWeek.get(currentWeekKey) ?? 0;

  // Weekly consistency streak: consecutive weeks meeting weeklyGoal (allow current week in progress)
  let currentWeekStreak = 0;
  const wkCursor = new Date();
  const startWkDate = parseLocalDateKey(currentWeekKey);
  wkCursor.setTime(startWkDate.getTime());

  if ((sessionsByWeek.get(currentWeekKey) ?? 0) < weeklyGoal) {
    // Current week still in progress; check from previous week
    wkCursor.setDate(wkCursor.getDate() - 7);
  }
  while ((sessionsByWeek.get(getLocalDateKey(wkCursor)) ?? 0) >= weeklyGoal) {
    currentWeekStreak += 1;
    wkCursor.setDate(wkCursor.getDate() - 7);
  }

  // Longest weekly streak across all weeks in history
  let longestWeekStreak = 0;
  if (uniqueDates.length > 0) {
    const firstWk = parseLocalDateKey(getWeekStartKey(parseLocalDateKey(uniqueDates[0])));
    const lastWk = parseLocalDateKey(currentWeekKey);
    let runningWk = 0;
    const scan = new Date(firstWk.getTime());
    while (scan.getTime() <= lastWk.getTime()) {
      const key = getLocalDateKey(scan);
      if ((sessionsByWeek.get(key) ?? 0) >= weeklyGoal) {
        runningWk += 1;
        if (runningWk > longestWeekStreak) longestWeekStreak = runningWk;
      } else {
        runningWk = 0;
      }
      scan.setDate(scan.getDate() + 7);
    }
  }

  const totalMinutes = Math.round(
    history.reduce((sum, s) => sum + s.durationSec, 0) / 60
  );
  const totalVolumeKg = Math.round(
    history.reduce((sum, s) => sum + s.totalVolumeKg, 0)
  );

  return {
    currentDayStreak,
    longestDayStreak,
    currentWeekStreak,
    longestWeekStreak,
    sessionsThisWeek,
    weeklyGoal,
    totalSessions: history.length,
    totalMinutes,
    totalVolumeKg,
    workedOutToday,
  };
}

export interface ActivityDayCell {
  date: string;
  label: string;
  dayOfWeek: number; // 0=Mon..6=Sun
  count: number;
  volumeKg: number;
  splitNames: string[];
  isToday: boolean;
  isFuture: boolean;
}

/** Builds a 10-week (70-cell) Monday-aligned activity heatmap ending this Sunday. */
export function buildActivityGrid(history: WorkoutSessionLog[], weeks = 10): ActivityDayCell[] {
  const byDate = new Map<string, WorkoutSessionLog[]>();
  for (const s of history) {
    const existing = byDate.get(s.date) ?? [];
    existing.push(s);
    byDate.set(s.date, existing);
  }

  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const currentWeekMonday = parseLocalDateKey(getWeekStartKey(today));
  const start = new Date(currentWeekMonday.getTime());
  start.setDate(start.getDate() - (weeks - 1) * 7);

  const cells: ActivityDayCell[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const d = new Date(start.getTime());
    d.setDate(start.getDate() + i);
    const key = getLocalDateKey(d);
    const logs = byDate.get(key) ?? [];
    const dow = d.getDay();
    const monBased = dow === 0 ? 6 : dow - 1;
    cells.push({
      date: key,
      label: formatShortDate(key),
      dayOfWeek: monBased,
      count: logs.length,
      volumeKg: Math.round(logs.reduce((s, l) => s + l.totalVolumeKg, 0)),
      splitNames: logs.map((l) => l.workoutDayName),
      isToday: key === todayKey,
      isFuture: d.getTime() > new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime(),
    });
  }
  return cells;
}

export interface ExerciseCatalogItem {
  name: string;
  muscleGroup?: string;
  unit: WeightUnit;
  sessionCount: number;
  latestWeight: number;
}

export function getUniqueExercisesFromHistory(
  history: WorkoutSessionLog[]
): ExerciseCatalogItem[] {
  const sorted = [...history].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const map = new Map<string, ExerciseCatalogItem>();

  for (const session of sorted) {
    for (const ex of session.exercises) {
      if (!ex.completed) continue;
      const key = ex.name.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.sessionCount += 1;
        existing.latestWeight = ex.weight;
        existing.unit = ex.unit;
        if (ex.muscleGroup) existing.muscleGroup = ex.muscleGroup;
      } else {
        map.set(key, {
          name: ex.name.trim(),
          muscleGroup: ex.muscleGroup,
          unit: ex.unit,
          sessionCount: 1,
          latestWeight: ex.weight,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.sessionCount - a.sessionCount || a.name.localeCompare(b.name));
}

export interface ExerciseProgressPoint {
  date: string;
  label: string;
  weight: number;
  volume: number;
  sets: number;
  reps: string;
  unit: WeightUnit;
  splitName: string;
}

export type ProgressRange = '30d' | '90d' | 'all';

export function computeExerciseProgress(
  history: WorkoutSessionLog[],
  exerciseName: string,
  range: ProgressRange = 'all'
): ExerciseProgressPoint[] {
  const target = exerciseName.trim().toLowerCase();
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === '30d') cutoff.setDate(cutoff.getDate() - 30);
  if (range === '90d') cutoff.setDate(cutoff.getDate() - 90);
  const cutoffKey = range === 'all' ? '0000-01-01' : getLocalDateKey(cutoff);

  const points: ExerciseProgressPoint[] = [];
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date) || a.completedAt.localeCompare(b.completedAt));

  for (const session of sorted) {
    if (session.date < cutoffKey) continue;
    const match = session.exercises.find(
      (e) => e.completed && e.name.trim().toLowerCase() === target
    );
    if (!match) continue;
    const sets = match.sets && match.sets > 0 ? match.sets : 1;
    const repsNum = parseFirstRepNumber(match.reps);
    const volume = match.unit === 'bodyweight' ? sets * repsNum : Math.round(match.weight * sets * repsNum);
    points.push({
      date: session.date,
      label: formatShortDate(session.date),
      weight: match.weight,
      volume,
      sets,
      reps: match.reps || `${repsNum}`,
      unit: match.unit,
      splitName: session.workoutDayName,
    });
  }

  return points;
}
