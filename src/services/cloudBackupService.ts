import type { GymState, WorkoutDay, WorkoutSessionLog } from '../features/gym/types';
import type { HabitsState } from '../features/habits/types';
import type { BooksState } from '../features/books/types';
import type { CalendarState } from '../features/calendar/types';
import { computeStreaks } from '../features/gym/utils/stats';
import { storage, STORAGE_KEYS } from './storage';

export interface CloudBackupPayload {
  schemaVersion: 2;
  app: 'Daynest';
  exportedAt: string;
  gym: {
    workoutDays: WorkoutDay[];
    activeDayId: string;
    history: WorkoutSessionLog[];
    preferences: GymState['preferences'];
  };
  habits: HabitsState;
  books?: BooksState;
  calendar?: CalendarState;
  summary: {
    totalSplits: number;
    totalExercises: number;
    totalLoggedSessions: number;
    currentWeeklyStreak: number;
    longestWeeklyStreak: number;
    totalBooks: number;
    totalCalendarEvents: number;
  };
}

export const CloudBackupService = {
  buildSnapshot(
    gym: GymState,
    habits: HabitsState,
    books: BooksState,
    calendar: CalendarState
  ): CloudBackupPayload {
    const streaks = computeStreaks(gym.history);
    const totalExercises = gym.workoutDays.reduce((acc, d) => acc + d.exercises.length, 0);

    return {
      schemaVersion: 2,
      app: 'Daynest',
      exportedAt: new Date().toISOString(),
      gym: {
        workoutDays: gym.workoutDays,
        activeDayId: gym.activeDayId,
        history: gym.history,
        preferences: gym.preferences,
      },
      habits,
      books,
      calendar,
      summary: {
        totalSplits: gym.workoutDays.length,
        totalExercises,
        totalLoggedSessions: gym.history.length,
        currentWeeklyStreak: streaks.currentWeekStreak,
        longestWeeklyStreak: streaks.longestWeekStreak,
        totalBooks: books.books.length,
        totalCalendarEvents: calendar.events.length,
      },
    };
  },

  serialize(
    gym: GymState,
    habits: HabitsState,
    books: BooksState,
    calendar: CalendarState
  ): string {
    return JSON.stringify(this.buildSnapshot(gym, habits, books, calendar), null, 2);
  },

  downloadBackup(
    gym: GymState,
    habits: HabitsState,
    books: BooksState,
    calendar: CalendarState
  ): string {
    const json = this.serialize(gym, habits, books, calendar);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daynest-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    const exportedAt = new Date().toISOString();
    storage.set(STORAGE_KEYS.LAST_BACKUP_AT, exportedAt);
    return exportedAt;
  },

  validateAndParse(rawJson: string): CloudBackupPayload {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Backup structure is invalid.');
    }

    const candidate = parsed as Partial<CloudBackupPayload>;
    if (
      !candidate.gym ||
      !Array.isArray(candidate.gym.workoutDays) ||
      !Array.isArray(candidate.gym.history)
    ) {
      throw new Error('Backup is missing gym workout days or session history.');
    }

    if (!candidate.habits || !Array.isArray(candidate.habits.habits)) {
      throw new Error('Backup is missing habits data.');
    }

    return candidate as CloudBackupPayload;
  },

  getLastBackupAt(): string | null {
    return storage.get<string | null>(STORAGE_KEYS.LAST_BACKUP_AT, null);
  },
};
