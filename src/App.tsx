/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Cloud,
  Copy,
  Dumbbell,
  ExternalLink,
  History,
  X,
} from 'lucide-react';
import type {
  ExerciseEntry,
  ExerciseTimerSnapshot,
  GymPreferences,
  GymState,
  SessionTimerSnapshot,
  WorkoutDay,
  WorkoutSessionLog,
} from './features/gym/types';
import type { HabitsState } from './features/habits/types';
import type { BookEntry, BooksState } from './features/books/types';
import type { CalendarEvent, CalendarState } from './features/calendar/types';
import { createSeedGymState, createSeedHabitsState } from './features/gym/data/seedData';
import { createSeedBooksState } from './features/books/data/seedData';
import { createSeedCalendarState } from './features/calendar/data/seedData';
import { GymScreen } from './features/gym/screens/GymScreen';
import { HistoryScreen } from './features/gym/screens/HistoryScreen';
import { BooksScreen } from './features/books/screens/BooksScreen';
import { CalendarScreen } from './features/calendar/screens/CalendarScreen';
import { HabitsScreen } from './features/habits/HabitsScreen';
import { BackupScreen, type SyncStatus } from './features/backup/BackupScreen';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { calculateSessionVolumeKg, getLocalDateKey } from './features/gym/utils/stats';
import { storage, STORAGE_KEYS } from './services/storage';
import type { CloudBackupPayload } from './services/cloudBackupService';
import type { ActivityMetric } from './services/activityImport';
import {
  completeRedirectSignIn,
  formatAuthError,
  isEmbeddedWebView,
  PUBLISHED_WEB_APP_URL,
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuth,
  testConnection,
  type User,
} from './services/firebase';
import {
  deleteCloudWorkoutSession,
  loadCloudSnapshot,
  saveActivityMetricsBatch,
  saveSection,
  saveWorkoutSession,
  uploadFullLocalState,
} from './services/cloudSync';

type AppTab = 'gym' | 'history' | 'books' | 'calendar' | 'habits' | 'backup';

function loadInitialGymState(): GymState {
  const seed = createSeedGymState();
  const saved = storage.get<Partial<GymState> | null>(STORAGE_KEYS.GYM_STATE, null);
  if (!saved || !Array.isArray(saved.workoutDays) || saved.workoutDays.length === 0) {
    return seed;
  }
  return {
    workoutDays: saved.workoutDays,
    activeDayId:
      saved.activeDayId && saved.workoutDays.some((d) => d.id === saved.activeDayId)
        ? saved.activeDayId
        : saved.workoutDays[0].id,
    history: Array.isArray(saved.history) ? saved.history : seed.history,
    preferences: { ...seed.preferences, ...(saved.preferences ?? {}) },
    exerciseTimers: saved.exerciseTimers ?? {},
    sessionTimer: { ...seed.sessionTimer, ...(saved.sessionTimer ?? {}) },
  };
}

function loadInitialHabitsState(initialHistory: WorkoutSessionLog[]): HabitsState {
  const saved = storage.get<HabitsState | null>(STORAGE_KEYS.HABITS_STATE, null);
  if (saved && Array.isArray(saved.habits) && saved.habits.length > 0) {
    const hasReading = saved.habits.some((h) => h.linkedSource === 'reading');
    if (!hasReading) {
      return {
        habits: [
          ...saved.habits,
          {
            id: 'habit-reading',
            name: 'Reading',
            category: 'Mind',
            target: 'Auto-synced with Books page logs',
            completedDates: [],
            linkedSource: 'reading',
          },
        ],
      };
    }
    return saved;
  }
  return createSeedHabitsState(initialHistory);
}

function loadInitialBooksState(): BooksState {
  const saved = storage.get<BooksState | null>(STORAGE_KEYS.BOOKS_STATE, null);
  if (saved && Array.isArray(saved.books) && Array.isArray(saved.sessions)) {
    return saved;
  }
  return createSeedBooksState();
}

function loadInitialCalendarState(): CalendarState {
  const saved = storage.get<CalendarState | null>(STORAGE_KEYS.CALENDAR_STATE, null);
  if (saved && Array.isArray(saved.events)) {
    return saved;
  }
  return createSeedCalendarState();
}

