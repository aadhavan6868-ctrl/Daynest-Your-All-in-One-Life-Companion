import type { GymState } from '../features/gym/types';
import type { HabitsState } from '../features/habits/types';
import type { BooksState } from '../features/books/types';
import type { CalendarState } from '../features/calendar/types';
import {
  computeExerciseProgress,
  computeStreaks,
  getUniqueExercisesFromHistory,
} from '../features/gym/utils/stats';

export interface AIBridgeExport {
  format: 'daynest.aibridge.v2';
  generatedAt: string;
  gym: {
    activeDayName: string | null;
    splits: Array<{
      id: string;
      name: string;
      exerciseCount: number;
      completedCount: number;
      exercises: Array<{
        name: string;
        muscleGroup: string | null;
        weight: number;
        unit: string;
        sets: number | null;
        reps: string | null;
        timerMode: string;
        timerDurationSec: number;
        completed: boolean;
        notes: string | null;
      }>;
    }>;
    consistency: ReturnType<typeof computeStreaks>;
    recentSessions: Array<{
      date: string;
      split: string;
      durationMin: number;
      totalVolumeKg: number;
      completedExercises: number;
      totalExercises: number;
    }>;
    progressionSnapshots: Array<{
      exerciseName: string;
      unit: string;
      startWeight: number | null;
      latestWeight: number | null;
      personalBest: number | null;
      dataPoints: number;
    }>;
  };
  books: {
    dailyPageGoal: number;
    counts: {
      reading: number;
      wantToRead: number;
      finished: number;
    };
    shelf: Array<{
      title: string;
      author: string;
      status: string;
      currentPage: number;
      totalPages: number;
      rating: number | null;
    }>;
  };
  calendar: {
    upcomingEvents: Array<{
      date: string;
      title: string;
      type: string;
      time: string | null;
      completed: boolean;
    }>;
  };
  habits: Array<{
    name: string;
    category: string;
    target: string;
    totalCheckIns: number;
    linkedSource: string | null;
  }>;
}

export const aiBridge = {
  buildPayload(
    gym: GymState,
    habits: HabitsState,
    books: BooksState,
    calendar: CalendarState
  ): AIBridgeExport {
    const activeDay = gym.workoutDays.find((d) => d.id === gym.activeDayId) ?? null;
    const streaks = computeStreaks(gym.history);
    const uniqueExercises = getUniqueExercisesFromHistory(gym.history);

    const progressionSnapshots = uniqueExercises
      .filter((item) => item.unit !== 'bodyweight')
      .map((item) => {
        const series = computeExerciseProgress(gym.history, item.name, 'all');
        const weights = series.map((p) => p.weight);
        return {
          exerciseName: item.name,
          unit: item.unit,
          startWeight: weights.length > 0 ? weights[0] : null,
          latestWeight: weights.length > 0 ? weights[weights.length - 1] : null,
          personalBest: weights.length > 0 ? Math.max(...weights) : null,
          dataPoints: weights.length,
        };
      });

    const recentSessions = [...gym.history]
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
      .slice(0, 12)
      .map((s) => ({
        date: s.date,
        split: s.workoutDayName,
        durationMin: Math.round(s.durationSec / 60),
        totalVolumeKg: Math.round(s.totalVolumeKg),
        completedExercises: s.exercises.filter((e) => e.completed).length,
        totalExercises: s.exercises.length,
      }));

    return {
      format: 'daynest.aibridge.v2',
      generatedAt: new Date().toISOString(),
      gym: {
        activeDayName: activeDay?.name ?? null,
        splits: gym.workoutDays.map((day) => ({
          id: day.id,
          name: day.name,
          exerciseCount: day.exercises.length,
          completedCount: day.exercises.filter((e) => e.completed).length,
          exercises: day.exercises.map((e) => ({
            name: e.name,
            muscleGroup: e.muscleGroup ?? null,
            weight: e.weight,
            unit: e.unit,
            sets: e.sets ?? null,
            reps: e.reps ?? null,
            timerMode: e.timerMode,
            timerDurationSec: e.timerDurationSec,
            completed: e.completed,
            notes: e.notes ?? null,
          })),
        })),
        consistency: streaks,
        recentSessions,
        progressionSnapshots,
      },
      books: {
        dailyPageGoal: books.dailyPageGoal,
        counts: {
          reading: books.books.filter((b) => b.status === 'reading').length,
          wantToRead: books.books.filter((b) => b.status === 'want-to-read').length,
          finished: books.books.filter((b) => b.status === 'finished').length,
        },
        shelf: books.books.map((b) => ({
          title: b.title,
          author: b.author,
          status: b.status,
          currentPage: b.currentPage,
          totalPages: b.totalPages,
          rating: b.rating ?? null,
        })),
      },
      calendar: {
        upcomingEvents: [...calendar.events]
          .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
          .slice(0, 15)
          .map((e) => ({
            date: e.date,
            title: e.title,
            type: e.type,
            time: e.time ?? null,
            completed: e.completed,
          })),
      },
      habits: habits.habits.map((h) => ({
        name: h.name,
        category: h.category,
        target: h.target,
        totalCheckIns: h.completedDates.length,
        linkedSource: h.linkedSource ?? null,
      })),
    };
  },

  serialize(
    gym: GymState,
    habits: HabitsState,
    books: BooksState,
    calendar: CalendarState
  ): string {
    return JSON.stringify(this.buildPayload(gym, habits, books, calendar), null, 2);
  },
};
