export type WeightUnit = 'kg' | 'lbs' | 'bodyweight';

export type TimerMode = 'countdown' | 'stopwatch';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Legs'
  | 'Core';

export interface ExerciseEntry {
  id: string;
  name: string;
  muscleGroup?: MuscleGroup | string;
  weight: number;
  unit: WeightUnit;
  sets?: number;
  reps?: string;
  timerMode: TimerMode;
  timerDurationSec: number;
  completed: boolean;
  notes?: string;
  lastUpdated: string;
}

export interface WorkoutDay {
  id: string;
  name: string;
  order: number;
  exercises: ExerciseEntry[];
}

export interface SessionExerciseLog {
  exerciseId: string;
  name: string;
  muscleGroup?: MuscleGroup | string;
  weight: number;
  unit: WeightUnit;
  sets?: number;
  reps?: string;
  completed: boolean;
  notes?: string;
}

export interface WorkoutSessionLog {
  id: string;
  workoutDayId: string;
  workoutDayName: string;
  date: string; // YYYY-MM-DD local date key
  completedAt: string; // ISO string
  durationSec: number;
  exercises: SessionExerciseLog[];
  totalVolumeKg: number;
  notes?: string;
}

export interface ExerciseTimerSnapshot {
  exerciseId: string;
  mode: TimerMode;
  durationSec: number;
  isRunning: boolean;
  startedAtMs: number | null; // epoch ms when current running leg began
  accumulatedSec: number; // elapsed seconds before current running leg
  completedAtMs: number | null; // non-null if countdown hit 0
}

export interface SessionTimerSnapshot {
  isRunning: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  targetSec: number; // default 3600 (1 hour)
}

export interface GymPreferences {
  autoPauseOtherTimers: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  weightStepKg: number;
  weightStepLbs: number;
}

export interface GymState {
  workoutDays: WorkoutDay[];
  activeDayId: string;
  history: WorkoutSessionLog[];
  preferences: GymPreferences;
  exerciseTimers: Record<string, ExerciseTimerSnapshot>;
  sessionTimer: SessionTimerSnapshot;
}

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Legs',
  'Core',
];

export const MUSCLE_TAG_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  Chest: { bg: 'bg-[#F8EDEC]', text: 'text-[#7A4642]', dot: 'bg-[#D8A5A1]' },
  Biceps: { bg: 'bg-[#F1EDF6]', text: 'text-[#554569]', dot: 'bg-[#B3A2C7]' },
  Triceps: { bg: 'bg-[#F1EDF6]', text: 'text-[#554569]', dot: 'bg-[#9E8CB5]' },
  Forearms: { bg: 'bg-[#F7EFE6]', text: 'text-[#704E30]', dot: 'bg-[#D9B694]' },
  Legs: { bg: 'bg-[#EDF3EE]', text: 'text-[#3F5945]', dot: 'bg-[#7E9A84]' },
  Core: { bg: 'bg-[#ECF1F5]', text: 'text-[#3E5566]', dot: 'bg-[#9BB2C4]' },
  Back: { bg: 'bg-[#EDF3EE]', text: 'text-[#3F5945]', dot: 'bg-[#7E9A84]' },
  Shoulders: { bg: 'bg-[#F7EFE6]', text: 'text-[#704E30]', dot: 'bg-[#D9B694]' },
};

export const DEFAULT_TAG_STYLE = {
  bg: 'bg-[#F3ECE2]',
  text: 'text-[#5C4B42]',
  dot: 'bg-[#B7A698]',
};

export function getMuscleTagStyle(group?: string) {
  if (!group) return DEFAULT_TAG_STYLE;
  return MUSCLE_TAG_STYLES[group] ?? DEFAULT_TAG_STYLE;
}