function loadInitialActivityMetrics(): ActivityMetric[] {
  const saved = storage.get<ActivityMetric[] | null>(STORAGE_KEYS.ACTIVITY_METRICS, null);
  return Array.isArray(saved) ? saved : [];
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'gym', label: 'Gym', icon: Dumbbell },
  { id: 'history', label: 'History', icon: History },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'habits', label: 'Habits', icon: CalendarCheck },
  { id: 'backup', label: 'Sync', icon: Archive },
];

export default function App() {
  const [gym, setGym] = useState<GymState>(loadInitialGymState);
  const [habits, setHabits] = useState<HabitsState>(() => loadInitialHabitsState(gym.history));
  const [books, setBooks] = useState<BooksState>(loadInitialBooksState);
  const [calendar, setCalendar] = useState<CalendarState>(loadInitialCalendarState);
  const [activityMetrics, setActivityMetrics] = useState<ActivityMetric[]>(loadInitialActivityMetrics);
  const [activeTab, setActiveTab] = useState<AppTab>('gym');
  const [toast, setToast] = useState<string | null>(null);

  // Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const cloudReadyRef = useRef(false);
  const suppressNextSyncRef = useRef(false);
  const latestStateRef = useRef({ gym, habits, books, calendar, activityMetrics });
  latestStateRef.current = { gym, habits, books, calendar, activityMetrics };

  const todayKey = getLocalDateKey();

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist offline-first whenever state changes
  useEffect(() => {
    storage.set(STORAGE_KEYS.GYM_STATE, gym);
  }, [gym]);

  useEffect(() => {
    storage.set(STORAGE_KEYS.HABITS_STATE, habits);
  }, [habits]);

  useEffect(() => {
    storage.set(STORAGE_KEYS.BOOKS_STATE, books);
  }, [books]);

  useEffect(() => {
    storage.set(STORAGE_KEYS.CALENDAR_STATE, calendar);
  }, [calendar]);

  useEffect(() => {
    storage.set(STORAGE_KEYS.ACTIVITY_METRICS, activityMetrics);
  }, [activityMetrics]);

  // Validate Firestore connectivity once on boot
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  // Sync from cloud on Google Auth state change
  const pullOrSeedCloud = useCallback(
    async (signedInUser: User) => {
      setSyncStatus('syncing');
      setAuthError(null);
      cloudReadyRef.current = false;
      try {
        const snapshot = await loadCloudSnapshot(signedInUser.uid);
        if (snapshot.hasCloudData) {
          suppressNextSyncRef.current = true;
          if (snapshot.gymConfig) {
            setGym((prev) => ({
              ...prev,
              workoutDays: snapshot.gymConfig!.workoutDays,
              activeDayId:
                snapshot.gymConfig!.workoutDays.some((d) => d.id === snapshot.gymConfig!.activeDayId)
                  ? snapshot.gymConfig!.activeDayId
                  : snapshot.gymConfig!.workoutDays[0]?.id ?? prev.activeDayId,
              preferences: { ...prev.preferences, ...snapshot.gymConfig!.preferences },
              history:
                snapshot.workoutSessions.length > 0 ? snapshot.workoutSessions : prev.history,
            }));
          } else if (snapshot.workoutSessions.length > 0) {
            setGym((prev) => ({ ...prev, history: snapshot.workoutSessions }));
          }
          if (snapshot.habits) setHabits(snapshot.habits);
          if (snapshot.books) setBooks(snapshot.books);
          if (snapshot.calendar) setCalendar(snapshot.calendar);
          if (snapshot.activityMetrics.length > 0) setActivityMetrics(snapshot.activityMetrics);
          showToast('Synced from your Google account');
        } else {
          // First-time sign-in: upload current local state so laptop/phone see it right away
          const cur = latestStateRef.current;
          await uploadFullLocalState(
            signedInUser.uid,
            cur.gym,
            cur.habits,
            cur.books,
            cur.calendar,
            cur.activityMetrics
          );
          showToast('Uploaded your data to Google sync');
        }
        cloudReadyRef.current = true;
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        console.error('Cloud sync error:', err);
        setSyncStatus('error');
        setAuthError('Signed in, but could not sync with cloud storage right now.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    completeRedirectSignIn().catch((err) => {
      console.error('Redirect sign-in failed:', err);
      setAuthError(formatAuthError(err));
    });

    const unsub = subscribeToAuth((signedInUser) => {
      setUser(signedInUser);
      if (signedInUser) {
        pullOrSeedCloud(signedInUser);
      } else {
        cloudReadyRef.current = false;
        setSyncStatus('local');
        setLastSyncedAt(null);
      }
    });
    return unsub;
  }, [pullOrSeedCloud]);

  // Debounced cloud sync for section edits (skip timer tick changes!)
  const gymConfigKey = useMemo(
    () =>
      JSON.stringify({
        workoutDays: gym.workoutDays,
        activeDayId: gym.activeDayId,
        preferences: gym.preferences,
      }),
    [gym.workoutDays, gym.activeDayId, gym.preferences]
  );

  useEffect(() => {
    if (!user || !cloudReadyRef.current) return;
    if (suppressNextSyncRef.current) {
      suppressNextSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        setSyncStatus('syncing');
        const cur = latestStateRef.current;
        await Promise.all([
          saveSection(user.uid, 'gym', {
            workoutDays: cur.gym.workoutDays,
            activeDayId: cur.gym.activeDayId,
            preferences: cur.gym.preferences,
          }),
          saveSection(user.uid, 'habits', cur.habits),
          saveSection(user.uid, 'books', cur.books),
          saveSection(user.uid, 'calendar', cur.calendar),
        ]);
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        console.error('Background sync error:', err);
        setSyncStatus('error');
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [user, gymConfigKey, habits, books, calendar]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const { redirected } = await signInWithGoogle();
      if (redirected) {
        showToast('Redirecting to Google sign-in…');
        return;
      }
    } catch (err) {
      console.error('Sign in failed:', err);
      setAuthError(formatAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const handleCopyWebAppLink = useCallback(async () => {
    const targetUrl =
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
        ? window.location.origin
        : PUBLISHED_WEB_APP_URL;
    try {
      await navigator.clipboard.writeText(targetUrl);
      showToast('Copied Daynest link — open it in Chrome to sign in');
    } catch {
      showToast(targetUrl);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutGoogle();
      showToast('Signed out — local copy kept on this device');
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, [showToast]);

  const handleSyncNow = useCallback(async () => {
    if (!user) return;
    setSyncStatus('syncing');
    setAuthError(null);
    try {
      const cur = latestStateRef.current;
      await uploadFullLocalState(
        user.uid,
        cur.gym,
        cur.habits,
        cur.books,
        cur.calendar,
        cur.activityMetrics
      );
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      showToast('All devices up to date');
    } catch (err) {
      console.error('Manual sync failed:', err);
      setSyncStatus('error');
      setAuthError('Sync failed. Please check your connection and try again.');
    }
  }, [user, showToast]);

  // Generic linked habit sync helper
  const syncLinkedHabit = useCallback(
    (source: 'gym-workout' | 'reading', shouldBeDone: boolean, silent = false) => {
      setHabits((prev) => {
        const idx = prev.habits.findIndex((h) => h.linkedSource === source);
        if (idx === -1) return prev;
        const target = prev.habits[idx];
        const hasToday = target.completedDates.includes(todayKey);
        if (shouldBeDone && !hasToday) {
          const nextHabits = [...prev.habits];
          nextHabits[idx] = {
            ...target,
            completedDates: [...target.completedDates, todayKey].sort(),
          };
          if (!silent) {
            showToast(
              source === 'gym-workout'
                ? 'Workout habit checked off for today'
                : 'Reading habit checked off for today'
            );
          }
          return { habits: nextHabits };
        }
        if (!shouldBeDone && hasToday) {
          const nextHabits = [...prev.habits];
          nextHabits[idx] = {
            ...target,
            completedDates: target.completedDates.filter((d) => d !== todayKey),
          };
          return { habits: nextHabits };
        }
        return prev;
      });
    },
    [todayKey, showToast]
  );

  const workoutHabitDoneToday = useMemo(() => {
    const workoutHabit = habits.habits.find((h) => h.linkedSource === 'gym-workout');
    return Boolean(workoutHabit?.completedDates.includes(todayKey));
  }, [habits.habits, todayKey]);

  // --- Gym handlers ---
  const handleSelectDay = useCallback((id: string) => {
    setGym((prev) => ({ ...prev, activeDayId: id }));
  }, []);

  const handleAddDay = useCallback(
    (name: string) => {
      const newDay: WorkoutDay = {
        id: `day-${Date.now()}`,
        name,
        order: gym.workoutDays.length,
        exercises: [],
      };
      setGym((prev) => ({
        ...prev,
        workoutDays: [...prev.workoutDays, newDay],
        activeDayId: newDay.id,
      }));
      showToast(`Added "${name}"`);
    },
    [gym.workoutDays.length, showToast]
  );

  const handleRenameDay = useCallback((id: string, name: string) => {
    setGym((prev) => ({
      ...prev,
      workoutDays: prev.workoutDays.map((d) => (d.id === id ? { ...d, name } : d)),
    }));
  }, []);

  const handleDeleteDay = useCallback((id: string) => {
    setGym((prev) => {
      if (prev.workoutDays.length <= 1) return prev;
      const remaining = prev.workoutDays
        .filter((d) => d.id !== id)
        .map((d, idx) => ({ ...d, order: idx }));
      return {
        ...prev,
        workoutDays: remaining,
        activeDayId: prev.activeDayId === id ? remaining[0].id : prev.activeDayId,
      };
    });
  }, []);

  const handleToggleExerciseComplete = useCallback(
    (exerciseId: string) => {
      setGym((prev) => {
        const nextDays = prev.workoutDays.map((day) => {
          if (day.id !== prev.activeDayId) return day;
          return {
            ...day,
            exercises: day.exercises.map((ex) =>
              ex.id === exerciseId
                ? { ...ex, completed: !ex.completed, lastUpdated: new Date().toISOString() }
                : ex
            ),
          };
        });

        const anyCompletedNow = nextDays.some((d) => d.exercises.some((e) => e.completed));
        const hasSessionToday = prev.history.some((s) => s.date === todayKey);

        window.setTimeout(() => {
          if (anyCompletedNow) {
            syncLinkedHabit('gym-workout', true);
          } else if (!hasSessionToday) {
            syncLinkedHabit('gym-workout', false, true);
          }
        }, 0);

        return { ...prev, workoutDays: nextDays };
      });
    },
    [todayKey, syncLinkedHabit]
  );

  const handleUpdateExerciseWeight = useCallback((exerciseId: string, weight: number) => {
    setGym((prev) => ({
      ...prev,
      workoutDays: prev.workoutDays.map((day) =>
        day.id !== prev.activeDayId
          ? day
          : {
              ...day,
              exercises: day.exercises.map((ex) =>
                ex.id === exerciseId
                  ? { ...ex, weight, lastUpdated: new Date().toISOString() }
                  : ex
              ),
            }
      ),
    }));
  }, []);

  const handleSaveExercise = useCallback(
    (data: Omit<ExerciseEntry, 'id' | 'completed' | 'lastUpdated'>, existingId?: string) => {
      const now = new Date().toISOString();
      setGym((prev) => {
        const nextTimers = { ...prev.exerciseTimers };
        if (existingId && nextTimers[existingId]) {
          nextTimers[existingId] = {
            ...nextTimers[existingId],
            mode: data.timerMode,
            durationSec: data.timerDurationSec,
            completedAtMs: null,
          };
        }

        const nextDays = prev.workoutDays.map((day) => {
          if (day.id !== prev.activeDayId) return day;
          if (existingId) {
            return {
              ...day,
              exercises: day.exercises.map((ex) =>
                ex.id === existingId ? { ...ex, ...data, lastUpdated: now } : ex
              ),
            };
          }
          const created: ExerciseEntry = {
            id: `ex-${Date.now()}`,
            ...data,
            completed: false,
            lastUpdated: now,
          };
          return {
            ...day,
            exercises: [...day.exercises, created],
          };
        });

        return { ...prev, workoutDays: nextDays, exerciseTimers: nextTimers };
      });
      showToast(existingId ? 'Exercise updated' : 'Exercise added');
    },
    [showToast]
  );

  const handleDeleteExercise = useCallback(
    (exerciseId: string) => {
      setGym((prev) => {
        const nextTimers = { ...prev.exerciseTimers };
        delete nextTimers[exerciseId];
        return {
          ...prev,
          workoutDays: prev.workoutDays.map((day) =>
            day.id !== prev.activeDayId
              ? day
              : { ...day, exercises: day.exercises.filter((ex) => ex.id !== exerciseId) }
          ),
          exerciseTimers: nextTimers,
        };
      });
      showToast('Exercise removed');
    },
    [showToast]
  );

  const handleUpdatePreferences = useCallback((patch: Partial<GymPreferences>) => {
    setGym((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const handleChangeExerciseTimers = useCallback(
    (next: Record<string, ExerciseTimerSnapshot>) => {
      setGym((prev) => ({ ...prev, exerciseTimers: next }));
    },
    []
  );

  const handleChangeSessionTimer = useCallback((next: SessionTimerSnapshot) => {
    setGym((prev) => ({ ...prev, sessionTimer: next }));
  }, []);

  const handleResetDayChecks = useCallback(() => {
    setGym((prev) => ({
      ...prev,
      workoutDays: prev.workoutDays.map((day) =>
        day.id !== prev.activeDayId
          ? day
          : { ...day, exercises: day.exercises.map((ex) => ({ ...ex, completed: false })) }
      ),
    }));
    showToast('Checkmarks cleared');
  }, [showToast]);

  const handleLogSession = useCallback(
    (notes: string, durationSec: number) => {
      const curGym = latestStateRef.current.gym;
      const activeDay = curGym.workoutDays.find((d) => d.id === curGym.activeDayId);
      if (!activeDay) return;

      const loggedExercises = activeDay.exercises.map((ex) => ({
        exerciseId: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        weight: ex.weight,
        unit: ex.unit,
        sets: ex.sets,
        reps: ex.reps,
        completed: ex.completed,
        notes: ex.notes,
      }));

      const session: WorkoutSessionLog = {
        id: `session-${Date.now()}`,
        workoutDayId: activeDay.id,
        workoutDayName: activeDay.name,
        date: getLocalDateKey(),
        completedAt: new Date().toISOString(),
        durationSec,
        exercises: loggedExercises,
        totalVolumeKg: calculateSessionVolumeKg(loggedExercises),
        notes: notes || undefined,
      };

      setGym((prev) => ({
        ...prev,
        history: [...prev.history, session],
        workoutDays: prev.workoutDays.map((d) =>
          d.id !== activeDay.id
            ? d
            : { ...d, exercises: d.exercises.map((ex) => ({ ...ex, completed: false })) }
        ),
        sessionTimer: {
          ...prev.sessionTimer,
          isRunning: false,
          startedAtMs: null,
          accumulatedSec: 0,
        },
        exerciseTimers: {},
      }));

      if (user && cloudReadyRef.current) {
        saveWorkoutSession(user.uid, session)
          .then(() => {
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('synced');
          })
          .catch(() => setSyncStatus('error'));
      }

      syncLinkedHabit('gym-workout', true, true);
      showToast('Session saved to History');
      setActiveTab('history');
    },
    [user, syncLinkedHabit, showToast]
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      setGym((prev) => ({
        ...prev,
        history: prev.history.filter((s) => s.id !== sessionId),
      }));
      if (user && cloudReadyRef.current) {
        deleteCloudWorkoutSession(user.uid, sessionId).catch(() => setSyncStatus('error'));
      }
      showToast('Session deleted');
    },
    [user, showToast]
  );

  // --- Books handlers ---
  const handleSaveBook = useCallback(
    (data: Omit<BookEntry, 'id' | 'lastUpdated'>, existingId?: string) => {
      const now = new Date().toISOString();
      setBooks((prev) => {
        if (existingId) {
          return {
            ...prev,
            books: prev.books.map((b) =>
              b.id === existingId ? { ...b, ...data, lastUpdated: now } : b
            ),
          };
        }
        const created: BookEntry = {
          id: `book-${Date.now()}`,
          ...data,
          lastUpdated: now,
        };
        return { ...prev, books: [created, ...prev.books] };
      });
      showToast(existingId ? 'Book updated' : 'Book added to shelf');
    },
    [showToast]
  );

  const handleDeleteBook = useCallback(
    (bookId: string) => {
      setBooks((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== bookId),
        sessions: prev.sessions.filter((s) => s.bookId !== bookId),
      }));
      showToast('Book removed');
    },
    [showToast]
  );

  const handleUpdateBookPage = useCallback(
    (bookId: string, nextPage: number) => {
      setBooks((prev) => {
        const target = prev.books.find((b) => b.id === bookId);
        if (!target) return prev;
        const clamped = Math.max(0, Math.min(target.totalPages, nextPage));
        const delta = clamped - target.currentPage;
        const now = new Date().toISOString();
        const isNowFinished = clamped >= target.totalPages;

        const nextBooks = prev.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                currentPage: clamped,
                status: isNowFinished ? ('finished' as const) : ('reading' as const),
                startedAt: b.startedAt ?? todayKey,
                finishedAt: isNowFinished ? b.finishedAt ?? todayKey : undefined,
                lastUpdated: now,
              }
            : b
        );

        let nextSessions = prev.sessions;
        if (delta > 0) {
          const existingIdx = prev.sessions.findIndex(
            (s) => s.bookId === bookId && s.date === todayKey
          );
          if (existingIdx !== -1) {
            nextSessions = [...prev.sessions];
            nextSessions[existingIdx] = {
              ...nextSessions[existingIdx],
              pagesRead: nextSessions[existingIdx].pagesRead + delta,
            };
          } else {
            nextSessions = [
              ...prev.sessions,
              {
                id: `rs-${Date.now()}`,
                bookId,
                bookTitle: target.title,
                date: todayKey,
                pagesRead: delta,
              },
            ];
          }
          window.setTimeout(() => {
            syncLinkedHabit('reading', true, false);
          }, 0);
        }

        return { ...prev, books: nextBooks, sessions: nextSessions };
      });
    },
    [todayKey, syncLinkedHabit]
  );

  const handleMarkBookFinished = useCallback(
    (bookId: string) => {
      setBooks((prev) => {
        const target = prev.books.find((b) => b.id === bookId);
        if (!target) return prev;
        const remaining = Math.max(0, target.totalPages - target.currentPage);
        const now = new Date().toISOString();
        const nextBooks = prev.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                status: 'finished' as const,
                currentPage: b.totalPages,
                startedAt: b.startedAt ?? todayKey,
                finishedAt: todayKey,
                lastUpdated: now,
              }
            : b
        );
        const nextSessions =
          remaining > 0
            ? [
                ...prev.sessions,
                {
                  id: `rs-${Date.now()}`,
                  bookId,
                  bookTitle: target.title,
                  date: todayKey,
                  pagesRead: remaining,
                },
              ]
            : prev.sessions;
        return { ...prev, books: nextBooks, sessions: nextSessions };
      });
      syncLinkedHabit('reading', true, true);
      showToast('Book marked as finished');
    },
    [todayKey, syncLinkedHabit, showToast]
  );

  const handleUpdateDailyPageGoal = useCallback((goal: number) => {
    setBooks((prev) => ({ ...prev, dailyPageGoal: goal }));
  }, []);

  // --- Calendar handlers ---
  const handleAddCalendarEvent = useCallback(
    (event: Omit<CalendarEvent, 'id' | 'completed'>) => {
      setCalendar((prev) => ({
        events: [
          ...prev.events,
          { id: `cal-${Date.now()}`, ...event, completed: false },
        ],
      }));
      showToast('Event added to Calendar');
    },
    [showToast]
  );

  const handleToggleCalendarEvent = useCallback((eventId: string) => {
    setCalendar((prev) => ({
      events: prev.events.map((e) =>
        e.id === eventId ? { ...e, completed: !e.completed } : e
      ),
    }));
  }, []);

  const handleDeleteCalendarEvent = useCallback(
    (eventId: string) => {
      setCalendar((prev) => ({
        events: prev.events.filter((e) => e.id !== eventId),
      }));
      showToast('Event removed');
    },
    [showToast]
  );

  // --- Habits handlers ---
  const handleToggleHabitToday = useCallback(
    (habitId: string) => {
      setHabits((prev) => ({
        habits: prev.habits.map((h) => {
          if (h.id !== habitId) return h;
          const exists = h.completedDates.includes(todayKey);
          return {
            ...h,
            completedDates: exists
              ? h.completedDates.filter((d) => d !== todayKey)
              : [...h.completedDates, todayKey].sort(),
          };
        }),
      }));
    },
    [todayKey]
  );

  const handleAddHabit = useCallback(
    (name: string, target: string) => {
      setHabits((prev) => ({
        habits: [
          ...prev.habits,
          {
            id: `habit-${Date.now()}`,
            name,
            category: 'Daily',
            target,
            completedDates: [],
          },
        ],
      }));
      showToast(`Added habit "${name}"`);
    },
    [showToast]
  );

  // --- Activity Metrics (Google Fit CSV / Manual) ---
  const handleImportActivityMetrics = useCallback(
    (incoming: ActivityMetric[]) => {
      setActivityMetrics((prev) => {
        const byDate = new Map<string, ActivityMetric>();
        for (const row of prev) byDate.set(row.date, row);
        for (const row of incoming) byDate.set(row.date, row);
        return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
      });
      if (user && cloudReadyRef.current) {
        saveActivityMetricsBatch(user.uid, incoming)
          .then(() => {
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('synced');
          })
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  // --- Backup handlers ---
  const handleImportBackup = useCallback(
    (payload: CloudBackupPayload) => {
      setGym((prev) => ({
        workoutDays: payload.gym.workoutDays,
        activeDayId:
          payload.gym.activeDayId &&
          payload.gym.workoutDays.some((d) => d.id === payload.gym.activeDayId)
            ? payload.gym.activeDayId
            : payload.gym.workoutDays[0]?.id ?? prev.activeDayId,
        history: payload.gym.history,
        preferences: { ...prev.preferences, ...(payload.gym.preferences ?? {}) },
        exerciseTimers: {},
        sessionTimer: { ...prev.sessionTimer, isRunning: false, startedAtMs: null, accumulatedSec: 0 },
      }));
      setHabits(payload.habits);
      if (payload.books) setBooks(payload.books);
      if (payload.calendar) setCalendar(payload.calendar);
      showToast('Backup restored');
    },
    [showToast]
  );

  const handleResetSampleData = useCallback(() => {
    const freshGym = createSeedGymState();
    setGym(freshGym);
    setHabits(createSeedHabitsState(freshGym.history));
    setBooks(createSeedBooksState());
    setCalendar(createSeedCalendarState());
    showToast('Sample data restored');
  }, [showToast]);

  return (
    <div className="min-h-screen bg-[#FAF5EE] text-[#5C4B42] flex flex-col">
      {/* Compact Top Bar with Google Sign-In / Sync status */}
      <header className="sticky top-0 z-30 h-[54px] bg-[#FAF5EE]/90 backdrop-blur-md border-b border-[#EADBCE]/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('gym')}
            className="font-display text-lg font-semibold tracking-tight text-[#44352E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Daynest
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => setActiveTab('backup')}
              className="min-h-[36px] pl-1.5 pr-3 rounded-full bg-[#FFFDF9] border border-[#EADBCE] hover:bg-[#F3ECE2] transition-colors inline-flex items-center gap-2 shrink-0 cursor-pointer"
              title={`Signed in as ${user.email}`}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#EDF3EE] text-[#3F5945] text-[11px] font-semibold flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <Cloud
                className={`w-3.5 h-3.5 ${
                  syncStatus === 'error'
                    ? 'text-[#B56E68]'
                    : syncStatus === 'syncing'
                      ? 'text-[#8D78AA]'
                      : 'text-[#7E9A84]'
                }`}
              />
              <span className="text-xs font-medium text-[#5C4B42] whitespace-nowrap">
                {syncStatus === 'syncing' ? 'Syncing' : syncStatus === 'error' ? 'Retry' : 'Synced'}
              </span>
            </button>
          ) : (
            <GoogleSignInButton
              compact
              onClick={handleSignIn}
              disabled={isSigningIn}
              label={isSigningIn ? 'Signing in…' : 'Sign in'}
            />
          )}
        </div>
      </header>

      {/* Global Sign-In Error Banner so header Sign-In never fails silently */}
      {authError && !user && (
        <div
          role="alert"
          className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3"
        >
          <div className="rounded-2xl px-4 py-3 text-xs bg-[#F8EDEC] text-[#7A4642] border border-[#EED7D4] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="leading-relaxed">{authError}</span>
            <div className="flex items-center gap-2 shrink-0">
              {isEmbeddedWebView() && (
                <>
                  <a
                    href={PUBLISHED_WEB_APP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[32px] px-3 rounded-lg bg-[#FFFDF9] border border-[#EED7D4] text-[#5C4B42] font-medium inline-flex items-center gap-1.5 hover:bg-[#FAF5EE]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in browser</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyWebAppLink}
                    className="min-h-[32px] px-3 rounded-lg bg-[#FFFDF9] border border-[#EED7D4] text-[#5C4B42] font-medium inline-flex items-center gap-1.5 hover:bg-[#FAF5EE] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy link</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label="Dismiss sign-in message"
                className="p-1 rounded-lg hover:bg-[#EED7D4]/50 text-[#7A4642] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 sm:pt-7 sm:pb-28">
        {activeTab === 'gym' && (
          <GymScreen
            workoutDays={gym.workoutDays}
            activeDayId={gym.activeDayId}
            preferences={gym.preferences}
            exerciseTimers={gym.exerciseTimers}
            sessionTimerSnapshot={gym.sessionTimer}
            workoutHabitDoneToday={workoutHabitDoneToday}
            onSelectDay={handleSelectDay}
            onAddDay={handleAddDay}
            onRenameDay={handleRenameDay}
            onDeleteDay={handleDeleteDay}
            onToggleExerciseComplete={handleToggleExerciseComplete}
            onUpdateExerciseWeight={handleUpdateExerciseWeight}
            onSaveExercise={handleSaveExercise}
            onDeleteExercise={handleDeleteExercise}
            onUpdatePreferences={handleUpdatePreferences}
            onChangeExerciseTimers={handleChangeExerciseTimers}
            onChangeSessionTimer={handleChangeSessionTimer}
            onResetDayChecks={handleResetDayChecks}
            onLogSession={handleLogSession}
          />
        )}

        {activeTab === 'history' && (
          <HistoryScreen
            history={gym.history}
            workoutDays={gym.workoutDays}
            onDeleteSession={handleDeleteSession}
            onGoToGym={() => setActiveTab('gym')}
          />
        )}

        {activeTab === 'books' && (
          <BooksScreen
            state={books}
            onSaveBook={handleSaveBook}
            onDeleteBook={handleDeleteBook}
            onUpdatePage={handleUpdateBookPage}
            onMarkFinished={handleMarkBookFinished}
            onUpdateDailyGoal={handleUpdateDailyPageGoal}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarScreen
            events={calendar.events}
            workoutHistory={gym.history}
            readingSessions={books.sessions}
            habits={habits.habits}
            onAddEvent={handleAddCalendarEvent}
            onToggleEvent={handleToggleCalendarEvent}
            onDeleteEvent={handleDeleteCalendarEvent}
            onOpenGym={() => setActiveTab('gym')}
            onOpenBooks={() => setActiveTab('books')}
          />
        )}

        {activeTab === 'habits' && (
          <HabitsScreen
            habits={habits.habits}
            onToggleHabitToday={handleToggleHabitToday}
            onAddHabit={handleAddHabit}
            onOpenGym={() => setActiveTab('gym')}
            onOpenBooks={() => setActiveTab('books')}
          />
        )}

        {activeTab === 'backup' && (
          <BackupScreen
            gym={gym}
            habits={habits}
            books={books}
            calendar={calendar}
            activityMetrics={activityMetrics}
            user={user}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            isSigningIn={isSigningIn}
            authError={authError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSyncNow={handleSyncNow}
            onImportActivityMetrics={handleImportActivityMetrics}
            onImportBackup={handleImportBackup}
            onResetSampleData={handleResetSampleData}
          />
        )}
      </main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 sm:bottom-22 z-40 px-4 py-2.5 rounded-full bg-[#44352E] text-[#FFFDF9] text-xs font-medium shadow-md whitespace-nowrap animate-fade-in"
        >
          {toast}
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#EADBCE] pb-safe"
      >
        <div className="max-w-xl mx-auto grid grid-cols-6 h-16 px-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  isActive ? 'text-[#44352E]' : 'text-[#8D7C72] hover:text-[#5C4B42]'
                }`}
              >
                <span
                  className={`px-2.5 sm:px-3.5 py-1 rounded-full transition-colors ${
                    isActive ? 'bg-[#EDF3EE] text-[#3F5945]' : ''
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.75} />
                </span>
                <span
                  className={`text-[10px] sm:text-[11px] leading-none whitespace-nowrap ${
                    isActive ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
