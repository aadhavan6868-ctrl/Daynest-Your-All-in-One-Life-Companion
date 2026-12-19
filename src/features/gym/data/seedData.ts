import type { GymState, WorkoutDay, WorkoutSessionLog } from '../types';
import type { HabitsState } from '../../habits/types';
import { calculateSessionVolumeKg, getLocalDateKey } from '../utils/stats';

function daysAgoKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

function daysAgoISO(daysAgo: number, hour = 18, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSeedWorkoutDays(): WorkoutDay[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'day-1',
      name: 'Day 1: Upper & Forearms',
      order: 0,
      exercises: [
        {
          id: 'ex-db-row',
          name: 'Single-Arm Dumbbell Row',
          muscleGroup: 'Back',
          weight: 20,
          unit: 'kg',
          sets: 3,
          reps: '10-12',
          timerMode: 'countdown',
          timerDurationSec: 90,
          completed: false,
          notes: 'Pause at top, pull elbow toward hip',
          lastUpdated: now,
        },
        {
          id: 'ex-ohp',
          name: 'Seated Dumbbell Shoulder Press',
          muscleGroup: 'Shoulders',
          weight: 14,
          unit: 'kg',
          sets: 3,
          reps: '10',
          timerMode: 'countdown',
          timerDurationSec: 90,
          completed: false,
          notes: 'Keep ribs tucked down and wrists stacked',
          lastUpdated: now,
        },
        {
          id: 'ex-hammer-curl',
          name: 'Dumbbell Hammer Curls',
          muscleGroup: 'Forearms',
          weight: 10,
          unit: 'kg',
          sets: 3,
          reps: '12',
          timerMode: 'countdown',
          timerDurationSec: 60,
          completed: false,
          notes: 'Slow 2-second lowering phase for brachioradialis',
          lastUpdated: now,
        },
        {
          id: 'ex-wrist-curl',
          name: 'Seated Dumbbell Wrist Curls',
          muscleGroup: 'Forearms',
          weight: 8,
          unit: 'kg',
          sets: 3,
          reps: '15',
          timerMode: 'countdown',
          timerDurationSec: 60,
          completed: false,
          notes: 'Let bar roll gently to fingertips, squeeze up',
          lastUpdated: now,
        },
        {
          id: 'ex-farmers-hold',
          name: 'Heavy Dumbbell Farmer Hold',
          muscleGroup: 'Forearms',
          weight: 22,
          unit: 'kg',
          sets: 3,
          reps: '45s hold',
          timerMode: 'countdown',
          timerDurationSec: 45,
          completed: false,
          notes: 'Tall posture, shoulders packed down',
          lastUpdated: now,
        },
      ],
    },
    {
      id: 'day-2',
      name: 'Day 2: Chest & Arms',
      order: 1,
      exercises: [
        {
          id: 'ex-chest-machine',
          name: 'Machine Chest Press',
          muscleGroup: 'Chest',
          weight: 52.5,
          unit: 'kg',
          sets: 4,
          reps: '8-10',
          timerMode: 'countdown',
          timerDurationSec: 120,
          completed: false,
          notes: 'Seat at mid-chest height, smooth press to soft lockout',
          lastUpdated: now,
        },
        {
          id: 'ex-incline-db',
          name: 'Incline Dumbbell Press',
          muscleGroup: 'Chest',
          weight: 18,
          unit: 'kg',
          sets: 3,
          reps: '10',
          timerMode: 'countdown',
          timerDurationSec: 90,
          completed: false,
          notes: '30° bench angle, tuck elbows slightly',
          lastUpdated: now,
        },
        {
          id: 'ex-pec-deck',
          name: 'Pec Deck Fly Machine',
          muscleGroup: 'Chest',
          weight: 35,
          unit: 'kg',
          sets: 3,
          reps: '12',
          timerMode: 'countdown',
          timerDurationSec: 60,
          completed: false,
          notes: 'Hold 1s peak squeeze at center',
          lastUpdated: now,
        },
        {
          id: 'ex-incline-curl',
          name: 'Incline Dumbbell Bicep Curl',
          muscleGroup: 'Biceps',
          weight: 9,
          unit: 'kg',
          sets: 3,
          reps: '12',
          timerMode: 'countdown',
          timerDurationSec: 60,
          completed: false,
          notes: 'Keep upper arms pinned back',
          lastUpdated: now,
        },
        {
          id: 'ex-overhead-tri',
          name: 'Overhead Dumbbell Tricep Extension',
          muscleGroup: 'Triceps',
          weight: 14,
          unit: 'kg',
          sets: 3,
          reps: '12',
          timerMode: 'countdown',
          timerDurationSec: 75,
          completed: false,
          notes: 'Full stretch behind head without flaring elbows',
          lastUpdated: now,
        },
      ],
    },
    {
      id: 'day-3',
      name: 'Day 3: Legs & Core',
      order: 2,
      exercises: [
        {
          id: 'ex-goblet',
          name: 'Dumbbell Goblet Squat',
          muscleGroup: 'Legs',
          weight: 24,
          unit: 'kg',
          sets: 4,
          reps: '10',
          timerMode: 'countdown',
          timerDurationSec: 120,
          completed: false,
          notes: 'Keep chest tall and pause softly at bottom',
          lastUpdated: now,
        },
        {
          id: 'ex-rdl',
          name: 'Dumbbell Romanian Deadlift',
          muscleGroup: 'Legs',
          weight: 20,
          unit: 'kg',
          sets: 3,
          reps: '10-12',
          timerMode: 'countdown',
          timerDurationSec: 90,
          completed: false,
          notes: 'Hinge hips back, dumbbells graze shins',
          lastUpdated: now,
        },
        {
          id: 'ex-split-squat',
          name: 'Bulgarian Split Squat',
          muscleGroup: 'Legs',
          weight: 12,
          unit: 'kg',
          sets: 3,
          reps: '8 / leg',
          timerMode: 'countdown',
          timerDurationSec: 90,
          completed: false,
          notes: 'Drive smoothly through front mid-foot',
          lastUpdated: now,
        },
        {
          id: 'ex-plank',
          name: 'Forearm Plank Hold',
          muscleGroup: 'Core',
          weight: 0,
          unit: 'bodyweight',
          sets: 3,
          reps: '60s',
          timerMode: 'countdown',
          timerDurationSec: 60,
          completed: false,
          notes: 'Squeeze glutes and keep breathing steady',
          lastUpdated: now,
        },
        {
          id: 'ex-dead-bug',
          name: 'Weighted Dead Bug',
          muscleGroup: 'Core',
          weight: 6,
          unit: 'kg',
          sets: 3,
          reps: '10 / side',
          timerMode: 'stopwatch',
          timerDurationSec: 0,
          completed: false,
          notes: 'Press lower back gently into mat throughout',
          lastUpdated: now,
        },
      ],
    },
  ];
}

