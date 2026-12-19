import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { GymState, WorkoutSessionLog } from '../features/gym/types';
import type { HabitsState } from '../features/habits/types';
import type { BooksState } from '../features/books/types';
import type { CalendarState } from '../features/calendar/types';
import type { ActivityMetric } from './activityImport';

/** Deeply removes `undefined` fields so Firestore rejects nothing unexpectedly. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

export type SectionId = 'gym' | 'habits' | 'books' | 'calendar';

export interface CloudUserSnapshot {
  hasCloudData: boolean;
  gymConfig?: {
    workoutDays: GymState['workoutDays'];
    activeDayId: string;
    preferences: GymState['preferences'];
  };
  workoutSessions: WorkoutSessionLog[];
  habits?: HabitsState;
  books?: BooksState;
  calendar?: CalendarState;
  activityMetrics: ActivityMetric[];
}

export async function loadCloudSnapshot(uid: string): Promise<CloudUserSnapshot> {
  const sectionsPath = `users/${uid}/sections`;
  const sessionsPath = `users/${uid}/workoutSessions`;
  const activityPath = `users/${uid}/activityMetrics`;

  let hasCloudData = false;
  let gymConfig: CloudUserSnapshot['gymConfig'];
  let habits: HabitsState | undefined;
  let books: BooksState | undefined;
  let calendar: CalendarState | undefined;
  const workoutSessions: WorkoutSessionLog[] = [];
  const activityMetrics: ActivityMetric[] = [];

  try {
    const secSnap = await getDocs(
      query(collection(db, sectionsPath), where('ownerId', '==', uid), limit(10))
    );
    secSnap.forEach((docSnap) => {
      hasCloudData = true;
      const body = docSnap.data() as { section: SectionId; data: unknown };
      if (body.section === 'gym' && body.data) {
        gymConfig = body.data as CloudUserSnapshot['gymConfig'];
      } else if (body.section === 'habits' && body.data) {
        habits = body.data as HabitsState;
      } else if (body.section === 'books' && body.data) {
        books = body.data as BooksState;
      } else if (body.section === 'calendar' && body.data) {
        calendar = body.data as CalendarState;
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, sectionsPath);
  }

  try {
    const sessSnap = await getDocs(
      query(collection(db, sessionsPath), where('ownerId', '==', uid), limit(200))
    );
    sessSnap.forEach((docSnap) => {
      hasCloudData = true;
      const d = docSnap.data() as WorkoutSessionLog;
      workoutSessions.push({
        id: d.id,
        workoutDayId: d.workoutDayId,
        workoutDayName: d.workoutDayName,
        date: d.date,
        completedAt: d.completedAt,
        durationSec: d.durationSec,
        exercises: d.exercises,
        totalVolumeKg: d.totalVolumeKg,
        ...(d.notes ? { notes: d.notes } : {}),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, sessionsPath);
  }

  try {
    const actSnap = await getDocs(
      query(collection(db, activityPath), where('ownerId', '==', uid), limit(120))
    );
    actSnap.forEach((docSnap) => {
      hasCloudData = true;
      const d = docSnap.data() as ActivityMetric;
      activityMetrics.push({
        date: d.date,
        steps: d.steps,
        calories: d.calories,
        activeMinutes: d.activeMinutes,
        distanceMeters: d.distanceMeters,
        source: d.source,
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, activityPath);
  }

  workoutSessions.sort((a, b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt));
  activityMetrics.sort((a, b) => b.date.localeCompare(a.date));

  return {
    hasCloudData,
    gymConfig,
    workoutSessions,
    habits,
    books,
    calendar,
    activityMetrics,
  };
}

export async function saveSection(
  uid: string,
  section: SectionId,
  data: unknown
): Promise<void> {
  const path = `users/${uid}/sections/${section}`;
  try {
    await setDoc(doc(db, 'users', uid, 'sections', section), {
      ownerId: uid,
      section,
      data: stripUndefined(data),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveWorkoutSession(
  uid: string,
  session: WorkoutSessionLog
): Promise<void> {
  const safeId = sanitizeId(session.id);
  const path = `users/${uid}/workoutSessions/${safeId}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: safeId,
    workoutDayId: session.workoutDayId.slice(0, 128),
    workoutDayName: session.workoutDayName.slice(0, 120),
    date: session.date.slice(0, 10),
    completedAt: session.completedAt.slice(0, 40),
    durationSec: Math.max(0, Math.min(86400, Math.round(session.durationSec))),
    totalVolumeKg: Math.max(0, Math.min(1000000, Math.round(session.totalVolumeKg))),
    exercises: stripUndefined(session.exercises.slice(0, 60)),
    updatedAt: serverTimestamp(),
  };
  if (session.notes && session.notes.trim().length > 0) {
    payload.notes = session.notes.trim().slice(0, 1000);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'workoutSessions', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudWorkoutSession(
  uid: string,
  sessionId: string
): Promise<void> {
  const safeId = sanitizeId(sessionId);
  const path = `users/${uid}/workoutSessions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workoutSessions', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveActivityMetricsBatch(
  uid: string,
  metrics: ActivityMetric[]
): Promise<void> {
  if (metrics.length === 0) return;
  const path = `users/${uid}/activityMetrics`;
  // Respect Firestore batch limit (500); chunk at 150
  const capped = metrics.slice(0, 150);
  try {
    const batch = writeBatch(db);
    for (const m of capped) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) continue;
      batch.set(doc(db, 'users', uid, 'activityMetrics', m.date), {
        ownerId: uid,
        date: m.date,
        steps: Math.max(0, Math.min(250000, Math.round(m.steps))),
        calories: Math.max(0, Math.min(50000, Math.round(m.calories))),
        activeMinutes: Math.max(0, Math.min(1440, Math.round(m.activeMinutes))),
        distanceMeters: Math.max(0, Math.min(500000, Math.round(m.distanceMeters))),
        source: m.source,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function uploadFullLocalState(
  uid: string,
  gym: GymState,
  habits: HabitsState,
  books: BooksState,
  calendar: CalendarState,
  activityMetrics: ActivityMetric[]
): Promise<void> {
  await Promise.all([
    saveSection(uid, 'gym', {
      workoutDays: gym.workoutDays,
      activeDayId: gym.activeDayId,
      preferences: gym.preferences,
    }),
    saveSection(uid, 'habits', habits),
    saveSection(uid, 'books', books),
    saveSection(uid, 'calendar', calendar),
  ]);

  // Batch upload workout history (up to 100 sessions per sync)
  const sessions = gym.history.slice(-100);
  if (sessions.length > 0) {
    const path = `users/${uid}/workoutSessions`;
    try {
      const batch = writeBatch(db);
      for (const s of sessions) {
        const safeId = sanitizeId(s.id);
        const payload: Record<string, unknown> = {
          ownerId: uid,
          id: safeId,
          workoutDayId: s.workoutDayId.slice(0, 128),
          workoutDayName: s.workoutDayName.slice(0, 120),
          date: s.date.slice(0, 10),
          completedAt: s.completedAt.slice(0, 40),
          durationSec: Math.max(0, Math.min(86400, Math.round(s.durationSec))),
          totalVolumeKg: Math.max(0, Math.min(1000000, Math.round(s.totalVolumeKg))),
          exercises: stripUndefined(s.exercises.slice(0, 60)),
          updatedAt: serverTimestamp(),
        };
        if (s.notes && s.notes.trim().length > 0) {
          payload.notes = s.notes.trim().slice(0, 1000);
        }
        batch.set(doc(db, 'users', uid, 'workoutSessions', safeId), payload);
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  if (activityMetrics.length > 0) {
    await saveActivityMetricsBatch(uid, activityMetrics);
  }
}