interface SeedSessionTemplate {
  daysAgo: number;
  dayId: 'day-1' | 'day-2' | 'day-3';
  durationMin: number;
  step: number; // progression index (0..5)
  notes?: string;
}

export function createSeedHistory(): WorkoutSessionLog[] {
  // 18 balanced sessions across ~8 weeks (3x/week rhythm with realistic streaks)
  const schedule: SeedSessionTemplate[] = [
    // Week -6 (3 sessions)
    { daysAgo: 44, dayId: 'day-1', durationMin: 52, step: 0, notes: 'Felt energized returning to the 3-day split.' },
    { daysAgo: 42, dayId: 'day-2', durationMin: 54, step: 0 },
    { daysAgo: 40, dayId: 'day-3', durationMin: 49, step: 0 },
    // Week -5 (3 sessions)
    { daysAgo: 37, dayId: 'day-1', durationMin: 53, step: 1 },
    { daysAgo: 35, dayId: 'day-2', durationMin: 55, step: 1, notes: 'Chest press felt smoother at 45 kg.' },
    { daysAgo: 33, dayId: 'day-3', durationMin: 51, step: 1 },
    // Week -4 (3 sessions)
    { daysAgo: 30, dayId: 'day-1', durationMin: 56, step: 2 },
    { daysAgo: 28, dayId: 'day-2', durationMin: 58, step: 2 },
    { daysAgo: 26, dayId: 'day-3', durationMin: 52, step: 2, notes: 'Depth on goblet squats clicked today.' },
    // Week -3 (3 sessions)
    { daysAgo: 23, dayId: 'day-1', durationMin: 55, step: 3 },
    { daysAgo: 21, dayId: 'day-2', durationMin: 57, step: 3 },
    { daysAgo: 18, dayId: 'day-3', durationMin: 54, step: 3 },
    // Week -2 (3 sessions)
    { daysAgo: 15, dayId: 'day-1', durationMin: 58, step: 4, notes: 'Forearm hold felt noticeably steadier.' },
    { daysAgo: 12, dayId: 'day-2', durationMin: 59, step: 4 },
    { daysAgo: 10, dayId: 'day-3', durationMin: 56, step: 4 },
    // Past week & recent (3 sessions)
    { daysAgo: 7, dayId: 'day-1', durationMin: 57, step: 5 },
    { daysAgo: 4, dayId: 'day-2', durationMin: 61, step: 5, notes: 'New personal best on Machine Chest Press!' },
    { daysAgo: 2, dayId: 'day-3', durationMin: 54, step: 5 },
  ];

  const byStep = (arr: number[], step: number) => arr[Math.min(step, arr.length - 1)];

  return schedule.map((item, idx) => {
    const date = daysAgoKey(item.daysAgo);
    const completedAt = daysAgoISO(item.daysAgo, item.dayId === 'day-2' ? 18 : 7, 30);

    let workoutDayName = 'Day 1: Upper & Forearms';
    let exercises;

    if (item.dayId === 'day-1') {
      workoutDayName = 'Day 1: Upper & Forearms';
      exercises = [
        { exerciseId: 'ex-db-row', name: 'Single-Arm Dumbbell Row', muscleGroup: 'Back', weight: byStep([15, 16, 17, 18, 19, 20], item.step), unit: 'kg' as const, sets: 3, reps: '10-12', completed: true },
        { exerciseId: 'ex-ohp', name: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', weight: byStep([10, 10, 11, 12, 13, 14], item.step), unit: 'kg' as const, sets: 3, reps: '10', completed: true },
        { exerciseId: 'ex-hammer-curl', name: 'Dumbbell Hammer Curls', muscleGroup: 'Forearms', weight: byStep([7.5, 8, 8, 9, 9, 10], item.step), unit: 'kg' as const, sets: 3, reps: '12', completed: true },
        { exerciseId: 'ex-wrist-curl', name: 'Seated Dumbbell Wrist Curls', muscleGroup: 'Forearms', weight: byStep([5, 6, 6, 7, 7, 8], item.step), unit: 'kg' as const, sets: 3, reps: '15', completed: true },
        { exerciseId: 'ex-farmers-hold', name: 'Heavy Dumbbell Farmer Hold', muscleGroup: 'Forearms', weight: byStep([16, 17, 18, 20, 20, 22], item.step), unit: 'kg' as const, sets: 3, reps: '45s hold', completed: true },
      ];
    } else if (item.dayId === 'day-2') {
      workoutDayName = 'Day 2: Chest & Arms';
      exercises = [
        { exerciseId: 'ex-chest-machine', name: 'Machine Chest Press', muscleGroup: 'Chest', weight: byStep([40, 42.5, 45, 47.5, 50, 52.5], item.step), unit: 'kg' as const, sets: 4, reps: '8-10', completed: true },
        { exerciseId: 'ex-incline-db', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', weight: byStep([12.5, 14, 15, 16, 17, 18], item.step), unit: 'kg' as const, sets: 3, reps: '10', completed: true },
        { exerciseId: 'ex-pec-deck', name: 'Pec Deck Fly Machine', muscleGroup: 'Chest', weight: byStep([25, 27.5, 30, 30, 32.5, 35], item.step), unit: 'kg' as const, sets: 3, reps: '12', completed: true },
        { exerciseId: 'ex-incline-curl', name: 'Incline Dumbbell Bicep Curl', muscleGroup: 'Biceps', weight: byStep([6, 7, 7, 8, 8, 9], item.step), unit: 'kg' as const, sets: 3, reps: '12', completed: true },
        { exerciseId: 'ex-overhead-tri', name: 'Overhead Dumbbell Tricep Extension', muscleGroup: 'Triceps', weight: byStep([10, 10, 11, 12, 13, 14], item.step), unit: 'kg' as const, sets: 3, reps: '12', completed: true },
      ];
    } else {
      workoutDayName = 'Day 3: Legs & Core';
      exercises = [
        { exerciseId: 'ex-goblet', name: 'Dumbbell Goblet Squat', muscleGroup: 'Legs', weight: byStep([16, 18, 20, 20, 22, 24], item.step), unit: 'kg' as const, sets: 4, reps: '10', completed: true },
        { exerciseId: 'ex-rdl', name: 'Dumbbell Romanian Deadlift', muscleGroup: 'Legs', weight: byStep([14, 15, 16, 17.5, 18, 20], item.step), unit: 'kg' as const, sets: 3, reps: '10-12', completed: true },
        { exerciseId: 'ex-split-squat', name: 'Bulgarian Split Squat', muscleGroup: 'Legs', weight: byStep([8, 9, 10, 10, 11, 12], item.step), unit: 'kg' as const, sets: 3, reps: '8 / leg', completed: true },
        { exerciseId: 'ex-plank', name: 'Forearm Plank Hold', muscleGroup: 'Core', weight: 0, unit: 'bodyweight' as const, sets: 3, reps: '60s', completed: true },
        { exerciseId: 'ex-dead-bug', name: 'Weighted Dead Bug', muscleGroup: 'Core', weight: byStep([4, 4, 5, 5, 6, 6], item.step), unit: 'kg' as const, sets: 3, reps: '10 / side', completed: true },
      ];
    }

    return {
      id: `seed-session-${idx + 1}`,
      workoutDayId: item.dayId,
      workoutDayName,
      date,
      completedAt,
      durationSec: item.durationMin * 60,
      exercises,
      totalVolumeKg: calculateSessionVolumeKg(exercises),
      notes: item.notes,
    };
  });
}

export function createSeedGymState(): GymState {
  const workoutDays = createSeedWorkoutDays();
  return {
    workoutDays,
    activeDayId: workoutDays[0].id,
    history: createSeedHistory(),
    preferences: {
      autoPauseOtherTimers: true,
      soundEnabled: true,
      hapticsEnabled: true,
      notificationsEnabled: false,
      weightStepKg: 1,
      weightStepLbs: 2.5,
    },
    exerciseTimers: {},
    sessionTimer: {
      isRunning: false,
      startedAtMs: null,
      accumulatedSec: 0,
      targetSec: 3600,
    },
  };
}

export function createSeedHabitsState(history: WorkoutSessionLog[]): HabitsState {
  const workoutDates = Array.from(new Set(history.map((s) => s.date))).sort();
  return {
    habits: [
      {
        id: 'habit-workout',
        name: 'Workout',
        category: 'Movement',
        target: 'Auto-synced with Gym check-offs',
        completedDates: workoutDates,
        linkedSource: 'gym-workout',
      },
      {
        id: 'habit-reading',
        name: 'Reading',
        category: 'Mind',
        target: 'Auto-synced with Books page logs',
        completedDates: [daysAgoKey(6), daysAgoKey(4), daysAgoKey(2), daysAgoKey(1)],
        linkedSource: 'reading',
      },
      {
        id: 'habit-hydrate',
        name: 'Hydrate (2L Water)',
        category: 'Wellness',
        target: '8 glasses daily',
        completedDates: [daysAgoKey(4), daysAgoKey(3), daysAgoKey(2), daysAgoKey(1)],
      },
      {
        id: 'habit-stretch',
        name: 'Evening Mobility',
        category: 'Recovery',
        target: '10 min stretch',
        completedDates: [daysAgoKey(5), daysAgoKey(2), daysAgoKey(1)],
      },
      {
        id: 'habit-sleep',
        name: 'Lights Out Before 11',
        category: 'Rest',
        target: '7.5+ hrs sleep',
        completedDates: [daysAgoKey(3), daysAgoKey(2)],
      },
    ],
  };
}
